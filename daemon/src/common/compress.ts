import { spawn } from "child_process";
import fs from "fs-extra";
import { ProcessWrapper } from "mcsmanager-common";
import path from "path";
import { GOLANG_ZIP_PATH, SEVEN_ZIP_PATH, ZIP_TIMEOUT_SECONDS } from "../const";
import logger from "../service/log";
import {
  check7zipStatus,
  getFileExtension,
  isMultiVolume,
  isZipFormat
} from "../service/seven_zip_service";

function runSpawn(
  cmd: string,
  args: string[],
  opts: { cwd: string; timeout: number }
): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { cwd: opts.cwd, timeout: opts.timeout });
    let stdout = "";
    let stderr = "";
    child.stdout?.on("data", (d: Buffer) => (stdout += d.toString()));
    child.stderr?.on("data", (d: Buffer) => (stderr += d.toString()));
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve({ stdout, stderr });
      else {
        const err = new Error(`7zip exited with code ${code}: ${stderr || stdout}`);
        (err as any).stdout = stdout;
        (err as any).stderr = stderr;
        reject(err);
      }
    });
  });
}

const COMPRESS_ERROR_MSG = {
  invalidName: "压缩或解压的文件名中包含非法字符，请重命名更改文件！",
  exitErr: "解压、压缩程序异常，确保您要处理的文件存在并且合法，请稍后重试！",
  startErr: "解压/压缩程序启动失败！请确保 daemon/lib 目录下文件存在且权限正确！如果依然无效，请重新安装面板",
  timeoutErr: "解压/压缩任务超时，已自动结束！"
};

function checkFileName(fileName: string) {
  const disableList = ['"', "'", "?", "|", "&"];
  for (const iterator of disableList) {
    if (fileName.includes(iterator)) return false;
  }
  return true;
}

export async function compress(
  sourceZip: string,
  files: string[],
  fileCode?: string
): Promise<boolean> {
  if (!checkFileName(sourceZip) || files.some((v) => !checkFileName(v)))
    throw new Error(COMPRESS_ERROR_MSG.invalidName);
  return await useZip(sourceZip, files, fileCode);
}

export async function decompress(
  zipPath: string,
  dest: string,
  fileCode?: string
): Promise<boolean> {
  if (!checkFileName(zipPath) || !checkFileName(dest))
    throw new Error(COMPRESS_ERROR_MSG.invalidName);

  const tryUnzip = async () => {
    if (!isZipFormat(zipPath)) {
      const fileExt = getFileExtension(zipPath);
      throw new Error(`缺少 7zip 依赖库支持，暂无法解压 ${fileExt} 格式文件。`);
    }

    if (isMultiVolume(zipPath)) {
      throw new Error("7zip未加载，不支持分卷压缩包的解压。分卷压缩包（包括zip、7z、rar等格式）需要启用7zip支持才能正确解压，请联系管理员尝试安装 7zip 依赖库功能。");
    }
    try {
      return await useUnzip(zipPath, dest, fileCode || "utf-8");
    } catch (error: any) {
      logger.error(`ZIP 解压失败: ${error.message}`);
      throw new Error(
        `ZIP文件解压失败，可能是因为文件损坏或不完整：${error?.message}`
      );
    }
  };

  if (await check7zipStatus()) {
    try {
      return await use7zip(zipPath, dest);
    } catch (error) {
      // if 7zip is not working, try to use unzip
      return await tryUnzip();
    }
  } else {
    return await tryUnzip();
  }
}

export interface ArchiveEntryInfo {
  name: string;
  isDirectory: boolean;
  // Symbolic-link target as stored in the archive (present only for links).
  linkTarget?: string;
}

export async function listArchiveEntries(sourceArchive: string): Promise<ArchiveEntryInfo[]> {
  const { stdout } = await runSpawn(
    SEVEN_ZIP_PATH,
    ["l", "-slt", "-ba", "-sccUTF-8", sourceArchive],
    {
      cwd: path.dirname(sourceArchive),
      timeout: ZIP_TIMEOUT_SECONDS * 1000
    }
  );

  const entries: ArchiveEntryInfo[] = [];
  let currentEntry: ArchiveEntryInfo | undefined;
  for (const line of stdout.split(/\r?\n/)) {
    if (line.startsWith("Path = ")) {
      if (currentEntry) entries.push(currentEntry);
      currentEntry = {
        name: line.slice("Path = ".length),
        isDirectory: false
      };
    } else if (
      currentEntry &&
      (line === "Folder = +" || line === "Attributes = D" || line.startsWith("Attributes = D "))
    ) {
      currentEntry.isDirectory = true;
    } else if (currentEntry && line.startsWith("Symbolic Link = ")) {
      // 7-Zip reports the link target for symlink entries; empty for regular
      // files. The caller needs it to contain-check links before extraction.
      const target = line.slice("Symbolic Link = ".length);
      if (target) currentEntry.linkTarget = target;
    }
  }
  if (currentEntry) entries.push(currentEntry);
  return entries;
}

/**
 * Decompress using 7zip
 */
