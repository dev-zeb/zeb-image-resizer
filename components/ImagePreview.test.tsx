import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import ImagePreview from "./ImagePreview";
import { ImageState } from "../types";

const state = (overrides: Partial<ImageState> = {}): ImageState => ({
  originalFile: null,
  originalUrl: "",
  resizedUrl: null,
  resizedBlob: null,
  isLoading: false,
  error: null,
  ...overrides,
});

const options = { width: 400, height: 300 };

describe("ImagePreview", () => {
  it("prompts for an upload when there is no image", () => {
    render(<ImagePreview imageState={state()} options={options} />);
    expect(
      screen.getByText("Upload an image to get started")
    ).toBeInTheDocument();
  });

  it("shows progress while resizing", () => {
    render(
      <ImagePreview
        imageState={state({ originalUrl: "blob:original", isLoading: true })}
        options={options}
      />
    );
    expect(screen.getByText("Processing image...")).toBeInTheDocument();
    expect(screen.getByText("Resizing to 400 × 300px")).toBeInTheDocument();
  });

  it("renders the original with its dimensions before a resize exists", () => {
    render(
      <ImagePreview
        imageState={state({
          originalUrl: "blob:original",
          originalDimensions: { width: 1600, height: 1200 },
        })}
        options={options}
      />
    );

    const original = screen.getByAltText("Original");
    expect(original).toHaveAttribute("src", "blob:original");
    expect(original).toHaveAttribute("width", "1600");
    expect(original).toHaveAttribute("height", "1200");
    expect(screen.getByText("1600 × 1200px")).toBeInTheDocument();
    expect(screen.getByText("Resized preview")).toBeInTheDocument();
    expect(screen.queryByAltText("Resized")).not.toBeInTheDocument();
  });

  it("renders the resized image at the target size", () => {
    render(
      <ImagePreview
        imageState={state({
          originalUrl: "blob:original",
          resizedUrl: "blob:resized",
          originalDimensions: { width: 1600, height: 1200 },
        })}
        options={options}
      />
    );

    const resized = screen.getByAltText("Resized");
    expect(resized).toHaveAttribute("src", "blob:resized");
    expect(resized).toHaveAttribute("width", "400");
    expect(resized).toHaveAttribute("height", "300");
    expect(screen.getByText("400 × 300px")).toBeInTheDocument();
  });
});
