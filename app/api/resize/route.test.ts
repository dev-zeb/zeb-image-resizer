// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import sharp from "sharp";
import { POST } from "./route";
import { makeImage, toFile } from "../../../test/fixtures";

const post = (body: FormData | string, headers?: Record<string, string>) =>
  POST(
    new NextRequest("http://localhost/api/resize", {
      method: "POST",
      body,
      headers,
    })
  );

const buildForm = async (overrides: Record<string, string | File> = {}) => {
  const fields: Record<string, string | File> = {
    image: toFile(await makeImage({ width: 400, height: 200 })),
    width: "200",
    height: "100",
    quality: "80",
    format: "png",
    backgroundColor: "#ffffff",
    transparentBackground: "false",
    ...overrides,
  };
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.append(key, value);
  return form;
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("POST /api/resize", () => {
  it.each([
    ["png", "image/png"],
    ["jpeg", "image/jpeg"],
    ["webp", "image/webp"],
  ])("returns a resized %s image", async (format, contentType) => {
    const response = await post(await buildForm({ format }));

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe(contentType);
    expect(response.headers.get("Content-Disposition")).toBe(
      `attachment; filename="resized.${format}"`
    );

    const meta = await sharp(Buffer.from(await response.arrayBuffer())).metadata();
    expect(meta.format).toBe(format);
    expect([meta.width, meta.height]).toEqual([200, 100]);
  });

  it("returns 400 with a message for invalid input", async () => {
    const response = await post(await buildForm({ width: "abc" }));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: "Width and height must be whole numbers between 1 and 5000",
    });
  });

  it("returns 400 when there is no image", async () => {
    const form = await buildForm();
    form.delete("image");
    const response = await post(form);
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "No image provided" });
  });

  it("returns 400 when the body is not form data", async () => {
    const response = await post("{}", { "Content-Type": "application/json" });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: "Request must be multipart form data",
    });
  });

  it("returns 500 when the file cannot be decoded", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const broken = toFile(Buffer.from("definitely not a png"));
    const response = await post(await buildForm({ image: broken }));
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Failed to process image" });
  });
});
