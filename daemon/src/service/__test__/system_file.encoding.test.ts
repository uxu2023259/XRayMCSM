import fs from "fs-extra";
import iconv from "iconv-lite";
import os from "os";
import path from "path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const compressionMocks = vi.hoisted(() => ({
  compress: vi.fn(async () => undefined),
  decompress: vi.fn(async () => undefined)
}));

vi.mock("../../common/compress", () => ({
  compress: compressionMocks.compress,
  decompress: compressionMocks.decompress,
  listArchiveEntries: vi.fn(async () => [])
}));

vi.mock("../../entity/config", () => ({
  globalConfiguration: { config: { maxZipFileSize: 1 } }
}));

vi.mock("node-stream-zip", () => ({
  default: {
    async: class {
      async entries() {
        return {
          "source.txt": { name: "source.txt", isDirectory: false, attr: 0 }
        };
      }

      async close() {}
    }
  }
}));

import FileManager from "../system_file";

describe("FileManager text encoding", () => {
  let root: string;

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), "mcs-file-encoding-"));
    compressionMocks.compress.mockClear();
    compressionMocks.decompress.mockClear();
  });

  afterEach(() => {
    fs.removeSync(root);
  });

  it("uses UTF-8 for new file managers and preserves existing file bytes", () => {
    const legacyFile = path.join(root, "legacy.txt");
    const originalBytes = iconv.encode("旧文件内容", "gbk");
    fs.writeFileSync(legacyFile, originalBytes);

    const manager = new FileManager(root);

    expect(manager.fileCode).toBe("utf-8");
    expect(fs.readFileSync(legacyFile)).toEqual(originalBytes);
  });

  it("reads and writes Simplified Chinese text with UTF-8 bytes by default", async () => {
    const manager = new FileManager(root);
    const text = "简体中文文件内容";
    await manager.newFile("utf8.txt");

    await manager.writeFile("utf8.txt", text);

    expect(fs.readFileSync(path.join(root, "utf8.txt"))).toEqual(Buffer.from(text, "utf8"));
    await expect(manager.readFile("utf8.txt")).resolves.toBe(text);
  });

  it.each([
    { name: "UTF-8", requestedCode: undefined, expectedCode: "utf-8" },
    { name: "GBK", requestedCode: "gbk", expectedCode: "gbk" }
  ])("passes the $name encoding through zip and unzip", async ({ requestedCode, expectedCode }) => {
    const manager = new FileManager(root, requestedCode);
    await manager.newFile("source.txt");
    await manager.writeFile("source.txt", "测试内容");
    await manager.newFile("archive.zip");
    await fs.ensureDir(path.join(root, "output"));

    await manager.zip("archive.zip", ["source.txt"]);
    await manager.unzip("archive.zip", "output");

    expect(compressionMocks.compress).toHaveBeenCalledWith(
      path.join(root, "archive.zip"),
      [path.join(root, "source.txt")],
      expectedCode
    );
    expect(compressionMocks.decompress).toHaveBeenCalledWith(
      path.join(root, "archive.zip"),
      path.join(root, "output"),
      expectedCode
    );
  });

  it("retains explicit GBK bytes when reading and saving an unchanged file", async () => {
    const manager = new FileManager(root, "gbk");
    const originalBytes = iconv.encode("旧版服务器文件", "gbk");
    const filePath = path.join(root, "legacy-gbk.txt");
    fs.writeFileSync(filePath, originalBytes);

    const content = await manager.readFile("legacy-gbk.txt");
    await manager.writeFile("legacy-gbk.txt", content);

    expect(fs.readFileSync(filePath)).toEqual(originalBytes);
  });
});
