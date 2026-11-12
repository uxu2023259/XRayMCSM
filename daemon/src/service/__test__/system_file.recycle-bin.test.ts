import fs from "fs-extra";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("mcsmanager-common", () => ({ ProcessWrapper: class {} }));
vi.mock("../../common/compress", () => ({
  compress: vi.fn(),
  decompress: vi.fn(),
  listArchiveEntries: vi.fn()
}));
vi.mock("../../entity/config", () => ({
  globalConfiguration: { config: { maxZipFileSize: 5 } }
}));
vi.mock("../../i18n", () => ({ $t: (key: string) => key, i18next: { language: "en" } }));
vi.mock("../log", () => ({ default: { warn: vi.fn() } }));

let temporaryRoot = "";
let instanceRoot = "";
let FileManager: typeof import("../system_file").default;

beforeEach(async () => {
  vi.resetModules();
  temporaryRoot = await fs.mkdtemp(path.join(os.tmpdir(), "xraymc-recycle-bin-"));
  instanceRoot = path.join(temporaryRoot, "instance");
  await fs.ensureDir(instanceRoot);
  FileManager = (await import("../system_file")).default;
});

afterEach(async () => {
  vi.restoreAllMocks();
  await fs.remove(temporaryRoot);
});

describe("FileManager recycle bin", () => {
  it("shares one bin across directories and keeps restore paths intact", async () => {
    const fileManager = new FileManager(instanceRoot, "utf-8");
    await fs.ensureDir(path.join(instanceRoot, "north"));
    await fs.ensureDir(path.join(instanceRoot, "south", "nested"));
    await fs.writeFile(path.join(instanceRoot, "north", "first.txt"), "first");
    await fs.writeFile(path.join(instanceRoot, "south", "nested", "second.txt"), "second");

    await fileManager.delete("north/first.txt");
    await fileManager.delete("south/nested/second.txt");

    const page = await fileManager.listRecycleBin(0, 40);
    expect(page.total).toBe(2);
    expect(page.items.map((item) => item.path).sort()).toEqual([
      "/north/first.txt",
      "/south/nested/second.txt"
    ]);
    expect(await fs.pathExists(path.join(instanceRoot, ".mcsmanager-recycle-bin"))).toBe(true);

    const firstItem = page.items.find((item) => item.path === "/north/first.txt");
    expect(firstItem).toBeDefined();
    await fileManager.restoreFromRecycleBin(firstItem!.id);
    expect(await fs.readFile(path.join(instanceRoot, "north", "first.txt"), "utf8")).toBe("first");
    expect((await fileManager.listRecycleBin(0, 40)).total).toBe(1);
  });

  it("permanently removes every recycle entry while keeping the validated marker", async () => {
    const fileManager = new FileManager(instanceRoot, "utf-8");
    await fs.ensureDir(path.join(instanceRoot, "one"));
    await fs.ensureDir(path.join(instanceRoot, "two"));
    await fs.writeFile(path.join(instanceRoot, "one", "first.txt"), "first");
    await fs.writeFile(path.join(instanceRoot, "two", "second.txt"), "second");
    await fileManager.delete("one/first.txt");
    await fileManager.delete("two/second.txt");

    await expect(fileManager.emptyRecycleBin()).resolves.toEqual({ total: 2, removed: 2, failed: 0 });
    expect((await fileManager.listRecycleBin(0, 40)).total).toBe(0);
    expect(
      await fs.readFile(
        path.join(instanceRoot, ".mcsmanager-recycle-bin", ".mcsmanager-bin-v1"),
        "utf8"
      )
    ).toBe("XRayMC recycle bin v1\n");
    await expect(fs.pathExists(path.join(instanceRoot, "one", "first.txt"))).resolves.toBe(false);
    await expect(fs.pathExists(path.join(instanceRoot, "two", "second.txt"))).resolves.toBe(false);
  });

  it("keeps each instance recycle bin isolated from other instances", async () => {
    const fileManager = new FileManager(instanceRoot, "utf-8");
    const otherInstanceRoot = path.join(temporaryRoot, "other-instance");
    await fs.ensureDir(otherInstanceRoot);
    const otherFileManager = new FileManager(otherInstanceRoot, "utf-8");
    await fs.writeFile(path.join(instanceRoot, "first.txt"), "first");
    await fs.writeFile(path.join(otherInstanceRoot, "second.txt"), "second");
    await fileManager.delete("first.txt");
    await otherFileManager.delete("second.txt");

    await fileManager.emptyRecycleBin();

    expect((await fileManager.listRecycleBin(0, 40)).total).toBe(0);
    const remainingOtherInstanceItems = await otherFileManager.listRecycleBin(0, 40);
    expect(remainingOtherInstanceItems.total).toBe(1);
    expect(
      await fs.readFile(
        path.join(
          otherInstanceRoot,
          ".mcsmanager-recycle-bin",
          remainingOtherInstanceItems.items[0].id,
          "payload"
        ),
        "utf8"
      )
    ).toBe("second");
  });

  it("does not follow a link out of the recycle bin while clearing", async (context) => {
    const fileManager = new FileManager(instanceRoot, "utf-8");
    const outsidePath = path.join(temporaryRoot, "outside");
    await fs.ensureDir(outsidePath);
    await fs.writeFile(path.join(outsidePath, "keep.txt"), "keep");
    await fs.writeFile(path.join(instanceRoot, "trashed.txt"), "trash");
    await fileManager.delete("trashed.txt");

    const linkPath = path.join(instanceRoot, ".mcsmanager-recycle-bin", "external-link");
    try {
      await fs.symlink(outsidePath, linkPath, process.platform === "win32" ? "junction" : "dir");
    } catch {
      context.skip();
      return;
    }

    const result = await fileManager.emptyRecycleBin();
    expect(result.failed).toBe(0);
    expect(await fs.readFile(path.join(outsidePath, "keep.txt"), "utf8")).toBe("keep");
    expect(await fs.pathExists(linkPath)).toBe(false);
  });

  it("refuses to clear an unrecognized directory at the recycle-bin path", async () => {
    const fileManager = new FileManager(instanceRoot, "utf-8");
    const binPath = path.join(instanceRoot, ".mcsmanager-recycle-bin");
    await fs.ensureDir(binPath);
    await fs.writeFile(path.join(binPath, ".mcsmanager-bin-v1"), "not a recycle bin");
    await fs.writeFile(path.join(binPath, "keep.txt"), "keep");

    await expect(fileManager.emptyRecycleBin()).rejects.toThrow();
    expect(await fs.readFile(path.join(binPath, "keep.txt"), "utf8")).toBe("keep");
  });

  it("rejects an invalid restore id without creating a recycle bin", async () => {
    const fileManager = new FileManager(instanceRoot, "utf-8");

    await expect(fileManager.restoreFromRecycleBin("../outside")).rejects.toThrow();
    expect(await fs.pathExists(path.join(instanceRoot, ".mcsmanager-recycle-bin"))).toBe(false);
  });

  it("serializes new deletions behind a running empty operation", async () => {
    const fileManager = new FileManager(instanceRoot, "utf-8");
    await fs.writeFile(path.join(instanceRoot, "before.txt"), "before");
    await fs.writeFile(path.join(instanceRoot, "after.txt"), "after");
    const oldItem = await fileManager.trash("before.txt");
    const oldEntryPath = path.join(instanceRoot, ".mcsmanager-recycle-bin", oldItem.id);

    let startRemoval!: () => void;
    const removalStarted = new Promise<void>((resolve) => {
      startRemoval = resolve;
    });
    let finishRemoval!: () => void;
    const removalGate = new Promise<void>((resolve) => {
      finishRemoval = resolve;
    });
    const originalRemove = fs.remove.bind(fs);
    vi.spyOn(fs, "remove").mockImplementation(async (targetPath) => {
      if (path.resolve(targetPath) === path.resolve(oldEntryPath)) {
        startRemoval();
        await removalGate;
      }
      await originalRemove(targetPath);
    });

    const clearPromise = fileManager.emptyRecycleBin();
    await removalStarted;
    let trashFinished = false;
    const trashPromise = fileManager.trash("after.txt").then((item) => {
      trashFinished = true;
      return item;
    });
    await Promise.resolve();
    expect(trashFinished).toBe(false);

    finishRemoval();
    await Promise.all([clearPromise, trashPromise]);

    const remaining = await fileManager.listRecycleBin(0, 40);
    expect(remaining.total).toBe(1);
    expect(remaining.items[0].path).toBe("/after.txt");
  });
});
