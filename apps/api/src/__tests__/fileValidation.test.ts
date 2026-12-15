import { describe, expect, test } from "bun:test";
import { isTextLike } from "../lib/fileValidation";

/** A File whose stream hands out exactly these chunks, so a split can be forced. */
function fileWithChunks(chunks: Uint8Array[]): File {
  const file = new File([new Uint8Array(0)], "upload.txt", {
    type: "text/plain",
  });
  Object.defineProperty(file, "stream", {
    value: () =>
      new ReadableStream({
        start(controller) {
          for (const chunk of chunks) controller.enqueue(chunk);
          controller.close();
        },
      }),
  });
  return file;
}

const encoder = new TextEncoder();

describe("isTextLike", () => {
  test("accepts a text file split across chunks", () => {
    expect(
      isTextLike(
        fileWithChunks([encoder.encode("hello "), encoder.encode("world")]),
      ),
    ).resolves.toBe(true);
  });

  test("rejects a NUL byte that only appears in a later chunk", () => {
    expect(
      isTextLike(
        fileWithChunks([encoder.encode("hello"), encoder.encode("wor\0ld")]),
      ),
    ).resolves.toBe(false);
  });

  test("rejects invalid UTF-8 that only appears in a later chunk", () => {
    expect(
      isTextLike(
        fileWithChunks([encoder.encode("hello"), new Uint8Array([0xff, 0xfe])]),
      ),
    ).resolves.toBe(false);
  });

  test("accepts a multi-byte character split across chunks", () => {
    const bytes = encoder.encode("café");
    expect(
      isTextLike(fileWithChunks([bytes.slice(0, 4), bytes.slice(4)])),
    ).resolves.toBe(true);
  });

  test("rejects a final character cut off mid-sequence", () => {
    expect(
      isTextLike(
        fileWithChunks([encoder.encode("hello"), new Uint8Array([0xc3])]),
      ),
    ).resolves.toBe(false);
  });
});
