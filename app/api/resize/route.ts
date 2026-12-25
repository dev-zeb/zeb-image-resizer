import { NextRequest, NextResponse } from "next/server";
import { parseResizeRequest } from "../../../lib/resizeRequest";
import { CONTENT_TYPES, resizeImage } from "../../../lib/resizeImage";

export async function POST(request: NextRequest) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Request must be multipart form data" },
      { status: 400 }
    );
  }

  const parsed = parseResizeRequest(formData);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: parsed.status });
  }

  const { image, ...options } = parsed.job;

  try {
    const input = Buffer.from(await image.arrayBuffer());
    const output = await resizeImage(input, options);

    return new NextResponse(new Uint8Array(output), {
      headers: {
        "Content-Type": CONTENT_TYPES[options.format],
        "Content-Disposition": `attachment; filename="resized.${options.format}"`,
      },
    });
  } catch (error) {
    console.error("Image processing error:", error);
    return NextResponse.json(
      { error: "Failed to process image" },
      { status: 500 }
    );
  }
}
