export const SUPPORTED_INPUT_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];

export const OUTPUT_FORMATS = ["jpeg", "png", "webp"] as const;

export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export const MIN_DIMENSION = 1;
export const MAX_DIMENSION = 5000;

export const MIN_QUALITY = 1;
export const MAX_QUALITY = 100;

export const HEX_COLOR_PATTERN = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
