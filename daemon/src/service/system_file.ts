import fs from "fs-extra";
import iconv from "iconv-lite";
import { ProcessWrapper } from "mcsmanager-common";
import StreamZip from "node-stream-zip";
import os from "os";
import path from "path";
import { compress, decompress, listArchiveEntries } from "../common/compress";
import { globalConfiguration } from "../entity/config";
import { $t, i18next } from "../i18n";
import { syncPathOwnershipWithinRoot } from "../tools/file_ownership";
import type { FileOwnership } from "../tools/file_ownership";
import { normalizedJoin } from "../tools/filepath";
import { resolvePhysicalPath } from "../tools/path_link_check";
import logger from "./log";
import { v4 } from "uuid";

const ERROR_MSG_01 = $t("TXT_CODE_system_file.illegalAccess");
const ERROR_PATH_NOT_FOUND = $t("TXT_CODE_96281410");
const MAX_EDIT_SIZE = 1024 * 1024 * 5;
const FILE_DELETE_RETRY_DELAYS = [120, 300, 700, 1200];
const FILE_DELETE_DELAYED_RETRY_DELAYS = [5000, 15000, 30000, 60000, 120000];
const FILE_DELETE_LOCK_ERROR_CODES = new Set(["EBUSY", "EPERM", "EACCES", "ENOTEMPTY"]);
const delayedDeleteTasks = new Map<string, NodeJS.Timeout>();
const RECYCLE_BIN_NAME = ".mcsmanager-recycle-bin";
const RECYCLE_BIN_MARKER = ".mcsmanager-bin-v1";
const RECYCLE_BIN_MARKER_CONTENT = "XRayMC recycle bin v1\n";
const LEGACY_RECYCLE_BIN_MARKER_CONTENT = "MCSManager recycle bin v1\n";
const RECYCLE_ENTRY_ID = /^\d{13}-[0-9a-f-]{36}$/i;
const recycleBinLocks = new Map<string, Promise<void>>();
const MANAGED_STAGING_NAME = /^(?:\.xraymc-(?:upload|download)-[0-9a-f-]{36}\.part(?:\.lock)?|\.xraymc-transfer-[0-9a-f-]{36}\.tmp(?:\.lock)?|\.mcsmanager-(?:upload|download)-[0-9a-f-]{36}\.part(?:\.lock)?|\.mcsmanager-transfer-[0-9a-f-]{36}\.tmp(?:\.lock)?)$/i;

export interface RecycleBinItem {
  id: string;
  name: string;
  path: string;
  deletedAt: string;
  type: "file" | "directory" | "link" | "other";
  size: number;
}

export interface RecycleBinPage {
  items: RecycleBinItem[];
  page: number;
  pageSize: number;
  total: number;
}

export interface RecycleBinEmptyResult {
  total: number;
  removed: number;
  failed: number;
}

async function withRecycleBinLock<T>(binPath: string, action: () => Promise<T>): Promise<T> {
  const resolvedPath = path.resolve(binPath);
  const lockKey = process.platform === "win32" ? resolvedPath.toLowerCase() : resolvedPath;
  const previousLock = recycleBinLocks.get(lockKey);
  let releaseLock!: () => void;
  const currentLock = new Promise<void>((resolve) => {
    releaseLock = resolve;
  });
  recycleBinLocks.set(lockKey, currentLock);

  if (previousLock) await previousLock;
  try {
    return await action();
  } finally {
    releaseLock();
    if (recycleBinLocks.get(lockKey) === currentLock) recycleBinLocks.delete(lockKey);
  }
}

interface IFile {
  name: string;
  size: number;
  time: string;
  type: number;
  mode: number;
}

interface FileDeleteSnapshot {
  isFile: boolean;
  size: number;
  mtimeMs: number;
  ctimeMs: number;
}

