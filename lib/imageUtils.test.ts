import { afterEach, describe, expect, it, vi } from "vitest";
import {
  calculateAspectRatio,
  formatFileSize,
  getImageDimensions,
  validateImageFile,
} from "./imageUtils";
import { MAX_FILE_SIZE } from "./constants";

const fileOf = (size: number, type: string) =>
  new File([new Uint8Array(size)], "file", { type });

describe("validateImageFile", () => {
  it.each(["image/jpeg", "image/png", "image/webp", "image/gif"])(
    "accepts %s",
    (type) => {
      expect(validateImageFile(fileOf(10, type))).toBeNull();
    }
  );

  it.each(["image/svg+xml", "image/bmp", "application/pdf", ""])(
    "rejects %j",
    (type) => {
      expect(validateImageFile(fileOf(10, type))).toMatch(/valid image file/);
    }
  );

  it("accepts a file exactly at the size limit", () => {
    expect(validateImageFile(fileOf(MAX_FILE_SIZE, "image/png"))).toBeNull();
  });

  it("rejects a file over the size limit", () => {
    expect(validateImageFile(fileOf(MAX_FILE_SIZE + 1, "image/png"))).toMatch(
      /less than 10MB/
    );
  });
});

describe("calculateAspectRatio", () => {
  it.each([
    [1920, 1080, "16:9"],
    [1000, 1000, "1:1"],
    [1080, 1080, "1:1"],
    [1200, 800, "3:2"],
    [1024, 768, "4:3"],
    [2560, 1080, "21:9"],
    [1080, 1920, "9:16"],
    [820, 312, "205:78"],
  ])("%i x %i is %s", (width, height, expected) => {
    expect(calculateAspectRatio(width, height)).toBe(expected);
  });
});

describe("formatFileSize", () => {
  it.each([
    [0, "0 Bytes"],
    [500, "500 Bytes"],
    [1024, "1 KB"],
    [1536, "1.5 KB"],
    [10 * 1024 * 1024, "10 MB"],
  ])("%i bytes is %s", (bytes, expected) => {
    expect(formatFileSize(bytes)).toBe(expected);
  });
});

describe("getImageDimensions", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const stubImage = (outcome: "load" | "error") => {
    class FakeImage {
      width = 641.6;
      height = 480.2;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(_value: string) {
        queueMicrotask(() =>
          outcome === "load" ? this.onload?.() : this.onerror?.()
        );
      }
    }
    vi.stubGlobal("Image", FakeImage);
  };

  it("resolves with rounded dimensions and releases the URL", async () => {
    stubImage("load");
    const revoke = vi.spyOn(URL, "revokeObjectURL");

    await expect(
      getImageDimensions(fileOf(10, "image/png"))
    ).resolves.toEqual({ width: 642, height: 480 });
    expect(revoke).toHaveBeenCalledTimes(1);
  });

  it("rejects when the image cannot be decoded and still releases the URL", async () => {
    stubImage("error");
    const revoke = vi.spyOn(URL, "revokeObjectURL");

    await expect(getImageDimensions(fileOf(10, "image/png"))).rejects.toThrow(
      "Could not read image dimensions"
    );
    expect(revoke).toHaveBeenCalledTimes(1);
  });
});
