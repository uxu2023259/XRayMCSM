const DEFAULT_MAX_PENDING_OUTPUT_BYTES = 1024 * 1024;

function getDataSize(data: any) {
  if (Buffer.isBuffer(data)) return data.length;
  if (typeof data === "string") return Buffer.byteLength(data);
  return Buffer.byteLength(String(data ?? ""));
}

function trimOversizedData(data: any, maxBytes: number) {
  const size = getDataSize(data);
  if (size <= maxBytes) return { data, size, droppedBytes: 0 };

  if (Buffer.isBuffer(data)) {
    const trimmed = Buffer.from(data.subarray(size - maxBytes));
    return {
      data: trimmed,
      size: trimmed.length,
      droppedBytes: size - trimmed.length
    };
  }

  const text = String(data ?? "");
  const trimmed = text.slice(-Math.floor(maxBytes / 4));
  const trimmedSize = getDataSize(trimmed);
  return {
    data: trimmed,
    size: trimmedSize,
    droppedBytes: Math.max(0, size - trimmedSize)
  };
}

export class BoundedOutputQueue {
  private items: any[] = [];
  private sizeBytes = 0;
  private droppedBytes = 0;

  constructor(private readonly maxBytes = DEFAULT_MAX_PENDING_OUTPUT_BYTES) {}

  public push(data: any) {
    const item = trimOversizedData(data, this.maxBytes);
    this.droppedBytes += item.droppedBytes;

    if (item.size <= 0) return;

    this.items.push(item.data);
    this.sizeBytes += item.size;

    while (this.sizeBytes > this.maxBytes && this.items.length > 0) {
      const removed = this.items.shift();
      const removedSize = getDataSize(removed);
      this.sizeBytes -= removedSize;
      this.droppedBytes += removedSize;
    }
  }

  public drain() {
    const items = this.items;
    const droppedBytes = this.droppedBytes;

    this.items = [];
    this.sizeBytes = 0;
    this.droppedBytes = 0;

    return {
      items,
      droppedBytes
    };
  }

  public getSizeBytes() {
    return this.sizeBytes;
  }

  public getDroppedBytes() {
    return this.droppedBytes;
  }
}
