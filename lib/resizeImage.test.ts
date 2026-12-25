// @vitest-environment node
import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { resizeImage, ResizeImageOptions } from "./resizeImage";
import { makeImage, pixelAt } from "../test/fixtures";

const RED = { r: 255, g: 0, b: 0, alpha: 1 };

const options = (
  overrides: Partial<ResizeImageOptions> = {}
): ResizeImageOptions => ({
  width: 100,
  height: 100,
  quality: 85,
  format: "png",
  backgroundColor: "#ffffff",
  transparentBackground: false,
  ...overrides,
});

describe("resizeImage", () => {
  it.each(["jpeg", "png", "webp"] as const)(
    "outputs %s at the requested size",
    async (format) => {
      const input = await makeImage({ width: 400, height: 300 });
      const output = await resizeImage(
        input,
        options({ width: 200, height: 150, format })
      );
      const meta = await sharp(output).metadata();
      expect(meta.format).toBe(format);
      expect(meta.width).toBe(200);
      expect(meta.height).toBe(150);
    }
  );

  it("can enlarge images", async () => {
    const input = await makeImage({ width: 50, height: 50 });
    const meta = await sharp(
      await resizeImage(input, options({ width: 500, height: 500 }))
    ).metadata();
    expect([meta.width, meta.height]).toEqual([500, 500]);
  });

  it("letterboxes with the background colour instead of stretching", async () => {
    // 200x100 into 100x100: the image fills the middle 100x50 band.
    const input = await makeImage({ width: 200, height: 100, color: RED });
    const output = await resizeImage(
      input,
      options({ backgroundColor: "#0000ff" })
    );

    expect(await pixelAt(output, 50, 2)).toEqual({ r: 0, g: 0, b: 255, a: 255 });
    expect(await pixelAt(output, 50, 50)).toEqual({ r: 255, g: 0, b: 0, a: 255 });
  });

  it("uses the same fit when the background is transparent", async () => {
    const input = await makeImage({ width: 200, height: 100, color: RED });
    const output = await resizeImage(
      input,
      options({ transparentBackground: true })
    );

    expect((await pixelAt(output, 50, 2)).a).toBe(0);
    expect(await pixelAt(output, 50, 50)).toEqual({ r: 255, g: 0, b: 0, a: 255 });
  });

  it("fills transparent source pixels with the background colour", async () => {
    const input = await makeImage({
      width: 100,
      height: 100,
      color: { r: 0, g: 0, b: 0, alpha: 0 },
    });
    const output = await resizeImage(
      input,
      options({ backgroundColor: "#00ff00" })
    );
    expect(await pixelAt(output, 50, 50)).toEqual({ r: 0, g: 255, b: 0, a: 255 });
  });

  it("keeps transparency in PNG and WebP output", async () => {
    const input = await makeImage({ width: 200, height: 100 });
    for (const format of ["png", "webp"] as const) {
      const output = await resizeImage(
        input,
        options({ format, transparentBackground: true })
      );
      expect((await sharp(output).metadata()).hasAlpha).toBe(true);
    }
  });

  it("uses white, not black, for a transparent JPEG background", async () => {
    const input = await makeImage({ width: 200, height: 100, color: RED });
    const output = await resizeImage(
      input,
      options({ format: "jpeg", transparentBackground: true })
    );
    const corner = await pixelAt(output, 50, 2);
    // JPEG is lossy, so allow a small tolerance.
    expect(corner.r).toBeGreaterThan(245);
    expect(corner.g).toBeGreaterThan(245);
    expect(corner.b).toBeGreaterThan(245);
  });

  it("produces smaller JPEGs at lower quality", async () => {
    const input = await sharp({
      create: {
        width: 300,
        height: 300,
        channels: 3,
        background: { r: 0, g: 0, b: 0 },
        noise: { type: "gaussian", mean: 128, sigma: 60 },
      },
    })
      .png()
      .toBuffer();

    const low = await resizeImage(
      input,
      options({ width: 300, height: 300, format: "jpeg", quality: 20 })
    );
    const high = await resizeImage(
      input,
      options({ width: 300, height: 300, format: "jpeg", quality: 95 })
    );
    expect(low.length).toBeLessThan(high.length);
  });

  it("applies the EXIF orientation before resizing", async () => {
    // Stored as 200x100 landscape, but EXIF orientation 6 means it is shown
    // rotated 90° as a 100x200 portrait (as a phone camera would save it).
    const input = await sharp(await makeImage({ width: 200, height: 100, color: RED }))
      .jpeg()
      .withMetadata({ orientation: 6 })
      .toBuffer();

    const output = await resizeImage(
      input,
      options({ width: 100, height: 200, backgroundColor: "#0000ff" })
    );

    // Oriented correctly, the image fills the whole portrait frame. Without
    // rotation it would be a 100x50 band with blue bars above and below.
    const top = await pixelAt(output, 50, 5);
    expect(top.r).toBeGreaterThan(200);
    expect(top.b).toBeLessThan(50);
  });

  it("rejects input that is not an image", async () => {
    await expect(
      resizeImage(Buffer.from("not an image"), options())
    ).rejects.toThrow();
  });
});
