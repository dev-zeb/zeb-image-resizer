import sharp from "sharp";

interface FixtureOptions {
  width: number;
  height: number;
  color?: { r: number; g: number; b: number; alpha?: number };
  format?: "png" | "jpeg";
}

/** Builds a solid-colour image in memory for tests. */
export const makeImage = async ({
  width,
  height,
  color = { r: 255, g: 0, b: 0, alpha: 1 },
  format = "png",
}: FixtureOptions): Promise<Buffer> => {
  const image = sharp({
    create: {
      width,
      height,
      channels: 4,
      background: { alpha: 1, ...color },
    },
  });
  return format === "png" ? image.png().toBuffer() : image.jpeg().toBuffer();
};

export const toFile = (
  buffer: Buffer,
  name = "photo.png",
  type = "image/png"
): File => new File([new Uint8Array(buffer)], name, { type });

/** Reads the RGBA value of one pixel. */
export const pixelAt = async (buffer: Buffer, x: number, y: number) => {
  const { data, info } = await sharp(buffer)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const offset = (y * info.width + x) * info.channels;
  return {
    r: data[offset],
    g: data[offset + 1],
    b: data[offset + 2],
    a: data[offset + 3],
  };
};
