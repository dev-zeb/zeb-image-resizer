import sharp from "sharp";
import type { OutputFormat } from "./resizeRequest";

export interface ResizeImageOptions {
  width: number;
  height: number;
  quality: number;
  format: OutputFormat;
  backgroundColor: string;
  transparentBackground: boolean;
}

const TRANSPARENT = { r: 0, g: 0, b: 0, alpha: 0 };

// JPEG has no alpha channel, so a "transparent" background falls back to white.
const JPEG_TRANSPARENT_FALLBACK = "#ffffff";

export const CONTENT_TYPES: Record<OutputFormat, string> = {
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

/**
 * Fits the image inside width x height without distorting it. Any leftover
 * area (and any transparent pixels in the source) is filled with the
 * background color, or kept transparent when requested and supported.
 */
export const resizeImage = async (
  input: Buffer,
  options: ResizeImageOptions
): Promise<Buffer> => {
  const { width, height, quality, format } = options;

  const keepTransparency = options.transparentBackground && format !== "jpeg";
  const backgroundColor = options.transparentBackground
    ? JPEG_TRANSPARENT_FALLBACK
    : options.backgroundColor;

  // sharp always flattens before resizing, whatever the call order, so the
  // padding added by "contain" must get its colour from the resize itself.
  // rotate() with no angle applies the EXIF orientation (as browsers do when
  // reporting the image's size), so phone photos are not turned sideways.
  let pipeline = sharp(input).rotate().resize(width, height, {
    fit: "contain",
    background: keepTransparency ? TRANSPARENT : backgroundColor,
  });

  if (!keepTransparency) {
    pipeline = pipeline.flatten({ background: backgroundColor });
  }

  if (format === "png") {
    // PNG is lossless: quality does not apply.
    pipeline = pipeline.png();
  } else if (format === "webp") {
    pipeline = pipeline.webp({ quality, lossless: quality === 100 });
  } else {
    pipeline = pipeline.jpeg({ quality });
  }

  return pipeline.toBuffer();
};
