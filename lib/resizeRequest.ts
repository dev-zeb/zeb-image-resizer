import { ResizeOptions } from "../types";
import {
  HEX_COLOR_PATTERN,
  MAX_DIMENSION,
  MAX_FILE_SIZE,
  MAX_QUALITY,
  MIN_DIMENSION,
  MIN_QUALITY,
  OUTPUT_FORMATS,
  SUPPORTED_INPUT_TYPES,
} from "./constants";

export type OutputFormat = ResizeOptions["format"];

export interface ResizeJob {
  image: File;
  width: number;
  height: number;
  quality: number;
  format: OutputFormat;
  backgroundColor: string;
  transparentBackground: boolean;
}

export type ParseResult =
  | { ok: true; job: ResizeJob }
  | { ok: false; status: number; error: string };

const fail = (status: number, error: string): ParseResult => ({
  ok: false,
  status,
  error,
});

const parseIntegerInRange = (
  value: FormDataEntryValue | null,
  min: number,
  max: number
): number | null => {
  if (typeof value !== "string" || value.trim() === "") return null;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) return null;
  return parsed;
};

const isOutputFormat = (value: unknown): value is OutputFormat =>
  typeof value === "string" &&
  (OUTPUT_FORMATS as readonly string[]).includes(value);

export const parseResizeRequest = (formData: FormData): ParseResult => {
  const image = formData.get("image");
  if (!(image instanceof File)) {
    return fail(400, "No image provided");
  }
  if (!SUPPORTED_INPUT_TYPES.includes(image.type)) {
    return fail(415, "Unsupported image type. Use JPEG, PNG, WebP or GIF");
  }
  if (image.size > MAX_FILE_SIZE) {
    return fail(413, "Image size must be less than 10MB");
  }

  const width = parseIntegerInRange(
    formData.get("width"),
    MIN_DIMENSION,
    MAX_DIMENSION
  );
  const height = parseIntegerInRange(
    formData.get("height"),
    MIN_DIMENSION,
    MAX_DIMENSION
  );
  if (width === null || height === null) {
    return fail(
      400,
      `Width and height must be whole numbers between ${MIN_DIMENSION} and ${MAX_DIMENSION}`
    );
  }

  const quality = parseIntegerInRange(
    formData.get("quality"),
    MIN_QUALITY,
    MAX_QUALITY
  );
  if (quality === null) {
    return fail(
      400,
      `Quality must be a whole number between ${MIN_QUALITY} and ${MAX_QUALITY}`
    );
  }

  const format = formData.get("format");
  if (!isOutputFormat(format)) {
    return fail(400, `Format must be one of: ${OUTPUT_FORMATS.join(", ")}`);
  }

  const rawBackground = formData.get("backgroundColor");
  const transparentBackground =
    formData.get("transparentBackground") === "true" ||
    rawBackground === "transparent";

  let backgroundColor = "#ffffff";
  if (!transparentBackground) {
    if (typeof rawBackground === "string" && rawBackground !== "") {
      if (!HEX_COLOR_PATTERN.test(rawBackground)) {
        return fail(400, "Background color must be a hex color like #ffffff");
      }
      backgroundColor = rawBackground;
    }
  }

  return {
    ok: true,
    job: {
      image,
      width,
      height,
      quality,
      format,
      backgroundColor,
      transparentBackground,
    },
  };
};