async function use7zip(sourceZip: string, destDir: string): Promise<boolean> {
  try {
    await fs.ensureDir(destDir);
    const args = ["x", sourceZip, `-o${destDir}`, "-aoa"];
    logger.info(`使用7zip解压到指定目录: ${`${SEVEN_ZIP_PATH} ${args.join(" ")}`}`);

    const { stdout, stderr } = await runSpawn(SEVEN_ZIP_PATH, args, {
      cwd: path.dirname(sourceZip),
      timeout: ZIP_TIMEOUT_SECONDS * 1000
    });

    const hasErrors =
      stdout.includes("ERRORS:") ||
      stdout.includes("ERROR:") ||
      stdout.includes("Open Errors:") ||
      stdout.includes("Missing volume") ||
      stdout.includes("Data Error") ||
      stdout.includes("Archives with Errors:");

    if (hasErrors) {
      const errorLines = stdout
        .split("\n")
        .filter(
          (line) =>
            line.includes("ERROR") ||
            line.includes("Missing volume") ||
            line.includes("Data Error") ||
            line.includes("Open Errors") ||
            line.includes("Archives with Errors")
        );

      let cleanErrorMsg: string;
      if (stdout.includes("Missing volume")) {
        const volumeMatch = stdout.match(/Missing volume\s*:\s*([^\s\n]+)/);
        if (volumeMatch) {
          cleanErrorMsg = `缺少分卷文件: ${volumeMatch[1]}`;
        } else {
          cleanErrorMsg = "缺少分卷文件";
        }
      } else if (stdout.includes("Data Error")) {
        cleanErrorMsg = "压缩包数据损坏";
      } else if (stdout.includes("Open Errors")) {
        cleanErrorMsg = "压缩包无法打开";
      } else {
        const firstError = errorLines[0]?.trim() || "未知错误";
        cleanErrorMsg = firstError.length > 100 ? firstError.substring(0, 100) + "..." : firstError;
      }

      logger.error(`7zip解压出现错误: ${cleanErrorMsg}`);
      throw new Error(`解压失败: ${cleanErrorMsg}`);
    }

    if (stderr && stderr.trim()) {
      logger.warn(`7zip解压警告: ${stderr}`);
    }

    if (stdout.includes("Everything is Ok")) {
      logger.info("7zip解压完成: Everything is Ok");
    } else {
      const resultLines = stdout
        .split("\n")
        .filter((line) => line.trim())
        .slice(-3);
      logger.info(`7zip解压完成: ${resultLines.join("; ")}`);
    }
    return true;
  } catch (error: any) {
    let simpleErrorMsg: string;
    if (error.message.includes("Missing volume")) {
      const volumeMatch = error.message.match(/Missing volume\s*:\s*([^\s\n]+)/);
      simpleErrorMsg = volumeMatch
        ? `缺少分卷文件: ${volumeMatch[1]}`
        : "缺少分卷文件";
    } else if (error.message.includes("timeout")) {
      simpleErrorMsg = "解压超时";
    } else if (error.message.includes("ENOENT")) {
      simpleErrorMsg = "7zip程序未找到";
    } else if (error.message.includes("Command failed")) {
      simpleErrorMsg = "解压过程中出现错误";
    } else {
      simpleErrorMsg = "解压失败";
    }

    logger.error(
      `7zip解压失败: ${simpleErrorMsg} (详细: ${error.message.substring(0, 200)})`
    );
    throw new Error(`解压失败: ${simpleErrorMsg}`);
  }
}

// ./file-zip -mode 2 --zipPath aaa.zip --DistDirPath 123412124 --code GBK
async function useUnzip(sourceZip: string, destDir: string, code = "utf-8"): Promise<boolean> {
  const params = [
    "--mode=2",
    `--zipPath=${path.basename(sourceZip)}`,
    `--distDirPath=${path.normalize(destDir)}`,
    `--code=${code}`
  ];
  logger.info(`Function useUnzip(): Command: ${GOLANG_ZIP_PATH} ${params.join(" ")}`);
  const subProcess = new ProcessWrapper(
    GOLANG_ZIP_PATH,
    params,
    path.dirname(sourceZip),
    ZIP_TIMEOUT_SECONDS,
    code
  );
  subProcess.setErrMsg(COMPRESS_ERROR_MSG);
  return subProcess.start();
}

// ./file-zip -mode 1 --file main.go --file file-zip --file 123 --file README.md --zipPath aaabb.zip
async function useZip(distZip: string, files: string[], code = "utf-8"): Promise<boolean> {
  if (!files || files.length == 0) throw new Error("请至少选择一个文件！");
  const cwd = path.dirname(distZip);
  const params = ["--mode=1", `--code=${code}`, `--zipPath=${path.basename(distZip)}`];
  files.forEach((v) => {
    const relativePath = path.relative(cwd, v);
    if (relativePath.startsWith("..") || path.isAbsolute(relativePath)) {
      throw new Error(COMPRESS_ERROR_MSG.invalidName);
    }
    params.push(`--file=${relativePath}`);
  });
  logger.info(
    `Function useZip(): Command: ${GOLANG_ZIP_PATH} ${params.join(" ")}, CWD: ${path.dirname(
      distZip
    )}`
  );
  const subProcess = new ProcessWrapper(
    GOLANG_ZIP_PATH,
    params,
    cwd,
    ZIP_TIMEOUT_SECONDS,
    code
  );
  subProcess.setErrMsg(COMPRESS_ERROR_MSG);
  return subProcess.start();
}
