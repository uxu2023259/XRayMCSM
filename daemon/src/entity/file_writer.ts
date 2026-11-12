import fs from "fs-extra";
import path from "path";
import * as lockfile from "proper-lockfile";
import logger from "../service/log";
import FileManager from "../service/system_file";
import uploadManager from "../service/upload_manager";
import { globalEnv } from "./config";
import Instance from "./instance/instance";

type ChunkRange = { start: number; end: number };

export default class FileWriter {
  private static readonly activeTargets = new Set<string>();

  private static getTargetLockKey(targetPath: string) {
    const normalized = path.resolve(targetPath);
    return process.platform === "win32" ? normalized.toLowerCase() : normalized;
  }

  readonly path: string;
  id?: string;
  cwd?: string;
  private releaseLock?: () => Promise<void>;
  private fd: number | null = null;
  private readonly stagingPath: string;
  private readonly targetLockKey: string;
  private finishing?: Promise<void>;
  private stopped = false;
  readonly received: ChunkRange[] = [];
  lastUpdate: number = Date.now();

  constructor(
    public readonly instance: Instance,
    private filename: string,
    public readonly size: number,
    private unzip: boolean,
    private zipCode: string,
    filePath: string,
    private deleteAfterUnzip: boolean = false,
    private overwrite: boolean = true
  ) {
    if (!Number.isSafeInteger(size) || size < 0) throw new Error("Invalid upload size");
    if (!FileManager.checkFileName(path.basename(this.filename)))
      throw new Error("Access denied: Malformed file name");

    this.path = filePath;
    this.cwd = instance.absoluteCwdPath();
    this.targetLockKey = FileWriter.getTargetLockKey(this.path);
    this.stagingPath = new FileManager(this.cwd).createStagingPath(this.path, "upload");
  }

  static async getPath(cwd: string, dir: string, filename: string, overwrite: boolean) {
    const fileManager = new FileManager(cwd);

    const ext = path.extname(filename);
    const basename = path.basename(filename, ext);

    let tempFileSaveName = basename + ext;
    let counter = 1;

    const checkFile = async (name: string) => {
      const absolutePath = fileManager.toAbsolutePath(path.normalize(path.join(dir, name)));
      const isLock = await lockfile
        .check(absolutePath)
        .then((isLock) => isLock)
        .catch(() => false);
      const activeUpload = FileWriter.activeTargets.has(FileWriter.getTargetLockKey(absolutePath));
      if ((isLock || activeUpload) && !uploadManager.getByPath(absolutePath))
        throw new Error("File is locked");
      const isAccess = await fs
        .access(absolutePath)
        .then(() => true)
        .catch(() => false);
      return isAccess && !isLock && !overwrite;
    };

    while (await checkFile(tempFileSaveName)) {
      if (counter == 1) {
        tempFileSaveName = `${basename}-copy${ext}`;
      } else {
        tempFileSaveName = `${basename}-copy-${counter}${ext}`;
      }
      counter++;
      if (counter > 100) {
        throw new Error("Access denied: File name already exists!");
      }
    }

    const fileSaveRelativePath = path.normalize(path.join(dir, tempFileSaveName));

    if (!fileManager.checkPath(fileSaveRelativePath))
      throw new Error("Access denied: Invalid destination");

    return fileManager.toAbsolutePath(fileSaveRelativePath);
  }

  async init() {
    if (this.fd != null) return;
    if (FileWriter.activeTargets.has(this.targetLockKey)) throw new Error("File is locked");
    let locked = false;
    try {
      if (lockfile.checkSync(this.path)) locked = true;
    } catch {}
    if (locked) {
      throw new Error("File is locked");
    }
    FileWriter.activeTargets.add(this.targetLockKey);
    let fd: number | null = null;
    try {
      fd = await fs.open(this.stagingPath, "wx+");
      this.releaseLock = await lockfile.lock(this.stagingPath);
      await fs.ftruncate(fd, this.size);
      this.fd = fd;
    } catch (e) {
      if (typeof this.releaseLock === "function") await this.releaseLock().catch(() => {});
      this.releaseLock = undefined;
      if (fd !== null) await fs.close(fd).catch(() => {});
      await fs.remove(this.stagingPath).catch(() => {});
      FileWriter.activeTargets.delete(this.targetLockKey);
      throw e;
    }
  }

