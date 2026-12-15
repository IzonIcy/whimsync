import { fileTypeFromStream } from "file-type";

export function getExtension(filename: string): string {
  const idx = filename.lastIndexOf(".");
  return idx === -1 ? "" : filename.slice(idx).toLowerCase();
}

export async function isTextLike(file: File): Promise<boolean> {
  try {
    const reader = file.stream().getReader();
    const decoder = new TextDecoder("utf-8", { fatal: true });

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (!value) continue;

      if (value.includes(0)) {
        await reader.cancel();
        return false;
      }

      decoder.decode(value, { stream: true });
    }

    // Flushes the decoder: a final character cut off mid-sequence throws here.
    decoder.decode();

    return true;
  } catch {
    return false;
  }
}

export async function matchesMagicBytes(
  file: File,
  expectedMimes: string[],
): Promise<boolean> {
  const detected = await fileTypeFromStream(file.stream() as any);
  return !!detected && expectedMimes.includes(detected.mime);
}
