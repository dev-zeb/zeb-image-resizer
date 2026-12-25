import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import DownloadButton from "./DownloadButton";

const blob = new Blob(["data"], { type: "image/webp" });

const captureDownload = () => {
  const downloads: string[] = [];
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(
    function (this: HTMLAnchorElement) {
      downloads.push(this.download);
    }
  );
  return downloads;
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("DownloadButton", () => {
  it("shows a progress message while processing", () => {
    render(
      <DownloadButton
        resizedBlob={null}
        format="png"
        width={300}
        height={200}
        isLoading
      />
    );
    expect(screen.getByText("Processing your image...")).toBeInTheDocument();
    expect(screen.getByText(/300 × 200px/)).toBeInTheDocument();
  });

  it("is disabled until there is a resized image", () => {
    render(
      <DownloadButton
        resizedBlob={null}
        format="png"
        width={300}
        height={200}
        isLoading={false}
      />
    );
    expect(screen.getByRole("button")).toBeDisabled();
    expect(screen.getByRole("button")).toHaveTextContent(
      "Preparing your download..."
    );
  });

  it("says the resize failed when there is an error", () => {
    render(
      <DownloadButton
        resizedBlob={null}
        format="png"
        width={300}
        height={200}
        isLoading={false}
        hasError
      />
    );
    expect(screen.getByRole("button")).toBeDisabled();
    expect(screen.getByRole("button")).toHaveTextContent(
      "Resize failed. Change an option to try again"
    );
  });

  it("names the download after the original file, size and format", async () => {
    const downloads = captureDownload();
    render(
      <DownloadButton
        resizedBlob={blob}
        format="webp"
        width={1080}
        height={1920}
        isLoading={false}
        originalFileName="my.holiday.photo.jpg"
      />
    );

    await userEvent.click(screen.getByRole("button", { name: /Download Image/ }));

    expect(downloads).toEqual(["my.holiday.photo-1080x1920.webp"]);
    expect(URL.revokeObjectURL).toHaveBeenCalled();
  });

  it("falls back to a generic name without an original file name", async () => {
    const downloads = captureDownload();
    render(
      <DownloadButton
        resizedBlob={blob}
        format="png"
        width={10}
        height={20}
        isLoading={false}
      />
    );

    await userEvent.click(screen.getByRole("button"));
    expect(downloads).toEqual(["resized-image-10x20.png"]);
  });
});