  async write(offset: number, chunk: Buffer) {
    this.lastUpdate = Date.now();
    if (!Number.isSafeInteger(offset) || offset < 0 || offset + chunk.length > this.size)
      throw new Error("Write exceeds file size limit");
    if (this.fd === null) throw new Error("File is not opened");
    await fs.write(this.fd, chunk, 0, chunk.length, offset);

    this.addWrittenRange(offset, offset + chunk.length);
    if (this.isFullyCovered()) {
      await this.done();
    }
  }

  async done() {
    if (this.finishing) return this.finishing;
    this.finishing = this.finishUpload();
    return this.finishing;
  }

  private async finishUpload() {
    try {
      if (this.fd != null) {
        await fs.close(this.fd);
        this.fd = null;
      }
      await this.releaseLock?.();
      this.releaseLock = undefined;

      const fileManager = new FileManager(this.cwd);
      await fileManager.publishStagedFile(this.stagingPath, this.path, this.overwrite);
      logger.info("Browser Uploaded File:", this.path);

      if (this.unzip) {
        globalEnv.fileTaskCount++;
        if (this.instance) this.instance.info.fileLock++;

        try {
          await fileManager.unzip(this.path, path.dirname(this.path), this.zipCode);
          logger.info("File unzipped:", this.path);

          if (this.deleteAfterUnzip) {
            await fileManager.delete(this.path);
            logger.info("Temporary zip moved to recycle bin:", this.path);
          }
        } finally {
          globalEnv.fileTaskCount--;
          if (this.instance) this.instance.info.fileLock--;
        }
      }
    } finally {
      if (this.fd != null) {
        await fs.close(this.fd).catch(() => {});
        this.fd = null;
      }
      await this.releaseLock?.().catch(() => {});
      this.releaseLock = undefined;
      FileWriter.activeTargets.delete(this.targetLockKey);
      if (this.id != null) uploadManager.delete(this.id);
      await fs.remove(this.stagingPath).catch(() => {});
    }
  }

  async stop() {
    if (this.finishing) {
      await this.finishing;
      return;
    }
    if (this.stopped) return;
    this.stopped = true;
    let stopError: any;
    try {
      if (this.fd != null) {
        await fs.close(this.fd);
        this.fd = null;
      }
      await this.releaseLock?.();
      this.releaseLock = undefined;
      await fs.remove(this.stagingPath);
    } catch (error) {
      stopError = error;
    } finally {
      if (this.fd != null) {
        await fs.close(this.fd).catch(() => {});
        this.fd = null;
      }
      await this.releaseLock?.().catch(() => {});
      this.releaseLock = undefined;
      if (this.id != null) uploadManager.delete(this.id);
      FileWriter.activeTargets.delete(this.targetLockKey);
    }
    logger.info("Browser Upload Task Stopped:", this.path);
    if (stopError) throw stopError;
  }

  private addWrittenRange(start: number, end: number): void {
    if (start > end) return;

    let i = 0;
    let ranges = this.received;
    while (i < ranges.length && ranges[i].end < start - 1) i++;

    let mergeStart = start,
      mergeEnd = end;
    let removeCount = 0;

    while (i + removeCount < ranges.length && ranges[i + removeCount].start <= end + 1) {
      mergeStart = Math.min(mergeStart, ranges[i + removeCount].start);
      mergeEnd = Math.max(mergeEnd, ranges[i + removeCount].end);
      removeCount++;
    }

    ranges.splice(i, removeCount, { start: mergeStart, end: mergeEnd });
  }

  private isFullyCovered(): boolean {
    return (
      this.received.length === 1 &&
      this.received[0].start === 0 &&
      this.received[0].end === this.size
    );
  }

  private readStreamToHash(
    filePath: string,
    hash: any,
    options?: { start: number; end: number }
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      const stream = fs.createReadStream(filePath, options);
      stream.on("data", (chunk) => hash.update(chunk));
      stream.on("end", resolve);
      stream.on("error", reject);
    });
  }
}
