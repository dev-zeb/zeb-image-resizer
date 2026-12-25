// @vitest-environment node
import { describe, expect, it } from "vitest";
import { parseResizeRequest } from "./resizeRequest";
import { MAX_FILE_SIZE } from "./constants";

const pngFile = (size = 10, type = "image/png") =>
  new File([new Uint8Array(size)], "photo.png", { type });

const buildForm = (overrides: Record<string, string | File | null> = {}) => {
  const fields: Record<string, string | File | null> = {
    image: pngFile(),
    width: "800",
    height: "600",
    quality: "85",
    format: "png",
    backgroundColor: "#ffffff",
    transparentBackground: "false",
    ...overrides,
  };
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value !== null) form.append(key, value);
  }
  return form;
};

describe("parseResizeRequest", () => {
  it("accepts a valid request", () => {
    const result = parseResizeRequest(buildForm());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.job).toMatchObject({
      width: 800,
      height: 600,
      quality: 85,
      format: "png",
      backgroundColor: "#ffffff",
      transparentBackground: false,
    });
    expect(result.job.image).toBeInstanceOf(File);
  });

  it("rejects a missing image", () => {
    expect(parseResizeRequest(buildForm({ image: null }))).toEqual({
      ok: false,
      status: 400,
      error: "No image provided",
    });
  });

  it("rejects an image sent as a plain string", () => {
    const result = parseResizeRequest(buildForm({ image: "not-a-file" }));
    expect(result).toMatchObject({ ok: false, status: 400 });
  });

  it("rejects unsupported image types with 415", () => {
    const result = parseResizeRequest(
      buildForm({ image: pngFile(10, "image/svg+xml") })
    );
    expect(result).toMatchObject({ ok: false, status: 415 });
  });

  it("rejects files over the size limit with 413", () => {
    const result = parseResizeRequest(
      buildForm({ image: pngFile(MAX_FILE_SIZE + 1) })
    );
    expect(result).toMatchObject({ ok: false, status: 413 });
  });

  it.each([
    ["missing", null],
    ["empty", ""],
    ["non-numeric", "abc"],
    ["partly numeric", "12px"],
    ["fractional", "10.5"],
    ["zero", "0"],
    ["negative", "-5"],
    ["too large", "5001"],
  ])("rejects a %s width", (_label, width) => {
    const result = parseResizeRequest(buildForm({ width }));
    expect(result).toMatchObject({ ok: false, status: 400 });
  });

  it("rejects an invalid height", () => {
    const result = parseResizeRequest(buildForm({ height: "NaN" }));
    expect(result).toMatchObject({ ok: false, status: 400 });
  });

  it("accepts dimensions at the limits", () => {
    const result = parseResizeRequest(buildForm({ width: "1", height: "5000" }));
    expect(result.ok).toBe(true);
  });

  it.each(["0", "101", "high", ""])("rejects quality %j", (quality) => {
    const result = parseResizeRequest(buildForm({ quality }));
    expect(result).toMatchObject({ ok: false, status: 400 });
  });

  it.each(["gif", "svg", "JPEG", ""])("rejects format %j", (format) => {
    const result = parseResizeRequest(buildForm({ format }));
    expect(result).toMatchObject({ ok: false, status: 400 });
  });

  it.each(["jpeg", "png", "webp"])("accepts format %s", (format) => {
    expect(parseResizeRequest(buildForm({ format })).ok).toBe(true);
  });

  it.each(["#fff", "#A1B2C3"])("accepts hex colour %s", (backgroundColor) => {
    const result = parseResizeRequest(buildForm({ backgroundColor }));
    expect(result.ok && result.job.backgroundColor).toBe(backgroundColor);
  });

  it.each(["#ff", "red", "#gggggg", "rgb(0,0,0)"])(
    "rejects colour %j",
    (backgroundColor) => {
      const result = parseResizeRequest(buildForm({ backgroundColor }));
      expect(result).toMatchObject({ ok: false, status: 400 });
    }
  );

  it("defaults the background to white when none is sent", () => {
    const result = parseResizeRequest(buildForm({ backgroundColor: null }));
    expect(result.ok && result.job.backgroundColor).toBe("#ffffff");
  });

  it("ignores the colour when the background is transparent", () => {
    const result = parseResizeRequest(
      buildForm({ transparentBackground: "true", backgroundColor: "nonsense" })
    );
    expect(result.ok && result.job.transparentBackground).toBe(true);
  });

  it('treats backgroundColor "transparent" as a transparent background', () => {
    const result = parseResizeRequest(
      buildForm({
        transparentBackground: "false",
        backgroundColor: "transparent",
      })
    );
    expect(result.ok && result.job.transparentBackground).toBe(true);
  });
});
