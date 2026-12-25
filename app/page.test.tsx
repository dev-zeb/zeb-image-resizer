import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Home from "./page";
import { getImageDimensions } from "../lib/imageUtils";

vi.mock("../lib/imageUtils", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/imageUtils")>()),
  getImageDimensions: vi.fn(),
}));

const mockedDimensions = vi.mocked(getImageDimensions);
const fetchMock = vi.fn();

const okResponse = () => ({
  ok: true,
  blob: async () => new Blob(["resized"], { type: "image/png" }),
});

const errorResponse = (body: unknown) => ({
  ok: false,
  json: async () => body,
});

const uploadImage = async (container: HTMLElement) => {
  const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;
  await userEvent.upload(
    input,
    new File([new Uint8Array(10)], "cat.png", { type: "image/png" })
  );
};

const sentField = (callIndex: number, field: string) =>
  (fetchMock.mock.calls[callIndex][1].body as FormData).get(field);

beforeEach(() => {
  mockedDimensions.mockResolvedValue({ width: 640, height: 480 });
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Home", () => {
  it("resizes an uploaded image to its original size by default", async () => {
    fetchMock.mockResolvedValue(okResponse());
    const { container } = render(<Home />);

    await uploadImage(container);

    expect(await screen.findByAltText("Resized")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe("/api/resize");
    expect(sentField(0, "width")).toBe("640");
    expect(sentField(0, "height")).toBe("480");
    expect(sentField(0, "format")).toBe("png");
    expect(
      screen.getByRole("button", { name: /Download Image/ })
    ).toBeEnabled();
  });

  it("shows the server's error message", async () => {
    fetchMock.mockResolvedValue(
      errorResponse({ error: "Background color must be a hex color like #ffffff" })
    );
    const { container } = render(<Home />);

    await uploadImage(container);

    expect(
      await screen.findByText("Background color must be a hex color like #ffffff")
    ).toBeInTheDocument();
  });

  it("falls back to a generic message when the error has no body", async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      json: async () => {
        throw new Error("not json");
      },
    });
    const { container } = render(<Home />);

    await uploadImage(container);

    expect(await screen.findByText("Failed to resize image")).toBeInTheDocument();
  });

  it("reports images it cannot read instead of hanging", async () => {
    mockedDimensions.mockRejectedValue(new Error("decode failed"));
    const { container } = render(<Home />);

    await uploadImage(container);

    expect(
      await screen.findByText(/Could not read this image/)
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.queryByAltText("Original")).not.toBeInTheDocument();
  });

  it("ignores a slow, outdated response that arrives after a newer one", async () => {
    let resolveFirst!: (value: ReturnType<typeof okResponse>) => void;
    fetchMock
      .mockImplementationOnce(
        () => new Promise((resolve) => (resolveFirst = resolve))
      )
      .mockResolvedValue(okResponse());
    const { container } = render(<Home />);

    await uploadImage(container);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const firstSignal: AbortSignal = fetchMock.mock.calls[0][1].signal;

    const [widthInput] = screen.getAllByRole("spinbutton");
    fireEvent.change(widthInput, { target: { value: "320" } });
    expect(firstSignal.aborted).toBe(true);

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    const resized = await screen.findByAltText("Resized");
    const newestUrl = resized.getAttribute("src");
    const urlsCreated = vi.mocked(URL.createObjectURL).mock.calls.length;

    // The first request finally answers: it must not replace the preview.
    resolveFirst(okResponse());
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(screen.getByAltText("Resized")).toHaveAttribute("src", newestUrl);
    expect(URL.createObjectURL).toHaveBeenCalledTimes(urlsCreated);
    expect(screen.getByAltText("Resized")).toHaveAttribute("width", "320");
  });

  it("does not report an error for a cancelled request", async () => {
    fetchMock
      .mockImplementationOnce(
        (_url: string, init: RequestInit) =>
          new Promise((_resolve, reject) =>
            init.signal!.addEventListener("abort", () =>
              reject(new DOMException("Aborted", "AbortError"))
            )
          )
      )
      .mockResolvedValue(okResponse());
    const { container } = render(<Home />);

    await uploadImage(container);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    const [widthInput] = screen.getAllByRole("spinbutton");
    fireEvent.change(widthInput, { target: { value: "320" } });

    expect(await screen.findByAltText("Resized")).toBeInTheDocument();
    expect(screen.queryByText("Error")).not.toBeInTheDocument();
    expect(console.error).not.toHaveBeenCalled();
  });

  it("cancels the pending resize when the page unmounts", async () => {
    fetchMock.mockImplementation(() => new Promise(() => {}));
    const { container, unmount } = render(<Home />);

    await uploadImage(container);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    unmount();
    expect(fetchMock.mock.calls[0][1].signal.aborted).toBe(true);
  });

  it("shows a failed state on the download button after an error", async () => {
    fetchMock.mockResolvedValue(errorResponse({ error: "Failed to process image" }));
    const { container } = render(<Home />);

    await uploadImage(container);

    expect(
      await screen.findByRole("button", { name: /Resize failed/ })
    ).toBeDisabled();
  });

  it("re-resizes when options change and releases the old preview URL", async () => {
    fetchMock.mockResolvedValue(okResponse());
    const { container } = render(<Home />);

    await uploadImage(container);
    const firstUrl = (await screen.findByAltText("Resized")).getAttribute("src");

    const [widthInput] = screen.getAllByRole("spinbutton");
    fireEvent.change(widthInput, { target: { value: "320" } });

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(sentField(1, "width")).toBe("320");
    expect(sentField(1, "height")).toBe("240");

    await waitFor(() =>
      expect(screen.getByAltText("Resized").getAttribute("src")).not.toBe(
        firstUrl
      )
    );
    expect(URL.revokeObjectURL).toHaveBeenCalledWith(firstUrl);
  });
});
