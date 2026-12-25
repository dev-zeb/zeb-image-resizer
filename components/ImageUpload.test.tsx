import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ImageUpload from "./ImageUpload";

const image = (name = "cat.png", type = "image/png") =>
  new File([new Uint8Array(10)], name, { type });

const fileInput = (container: HTMLElement) =>
  container.querySelector<HTMLInputElement>('input[type="file"]')!;

afterEach(() => {
  vi.restoreAllMocks();
});

describe("ImageUpload", () => {
  it("passes a valid image straight through when none is loaded", async () => {
    const onImageSelect = vi.fn();
    const { container } = render(
      <ImageUpload onImageSelect={onImageSelect} currentImage={null} />
    );

    const file = image();
    await userEvent.upload(fileInput(container), file);

    expect(onImageSelect).toHaveBeenCalledWith(file);
  });

  it("rejects unsupported files with an alert", async () => {
    const alert = vi.spyOn(window, "alert").mockImplementation(() => {});
    const onImageSelect = vi.fn();
    const { container } = render(
      <ImageUpload onImageSelect={onImageSelect} currentImage={null} />
    );

    await userEvent.upload(
      fileInput(container),
      image("logo.svg", "image/svg+xml")
    );

    expect(alert).toHaveBeenCalledWith(
      expect.stringMatching(/valid image file/)
    );
    expect(onImageSelect).not.toHaveBeenCalled();
  });

  it("asks before replacing the current image", async () => {
    const onImageSelect = vi.fn();
    const { container } = render(
      <ImageUpload onImageSelect={onImageSelect} currentImage={image("old.png")} />
    );

    const replacement = image("new.png");
    await userEvent.upload(fileInput(container), replacement);

    expect(screen.getByText("Replace Image?")).toBeInTheDocument();
    expect(onImageSelect).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Replace" }));
    expect(onImageSelect).toHaveBeenCalledWith(replacement);
    expect(screen.queryByText("Replace Image?")).not.toBeInTheDocument();
  });

  it("keeps the current image when replacing is cancelled", async () => {
    const onImageSelect = vi.fn();
    const { container } = render(
      <ImageUpload onImageSelect={onImageSelect} currentImage={image("old.png")} />
    );

    await userEvent.upload(fileInput(container), image("new.png"));
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(onImageSelect).not.toHaveBeenCalled();
    expect(screen.queryByText("Replace Image?")).not.toBeInTheDocument();
  });

  it("shows the name of the current image", () => {
    render(
      <ImageUpload onImageSelect={vi.fn()} currentImage={image("holiday.jpg")} />
    );
    expect(screen.getByText(/holiday\.jpg/)).toBeInTheDocument();
  });
});