function sleep(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

function getRawFsErrorMessage(error: any) {
  return error?.message || String(error);
}

function getFsErrorMessage(error: any) {
  const code = String(error?.code || "");
  if (FILE_DELETE_LOCK_ERROR_CODES.has(code)) {
    return $t("TXT_CODE_system_file.fsLockedReason", { code });
  }
  if (code) {
    return $t("TXT_CODE_system_file.fsGenericReason", { code });
  }
  return $t("TXT_CODE_system_file.fsUnknownReason");
}

function isFileLockedError(error: any) {
  const code = String(error?.code || "");
  const message = getRawFsErrorMessage(error).toLowerCase();
  return (
    FILE_DELETE_LOCK_ERROR_CODES.has(code) ||
    message.includes("busy") ||
    message.includes("locked") ||
    message.includes("access denied") ||
    message.includes("being used") ||
    message.includes("operation not permitted") ||
    message.includes("permission denied")
  );
}

async function getFileDeleteSnapshot(targetPath: string): Promise<FileDeleteSnapshot | null> {
  try {
    const stat = await fs.stat(targetPath);
    return {
      isFile: stat.isFile(),
      size: stat.size,
      mtimeMs: stat.mtimeMs,
      ctimeMs: stat.ctimeMs
    };
  } catch {
    return null;
  }
}

function isSameFileDeleteSnapshot(
  sourceSnapshot: FileDeleteSnapshot,
  currentSnapshot: FileDeleteSnapshot
) {
  return (
    sourceSnapshot.isFile === currentSnapshot.isFile &&
    sourceSnapshot.size === currentSnapshot.size &&
    sourceSnapshot.mtimeMs === currentSnapshot.mtimeMs &&
    sourceSnapshot.ctimeMs === currentSnapshot.ctimeMs
  );
}

async function removePathWithRetry(targetPath: string, retryDelays = FILE_DELETE_RETRY_DELAYS) {
  let lastError: any;
  for (let attempt = 0; attempt <= retryDelays.length; attempt++) {
    try {
      await fs.remove(targetPath);
      return true;
    } catch (error: any) {
      if (error?.code === "ENOENT") return true;
      lastError = error;
      if (!isFileLockedError(error) || attempt >= retryDelays.length) break;
      await sleep(retryDelays[attempt]);
    }
  }
  throw lastError;
}

function scheduleDelayedFileDelete(targetPath: string, snapshot: FileDeleteSnapshot) {
  if (!snapshot.isFile || delayedDeleteTasks.has(targetPath)) return;

  let attempt = 0;
  const run = async () => {
    try {
      const currentSnapshot = await getFileDeleteSnapshot(targetPath);
      if (!currentSnapshot) {
        delayedDeleteTasks.delete(targetPath);
        return;
      }
      if (!isSameFileDeleteSnapshot(snapshot, currentSnapshot)) {
        logger.warn($t("TXT_CODE_system_file.deleteRetrySkipChanged", { target: targetPath }));
        delayedDeleteTasks.delete(targetPath);
        return;
      }

      await removePathWithRetry(targetPath, [500, 1200]);
      logger.info($t("TXT_CODE_system_file.deleteRetrySuccess", { target: targetPath }));
      delayedDeleteTasks.delete(targetPath);
    } catch (error: any) {
      if (!isFileLockedError(error) || attempt >= FILE_DELETE_DELAYED_RETRY_DELAYS.length) {
        logger.warn(
          $t("TXT_CODE_system_file.deleteRetryGiveUp", {
            target: targetPath,
            reason: getFsErrorMessage(error)
          })
        );
        delayedDeleteTasks.delete(targetPath);
        return;
      }
      scheduleNext();
    }
  };

  const scheduleNext = () => {
    const delay = FILE_DELETE_DELAYED_RETRY_DELAYS[attempt++];
    delayedDeleteTasks.set(targetPath, setTimeout(run, delay));
  };

  logger.info($t("TXT_CODE_system_file.deleteRetryQueued", { target: targetPath }));
  scheduleNext();
}

export default class FileManager {
  public cwd: string = ".";

  constructor(
    public topPath: string = "",
    public fileCode?: string
  ) {
    if (!path.isAbsolute(topPath)) {
      this.topPath = path.normalize(path.join(process.cwd(), topPath));
    } else {
      this.topPath = path.normalize(topPath);
    }
    if (!fileCode) {
      this.fileCode = "utf-8";
      if (i18next.language == "zh_cn") this.fileCode = "gbk";
    }
  }

  isRootTopRath() {
    return this.topPath === "/" || this.topPath === "\\";
  }

  private isOutsideWorkspace(absPath: string): boolean {
    // fix the /app/ vs /app mismatch bug and keep it secure
    if (this.isRootTopRath()) return false;
    const realTop = resolvePhysicalPath(this.topPath);
    const realPath = resolvePhysicalPath(absPath);
    if (!realTop || !realPath) return true; // If the path cannot be resolved, treat it as outside for safety
    const relative = path.relative(realTop, realPath);
    return relative === ".." || relative.startsWith(".." + path.sep) || path.isAbsolute(relative);
  }

  toAbsolutePath(fileName: string = "") {
    const topAbsolutePath = this.topPath;

    let finalPath = "";
    if (path.normalize(fileName).indexOf(topAbsolutePath) === 0) {
      // This value is what every caller passes to fs, so it must be the value the
      // containment check below validates. Keeping the raw caller string let a
      // symlink followed by '..' pass the lexical check and then be resolved
      // physically by the kernel, escaping the instance workspace.
      finalPath = path.normalize(fileName);
    } else if (os.platform() === "win32") {
      const reg = new RegExp("^[A-Za-z]{1}:[\\\\/]{1}");
      if (reg.test(this.cwd)) {
        finalPath = path.normalize(path.join(this.cwd, fileName));
      } else if (reg.test(fileName)) {
        finalPath = path.normalize(fileName);
      }
    }

    if (!finalPath) {
      finalPath = path.normalize(path.join(this.topPath, this.cwd, fileName));
    }

    if (this.isOutsideWorkspace(finalPath)) throw new Error(ERROR_MSG_01);
    return finalPath;
  }

  private isManagedInternalPath(absolutePath: string) {
    const relative = path.relative(path.resolve(this.topPath), path.resolve(absolutePath));
    if (relative === ".." || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative))
      return false;
    return relative.split(path.sep).some((segment) => {
      return (
        segment.toLowerCase() === RECYCLE_BIN_NAME ||
        MANAGED_STAGING_NAME.test(segment)
      );
    });
  }

  private getRecycleBinPath() {
    return path.join(this.topPath, RECYCLE_BIN_NAME);
  }

  private async pathExistsByLstat(targetPath: string) {
    try {
      await fs.lstat(targetPath);
      return true;
    } catch (error: any) {
      if (error?.code === "ENOENT") return false;
      throw error;
    }
  }

  private async ensureRecycleBinDirectory() {
    const binPath = this.getRecycleBinPath();
    try {
      await fs.mkdir(binPath, { mode: 0o700 });
    } catch (error: any) {
      if (error?.code !== "EEXIST") throw error;
    }

    const stats = await fs.lstat(binPath);
    if (!stats.isDirectory() || stats.isSymbolicLink())
      throw new Error($t("TXT_CODE_system_file.recycleBinConflict"));

    const markerPath = path.join(binPath, RECYCLE_BIN_MARKER);
    if (!(await this.pathExistsByLstat(markerPath))) {
      const entries = await fs.readdir(binPath);
      if (entries.length > 0) throw new Error($t("TXT_CODE_system_file.recycleBinConflict"));
      try {
        await fs.writeFile(markerPath, RECYCLE_BIN_MARKER_CONTENT, {
          flag: "wx",
          mode: 0o600
        });
      } catch (error: any) {
        if (error?.code !== "EEXIST") throw error;
      }
    }

    const markerStats = await fs.lstat(markerPath);
    const markerContent = markerStats.isFile() ? await fs.readFile(markerPath, "utf8") : "";
    if (
      !markerStats.isFile() ||
      (markerContent !== RECYCLE_BIN_MARKER_CONTENT &&
        markerContent !== LEGACY_RECYCLE_BIN_MARKER_CONTENT)
    ) {
      throw new Error($t("TXT_CODE_system_file.recycleBinConflict"));
    }
    return binPath;
  }

  private async getExistingRecycleBinDirectory() {
    const binPath = this.getRecycleBinPath();
    if (!(await this.pathExistsByLstat(binPath))) return null;
    return this.ensureRecycleBinDirectory();
  }

  private validateRecycleEntryId(id: string) {
    if (!RECYCLE_ENTRY_ID.test(id)) throw new Error($t("TXT_CODE_system_file.recycleIdInvalid"));
  }

  private async readRecycleBinItem(binPath: string, id: string): Promise<RecycleBinItem | null> {
    const entryPath = path.join(binPath, id);
    const entryStats = await fs.lstat(entryPath).catch((error: any) => {
      if (error?.code === "ENOENT") return null;
      throw error;
    });
    if (!entryStats || !entryStats.isDirectory() || entryStats.isSymbolicLink()) return null;

    const metadataPath = path.join(entryPath, "metadata.json");
    const payloadPath = path.join(entryPath, "payload");
    if (!(await this.pathExistsByLstat(payloadPath))) return null;

    const item = (await fs.readJson(metadataPath)) as RecycleBinItem;
    if (item.id !== id || typeof item.name !== "string" || typeof item.path !== "string") return null;
    return item;
  }

  private validateRecycleOriginalPath(item: RecycleBinItem) {
    const relativePath = item.path.replace(/\\/g, "/").replace(/^\/+/, "");
    const normalized = path.normalize(relativePath);
    if (
      !relativePath ||
      normalized === "." ||
      normalized === ".." ||
      normalized.startsWith(`..${path.sep}`) ||
      path.isAbsolute(normalized)
    ) {
      throw new Error(ERROR_MSG_01);
    }
    const absolutePath = path.resolve(this.topPath, normalized);
    if (this.isOutsideWorkspace(absolutePath) || this.isManagedInternalPath(absolutePath))
      throw new Error(ERROR_MSG_01);
    return absolutePath;
  }

  public createStagingPath(targetPath: string, type: "upload" | "download" | "transfer") {
    const absoluteTarget = path.resolve(targetPath);
    if (!this.checkPath(absoluteTarget)) throw new Error(ERROR_MSG_01);
    const suffix = type === "transfer" ? "tmp" : "part";
    return path.join(path.dirname(absoluteTarget), `.xraymc-${type}-${v4()}.${suffix}`);
  }

  public async publishStagedFile(stagingPath: string, targetPath: string, overwrite = false) {
    const stagingAbsolute = path.resolve(stagingPath);
    const targetAbsolute = path.resolve(targetPath);
    if (
      path.dirname(stagingAbsolute) !== path.dirname(targetAbsolute) ||
      !MANAGED_STAGING_NAME.test(path.basename(stagingAbsolute)) ||
      !this.checkPath(targetAbsolute)
    ) {
      throw new Error(ERROR_MSG_01);
    }

    const stagedStats = await fs.lstat(stagingAbsolute);
    if (!stagedStats.isFile() || stagedStats.isSymbolicLink())
      throw new Error($t("TXT_CODE_system_file.stagedFileInvalid"));

    let backup: RecycleBinItem | undefined;
    if (await this.pathExistsByLstat(targetAbsolute)) {
      if (!overwrite) {
        const error: any = new Error($t("TXT_CODE_system_file.destinationExists"));
        error.code = "EEXIST";
        throw error;
      }
      const existingStats = await fs.lstat(targetAbsolute);
      if (!existingStats.isFile() && !existingStats.isSymbolicLink())
        throw new Error($t("TXT_CODE_system_file.destinationExists"));
      backup = await this.trash(targetAbsolute);
    }

    try {
      // link() publishes atomically and fails if a concurrent file already exists.
      await fs.link(stagingAbsolute, targetAbsolute);
      await fs.unlink(stagingAbsolute).catch((error: any) => {
        logger.warn("Published file staging cleanup failed:", stagingAbsolute, error);
      });
    } catch (error: any) {
      if (backup) {
        try {
          await this.restoreFromRecycleBin(backup.id);
        } catch {
          throw new Error(
            $t("TXT_CODE_system_file.previousVersionInRecycleBin", { id: backup.id })
          );
        }
      }
      throw error;
    }
  }

  checkPath(fileNameOrPath: string) {
    const destAbsolutePath = path.normalize(this.toAbsolutePath(fileNameOrPath));
    if (this.isManagedInternalPath(destAbsolutePath)) return false;
    if (this.isRootTopRath()) return true;
    const topAbsolutePath = path.normalize(this.topPath);

    const destPath = destAbsolutePath.endsWith(path.sep)
      ? destAbsolutePath.slice(0, -1)
      : destAbsolutePath;
    const topPath = topAbsolutePath.endsWith(path.sep)
      ? topAbsolutePath.slice(0, -1)
      : topAbsolutePath;

    this.assertInsideWorkspace(destPath);

    if (destPath.startsWith(topPath)) {
      const parts = destPath.split(path.sep);
      return topPath.split(path.sep).every((part, index) => {
        return part === parts[index];
      });
    }
    return false;
  }

  assertInsideWorkspace(fileNameOrPath: string) {
    const absPath = this.toAbsolutePath(fileNameOrPath);
    if (this.isOutsideWorkspace(absPath)) throw new Error(ERROR_MSG_01);
  }

  check(destPath: string) {
    if (this.isRootTopRath()) return true;
    if (!this.checkPath(destPath)) return false;
    if (!fs.existsSync(this.toAbsolutePath(destPath))) return false;
    return true;
  }

  cd(dirName: string) {
    if (!this.check(dirName)) throw new Error(ERROR_MSG_01);
    this.cwd = normalizedJoin(this.cwd, dirName);
  }

  async list(page: 0, pageSize = 40, searchFileName?: string) {
    if (pageSize > 100 || pageSize <= 0 || page < 0) throw new Error("Beyond the value limit");

    this.assertInsideWorkspace(".");

    // Use withFileTypes option to get file type directly, reducing stat calls
    const dirents = await fs.readdir(this.toAbsolutePath(), { withFileTypes: true });

    // Filter search results and create basic file info with type
    let filteredItems = await Promise.all(
      dirents
        .filter(
          (dirent) =>
            !this.isManagedInternalPath(path.join(this.toAbsolutePath(), dirent.name)) &&
            (!searchFileName || dirent.name.toLowerCase().includes(searchFileName.toLowerCase()))
        )
        .map(async (dirent) => {
          let type = dirent.isFile() ? 1 : 0;
          if (type === 0 && !dirent.isDirectory()) {
            // Symbolic links may return false for both isFile() and isDirectory()
            // see #2124
            try {
              type = (await fs.stat(this.toAbsolutePath(dirent.name))).isFile() ? 1 : 0;
            } catch {}
          }
          return { name: dirent.name, type };
        })
    );

    const total = filteredItems.length;

    // Sort: directories first (type 0), then files (type 1), both alphabetically
    filteredItems.sort((a, b) => {
      if (a.type !== b.type) return a.type - b.type;
      return a.name.localeCompare(b.name);
    });

    const sliceStart = page * pageSize;
    const sliceEnd = sliceStart + pageSize;
    const targetItems = filteredItems.slice(sliceStart, sliceEnd);

    const statPromises = targetItems.map(async (item) => {
      try {
        const info = await fs.stat(this.toAbsolutePath(item.name));
        const mode = parseInt(String(parseInt(info.mode?.toString(8), 10)).slice(-3));
        return {
          name: item.name,
          size: info.isFile() ? info.size : 0,
          time: info.atime.toString(),
          mode,
          type: item.type
        };
      } catch (error: any) {
        return {
          name: item.name,
          size: 0,
          time: new Date().toString(),
          mode: 0,
          type: item.type
        };
      }
    });

    // Execute all stat operations concurrently
    const resultList = await Promise.all(statPromises);

    return {
      items: resultList,
      page,
      pageSize,
      total,
      absolutePath: this.toAbsolutePath()
    };
  }

  async chmod(fileName: string, chmodValue: number, deep: boolean) {
    if (!this.check(fileName) || isNaN(parseInt(chmodValue as any))) throw new Error(ERROR_MSG_01);
    const absPath = this.toAbsolutePath(fileName);
    const defaultPath = "/bin/chmod";
    let file = "chmod";
    if (fs.existsSync(defaultPath)) file = defaultPath;
    const params: string[] = [];
    if (deep) params.push("-R");
    params.push(String(chmodValue));
    params.push(absPath);
    return await new ProcessWrapper(file, params, ".", 60 * 10).start();
  }

  async readFile(fileName: string) {
    if (!this.check(fileName)) throw new Error(ERROR_MSG_01);
    const absPath = this.toAbsolutePath(fileName);
    const buf = await fs.readFile(absPath);
    const text = iconv.decode(buf, this.fileCode || "utf-8");
    return text;
  }

  async writeFile(fileName: string, data: string) {
    if (!this.check(fileName)) throw new Error(ERROR_MSG_01);
    const absPath = this.toAbsolutePath(fileName);
    const buf = iconv.encode(data, this.fileCode || "utf-8");
    return await fs.writeFile(absPath, buf);
  }

  async newFile(fileName: string) {
    // if (!FileManager.checkFileName(fileName)) throw new Error(ERROR_MSG_01);
    if (!this.checkPath(fileName)) throw new Error(ERROR_MSG_01);
    const target = this.toAbsolutePath(fileName);
    const parentDir = path.resolve(path.dirname(target));
    if (parentDir !== path.parse(parentDir).root) await fs.mkdir(parentDir, { recursive: true });
    return await fs.createFile(target);
  }

  private async publishStagedPath(stagingPath: string, targetPath: string) {
    if (await this.pathExistsByLstat(targetPath))
      throw new Error($t("TXT_CODE_system_file.destinationExists"));
    const stagedStats = await fs.lstat(stagingPath);
    if (stagedStats.isDirectory() && !stagedStats.isSymbolicLink()) {
      await fs.rename(stagingPath, targetPath);
    } else if (stagedStats.isSymbolicLink()) {
      await fs.rename(stagingPath, targetPath);
    } else {
      await fs.link(stagingPath, targetPath);
      await fs.unlink(stagingPath);
    }
  }

  private async copyToStaging(sourcePath: string, stagingPath: string) {
    await fs.copy(sourcePath, stagingPath, {
      overwrite: false,
      errorOnExist: true,
      dereference: false,
      preserveTimestamps: true,
      filter: (candidatePath: string) => !this.isManagedInternalPath(candidatePath)
    });
  }

  async copy(target1: string, target2: string) {
    if (!this.check(target1) || !this.checkPath(target2)) throw new Error(ERROR_MSG_01);
    const sourcePath = path.resolve(this.toAbsolutePath(target1));
    const targetPath = path.resolve(this.toAbsolutePath(target2));
    if (sourcePath === path.resolve(this.topPath) || sourcePath === targetPath)
      throw new Error(ERROR_MSG_01);
    const sourceStats = await fs.lstat(sourcePath);
    if (
      sourceStats.isDirectory() &&
      !sourceStats.isSymbolicLink() &&
      path.relative(sourcePath, targetPath).split(path.sep)[0] !== ".."
    ) {
      throw new Error(ERROR_MSG_01);
    }
    if (await this.pathExistsByLstat(targetPath))
      throw new Error($t("TXT_CODE_system_file.destinationExists"));

    const parentPath = path.dirname(targetPath);
    if (!this.checkPath(parentPath)) throw new Error(ERROR_MSG_01);
    await fs.ensureDir(parentPath);
    const stagingPath = this.createStagingPath(targetPath, "transfer");
    try {
      await this.copyToStaging(sourcePath, stagingPath);
      await this.publishStagedPath(stagingPath, targetPath);
    } catch (error) {
      await fs.remove(stagingPath).catch(() => {});
      throw error;
    }
  }

  mkdir(target: string) {
    if (!this.checkPath(target)) throw new Error(ERROR_MSG_01);
    const targetPath = this.toAbsolutePath(target);
    return fs.mkdirSync(targetPath, { recursive: true });
  }

  public async trash(target: string): Promise<RecycleBinItem> {
    if (!this.checkPath(target)) throw new Error(ERROR_MSG_01);
    const targetPath = path.resolve(this.toAbsolutePath(target));
    if (targetPath === path.resolve(this.topPath) || this.isManagedInternalPath(targetPath))
      throw new Error(ERROR_MSG_01);

    const binPath = await this.ensureRecycleBinDirectory();
    return withRecycleBinLock(binPath, async () => {
      const sourceStats = await fs.lstat(targetPath).catch((error: any) => {
        if (error?.code === "ENOENT") throw new Error(ERROR_PATH_NOT_FOUND);
        throw error;
      });
      const id = `${String(Date.now()).padStart(13, "0")}-${v4()}`;
      const entryPath = path.join(binPath, id);
      const payloadPath = path.join(entryPath, "payload");
      const relativePath = path.relative(path.resolve(this.topPath), targetPath);
      if (!relativePath || relativePath === ".." || relativePath.startsWith(`..${path.sep}`))
        throw new Error(ERROR_MSG_01);

      const item: RecycleBinItem = {
        id,
        name: path.basename(targetPath),
        path: `/${relativePath.split(path.sep).join("/")}`,
        deletedAt: new Date().toISOString(),
        type: sourceStats.isSymbolicLink()
          ? "link"
          : sourceStats.isFile()
            ? "file"
            : sourceStats.isDirectory()
              ? "directory"
              : "other",
        size: sourceStats.isFile() ? sourceStats.size : 0
      };

      await fs.mkdir(entryPath);
      try {
        await fs.writeJson(path.join(entryPath, "metadata.json"), item, { spaces: 2, flag: "wx" });
        // rename is same-volume and atomic; EXDEV and locked-file errors fail closed,
        // leaving the original at its current path.
        await fs.rename(targetPath, payloadPath);
        return item;
      } catch (error) {
        await fs.remove(entryPath).catch(() => {});
        throw error;
      }
    });
  }

  public async listRecycleBin(page = 0, pageSize = 40): Promise<RecycleBinPage> {
    if (!Number.isInteger(page) || page < 0 || !Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100)
      throw new Error("Beyond the value limit");

    const binPath = await this.getExistingRecycleBinDirectory();
    if (!binPath) return { items: [], page, pageSize, total: 0 };

    return withRecycleBinLock(binPath, async () => {
      const entries = await fs.readdir(binPath, { withFileTypes: true });
      const ids = entries
        .filter(
          (entry) => entry.isDirectory() && !entry.isSymbolicLink() && RECYCLE_ENTRY_ID.test(entry.name)
        )
        .map((entry) => entry.name)
        .sort((a, b) => b.localeCompare(a));
      const selectedIds = ids.slice(page * pageSize, (page + 1) * pageSize);
      const items = (
        await Promise.all(selectedIds.map((id) => this.readRecycleBinItem(binPath, id)))
      ).filter((item): item is RecycleBinItem => item !== null);
      return { items, page, pageSize, total: ids.length };
    });
  }

  public async emptyRecycleBin(): Promise<RecycleBinEmptyResult> {
    const binPath = await this.getExistingRecycleBinDirectory();
    if (!binPath) return { total: 0, removed: 0, failed: 0 };

    return withRecycleBinLock(binPath, async () => {
      const entries = (await fs.readdir(binPath)).filter((entry) => entry !== RECYCLE_BIN_MARKER);
      let removed = 0;
      let failed = 0;

      for (const entry of entries) {
        try {
          await fs.remove(path.join(binPath, entry));
          removed++;
        } catch (error) {
          failed++;
          logger.warn("Recycle bin item cleanup failed:", entry, error);
        }
      }

      return { total: entries.length, removed, failed };
    });
  }

  private async restoreRecycleBinItem(id: string): Promise<RecycleBinItem> {
    this.validateRecycleEntryId(id);
    const binPath = await this.getExistingRecycleBinDirectory();
    if (!binPath) throw new Error($t("TXT_CODE_system_file.recycleItemMissing"));
    const item = await this.readRecycleBinItem(binPath, id);
    if (!item) throw new Error($t("TXT_CODE_system_file.recycleItemMissing"));

    const payloadPath = path.join(binPath, id, "payload");
    const destinationPath = this.validateRecycleOriginalPath(item);
    const parentPath = path.dirname(destinationPath);
    if (!this.checkPath(parentPath)) throw new Error(ERROR_MSG_01);
    await fs.ensureDir(parentPath);
    if (!this.checkPath(destinationPath)) throw new Error(ERROR_MSG_01);
    if (await this.pathExistsByLstat(destinationPath))
      throw new Error($t("TXT_CODE_system_file.recycleTargetExists", { path: item.path }));

    const payloadStats = await fs.lstat(payloadPath);
    if (payloadStats.isDirectory() || payloadStats.isSymbolicLink() || !payloadStats.isFile()) {
      await fs.rename(payloadPath, destinationPath);
    } else {
      // Exclusive hard-link restore prevents replacing a file created since the
      // check above. If the file system cannot link, the item stays recoverable.
      await fs.link(payloadPath, destinationPath);
      await fs.unlink(payloadPath);
    }
    await fs.remove(path.join(binPath, id)).catch((error: any) => {
      logger.warn("Restored recycle entry metadata cleanup failed:", id, error);
    });
    return item;
  }

  public async restoreFromRecycleBin(id: string) {
    this.validateRecycleEntryId(id);
    const binPath = await this.getExistingRecycleBinDirectory();
    if (!binPath) throw new Error($t("TXT_CODE_system_file.recycleItemMissing"));
    return withRecycleBinLock(binPath, () => this.restoreRecycleBinItem(id));
  }

  async delete(target: string, options: { ignoreMissing?: boolean } = {}): Promise<boolean> {
    if (!this.checkPath(target)) throw new Error(ERROR_MSG_01);
    const targetPath = this.toAbsolutePath(target);
    if (!(await this.pathExistsByLstat(targetPath))) {
      if (options.ignoreMissing) return true;
      throw new Error(ERROR_MSG_01);
    }
    await this.trash(target);
    return true;
  }

  public static async deleteAbsolutePath(
    targetPath: string,
    displayTarget = targetPath,
    ignoreMissing = false
  ) {
    const snapshot = await getFileDeleteSnapshot(targetPath);
    try {
      if (ignoreMissing && !snapshot) return true;
      await removePathWithRetry(targetPath);
      return true;
    } catch (error: any) {
      if (snapshot?.isFile && os.platform() === "win32" && isFileLockedError(error)) {
        scheduleDelayedFileDelete(targetPath, snapshot);
        throw new Error(
          $t("TXT_CODE_system_file.deleteLockedQueued", {
            target: displayTarget,
            reason: getFsErrorMessage(error)
          })
        );
      }
      if (isFileLockedError(error)) {
        throw new Error(
          $t("TXT_CODE_system_file.deleteLockedNotQueued", {
            target: displayTarget,
            reason: getFsErrorMessage(error)
          })
        );
      }
      throw error;
    }
  }

  async move(target: string, destPath: string) {
    if (!this.check(target) || !this.checkPath(destPath)) throw new Error(ERROR_MSG_01);
    const sourcePath = path.resolve(this.toAbsolutePath(target));
    const targetPath = path.resolve(this.toAbsolutePath(destPath));
    if (
      sourcePath === path.resolve(this.topPath) ||
      sourcePath === targetPath ||
      (path.relative(sourcePath, targetPath) !== ".." &&
        !path.relative(sourcePath, targetPath).startsWith(`..${path.sep}`) &&
        !path.isAbsolute(path.relative(sourcePath, targetPath)))
    ) {
      throw new Error(ERROR_MSG_01);
    }

    const sourceStats = await fs.lstat(sourcePath);
    if (await this.pathExistsByLstat(targetPath))
      throw new Error($t("TXT_CODE_system_file.destinationExists"));
    const parentPath = path.dirname(targetPath);
    if (!this.checkPath(parentPath)) throw new Error(ERROR_MSG_01);
    await fs.ensureDir(parentPath);

    try {
      if (sourceStats.isFile() && !sourceStats.isSymbolicLink()) {
        await fs.link(sourcePath, targetPath);
        // If unlink fails, both names remain valid; no data is lost.
        await fs.unlink(sourcePath);
      } else {
        await fs.rename(sourcePath, targetPath);
      }
      return;
    } catch (error: any) {
      if (error?.code !== "EXDEV" && !["EPERM", "ENOTSUP", "EOPNOTSUPP"].includes(error?.code))
        throw error;
      if (error?.code !== "EXDEV") {
        if (await this.pathExistsByLstat(targetPath))
          throw new Error($t("TXT_CODE_system_file.destinationExists"));
        try {
          await fs.rename(sourcePath, targetPath);
          return;
        } catch (renameError: any) {
          if (renameError?.code !== "EXDEV") throw renameError;
        }
      }
    }

    const stagingPath = this.createStagingPath(targetPath, "transfer");
    try {
      await this.copyToStaging(sourcePath, stagingPath);
      await this.publishStagedPath(stagingPath, targetPath);
    } catch (error) {
      await fs.remove(stagingPath).catch(() => {});
      throw error;
    }

    try {
      await this.trash(sourcePath);
    } catch (error: any) {
      throw new Error(
        $t("TXT_CODE_system_file.moveCopiedSourceRetained", {
          destination: path.relative(this.topPath, targetPath),
          reason: getRawFsErrorMessage(error)
        })
      );
    }
  }

  async unzip(sourceZip: string, destDir: string, code?: string, ownership?: FileOwnership) {
    if (!code) code = this.fileCode;
    if (!this.check(sourceZip) || !this.checkPath(destDir)) throw new Error(ERROR_MSG_01);
    this.zipFileCheck(this.toAbsolutePath(sourceZip));
    const absSource = this.toAbsolutePath(sourceZip);
    const absDest = this.toAbsolutePath(destDir);

    const archiveEntries = await this.getArchiveEntries(absSource);
    const hasZipSlip = this.hasZipSlip(absDest, archiveEntries);
    if (hasZipSlip) throw new Error(ERROR_MSG_01);

    const result = await decompress(absSource, absDest, code);
    if (ownership) await this.syncArchiveOwnership(absDest, archiveEntries, ownership);
    return result;
  }

  private async getArchiveEntries(
    absSource: string
  ): Promise<Array<{ name: string; isDirectory: boolean; linkTarget?: string }>> {
    const zip = new StreamZip.async({ file: absSource });
    let archiveEntries: Array<{ name: string; isDirectory: boolean; linkTarget?: string }>;
    try {
      // zip archive
      const zipEntries = Object.values(await zip.entries());
      archiveEntries = [];
      for (const zipEntry of zipEntries) {
        const entry: { name: string; isDirectory: boolean; linkTarget?: string } = {
          name: zipEntry.name,
          isDirectory: zipEntry.isDirectory
        };
        // Unix-created zips store symlinks with the link target as entry data
        // and the S_IFLNK mode in the high attribute bits. The target must be
        // part of the containment check below, so read it here and fail closed
        // when it cannot be read.
        if (!zipEntry.isDirectory && ((zipEntry.attr >>> 16) & 0xf000) === 0xa000) {
          let target: Buffer;
          try {
            target = await zip.entryData(zipEntry.name);
          } catch {
            throw new Error(ERROR_MSG_01);
          }
          entry.linkTarget = target.toString("utf8");
        }
        archiveEntries.push(entry);
      }
    } catch (err: any) {
      const reason = String(err?.message);
      if (reason.includes("Malicious entry")) throw new Error(ERROR_MSG_01);
      if (reason !== "Bad archive" && reason !== "Archive read error") throw err;

      // other archive
      archiveEntries = await listArchiveEntries(absSource);
    } finally {
      await zip.close().catch(() => {});
    }
    return archiveEntries;
  }

  /**
   * Zip-Slip guard — reject the whole archive if ANY entry could write
   * outside the extraction directory.
   *
   * Two simple rules (no kernel-symlink simulation needed):
   *   1. The entry name, after normalizing '\' → '/', must not traverse
   *      upward (contain a '..' segment).
   *   2. A symlink target must not contain '..' segments, must not be an
   *      absolute path outside the destination, and — when the target is
   *      a plain name — must not resolve (via real on-disk links) outside
   *      the destination.
   *
   * Rule 2 is intentionally aggressive ("一刀切"): a legitimate symlink whose
   * target is e.g. "dir/../other" is also rejected.  This eliminates the
   * symlink-chain escape (s1→. , s2→s1/.. , s2/file) at the cost of a
   * rare false positive — which is the right trade-off for an archive
   * extraction boundary.
   */
  private hasZipSlip(
    absDest: string,
    archiveEntries: Array<{ name: string; isDirectory: boolean; linkTarget?: string }>
  ): boolean {
    const destRoot = resolvePhysicalPath(absDest) ?? absDest;

    for (const entry of archiveEntries) {
      const segments = entry.name.split(/[\\/]/).filter(Boolean);

      // Rule 1: entry name must not traverse upward
      if (segments.includes("..")) return true;

      // Rule 2: symlink target must not traverse upward or escape
      if (entry.linkTarget) {
        const targetSegs = entry.linkTarget.split(/[\\/]/).filter(Boolean);
        if (targetSegs.includes("..")) return true;

        const rawTarget = path.isAbsolute(entry.linkTarget)
          ? entry.linkTarget
          : path.join(absDest, entry.name, "..", entry.linkTarget);
        const resolved = resolvePhysicalPath(rawTarget);
        if (!resolved) return true;
        const rel = path.relative(destRoot, resolved);
        if (rel === ".." || rel.startsWith(".." + path.sep) || path.isAbsolute(rel)) return true;
      }
    }
    return false;
  }

  private async syncArchiveOwnership(
    absDest: string,
    archiveEntries: Array<{ name: string; isDirectory: boolean }>,
    ownership: FileOwnership
  ): Promise<void> {
    const paths = new Set<string>();
    for (const entry of archiveEntries) {
      const entryPath = path.resolve(absDest, entry.name);
      if (entryPath === absDest) continue;
      paths.add(entryPath);

      let parentPath = path.dirname(entryPath);
      while (parentPath !== absDest) {
        paths.add(parentPath);
        const nextParent = path.dirname(parentPath);
        if (nextParent === parentPath) break;
        parentPath = nextParent;
      }
    }

    const orderedPaths = [...paths].sort((a, b) => b.length - a.length);
    for (const targetPath of orderedPaths) {
      try {
        await syncPathOwnershipWithinRoot(this.topPath, targetPath, ownership);
      } catch (error: any) {
        if (error?.code === "ENOENT") continue;
        throw error;
      }
    }
  }

  async zip(sourceZip: string, files: string[], code?: string) {
    if (!code) code = this.fileCode;
    if (!this.checkPath(sourceZip)) throw new Error(ERROR_MSG_01);
    const MAX_ZIP_GB = globalConfiguration.config.maxZipFileSize;
    const MAX_TOTAL_FIELS_SIZE = 1024 * 1024 * 1024 * MAX_ZIP_GB;
    const sourceZipPath = this.toAbsolutePath(sourceZip);
    const filesPath = [];
    let totalSize = 0;
    for (const iterator of files) {
      try {
        if (this.check(iterator)) {
          filesPath.push(this.toAbsolutePath(iterator));
          totalSize += fs.statSync(this.toAbsolutePath(iterator))?.size;
        }
      } catch (error: any) {}
    }
    if (totalSize > MAX_TOTAL_FIELS_SIZE)
      throw new Error($t("TXT_CODE_system_file.unzipLimit", { max: MAX_ZIP_GB }));
    return await compress(sourceZipPath, filesPath, code);
  }

  async edit(target: string, data?: string) {
    if (!this.check(target)) throw new Error(ERROR_MSG_01);
    if (data || typeof data === "string") {
      return await this.writeFile(target, data);
    } else {
      const absPath = this.toAbsolutePath(target);
      const info = fs.statSync(absPath);
      if (info.size > MAX_EDIT_SIZE) {
        throw new Error($t("TXT_CODE_system_file.execLimit"));
      }
      return await this.readFile(target);
    }
  }

  rename(target: string, newName: string) {
    if (!this.check(target)) throw new Error(ERROR_MSG_01);
    if (!this.checkPath(newName)) throw new Error(ERROR_MSG_01);
    const targetPath = this.toAbsolutePath(target);
    const newPath = this.toAbsolutePath(newName);
    fs.renameSync(targetPath, newPath);
  }

  public static checkFileName(fileName?: string): boolean {
    if (!fileName) return false;
    const blackKeys = ["/", "\\", "|", "?", "*", ">", "<", ";", '"'];
    for (const ch of blackKeys) {
      if (fileName.includes(ch)) return false;
    }
    return true;
  }

  private zipFileCheck(path: string) {
    const fileInfo = fs.statSync(path);
    const MAX_ZIP_GB = globalConfiguration.config.maxZipFileSize;
    if (fileInfo.size > 1024 * 1024 * 1024 * MAX_ZIP_GB)
      throw new Error($t("TXT_CODE_system_file.unzipLimit", { max: MAX_ZIP_GB }));
  }
}
