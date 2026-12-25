import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ResizeControls from "./ResizeControls";
import { ResizeOptions } from "../types";

const baseOptions: ResizeOptions = {
  width: 800,
  height: 400,
  maintainAspectRatio: true,
  quality: 85,
  format: "jpeg",
  backgroundColor: "#ffffff",
  transparentBackground: false,
};

const setup = (overrides: Partial<ResizeOptions> = {}) => {
  const onOptionsChange = vi.fn();
  const options = { ...baseOptions, ...overrides };
  render(
    <ResizeControls
      options={options}
      onOptionsChange={onOptionsChange}
      originalDimensions={{ width: 800, height: 400 }}
    />
  );
  const [widthInput, heightInput] = screen.getAllByRole("spinbutton");
  return { onOptionsChange, widthInput, heightInput };
};

const lastCall = (fn: ReturnType<typeof vi.fn>) =>
  fn.mock.calls[fn.mock.calls.length - 1][0] as ResizeOptions;

describe("ResizeControls", () => {
  it("keeps the aspect ratio when the width changes", () => {
    const { onOptionsChange, widthInput } = setup();
    fireEvent.change(widthInput, { target: { value: "400" } });
    expect(lastCall(onOptionsChange)).toMatchObject({ width: 400, height: 200 });
  });

  it("keeps the aspect ratio when the height changes", () => {
    const { onOptionsChange, heightInput } = setup();
    fireEvent.change(heightInput, { target: { value: "100" } });
    expect(lastCall(onOptionsChange)).toMatchObject({ width: 200, height: 100 });
  });

  it("changes only one side when the aspect ratio is unlocked", () => {
    const { onOptionsChange, widthInput } = setup({
      maintainAspectRatio: false,
    });
    fireEvent.change(widthInput, { target: { value: "300" } });
    expect(lastCall(onOptionsChange)).toMatchObject({ width: 300, height: 400 });
  });

  it("never sets a dimension below 1", () => {
    const { onOptionsChange, widthInput } = setup({
      maintainAspectRatio: false,
    });
    fireEvent.change(widthInput, { target: { value: "-20" } });
    expect(lastCall(onOptionsChange).width).toBe(1);
  });

  it("applies a preset and unlocks the aspect ratio", async () => {
    const { onOptionsChange } = setup();
    await userEvent.click(
      screen.getByRole("button", { name: "Instagram Story" })
    );
    expect(lastCall(onOptionsChange)).toMatchObject({
      width: 1080,
      height: 1920,
      maintainAspectRatio: false,
      activePreset: "instagram-story",
    });
  });

  it("switches to a transparent background", async () => {
    const { onOptionsChange } = setup();
    await userEvent.click(
      screen.getByRole("checkbox", { name: "Transparent Background" })
    );
    expect(lastCall(onOptionsChange)).toMatchObject({
      transparentBackground: true,
      backgroundColor: "transparent",
    });
  });

  it("restores white when transparency is turned off", async () => {
    const { onOptionsChange } = setup({
      format: "png",
      transparentBackground: true,
      backgroundColor: "transparent",
    });
    await userEvent.click(
      screen.getByRole("checkbox", { name: "Transparent Background" })
    );
    expect(lastCall(onOptionsChange)).toMatchObject({
      transparentBackground: false,
      backgroundColor: "#ffffff",
    });
  });

  it("warns that JPEG cannot keep a transparent background", () => {
    setup({ transparentBackground: true, backgroundColor: "transparent" });
    expect(
      screen.getByText(/JPEG does not support transparency/)
    ).toBeInTheDocument();
  });

  it("does not show the JPEG warning for PNG", () => {
    setup({
      format: "png",
      transparentBackground: true,
      backgroundColor: "transparent",
    });
    expect(
      screen.queryByText(/JPEG does not support transparency/)
    ).not.toBeInTheDocument();
  });

  it("disables quality for PNG and explains why", () => {
    setup({ format: "png" });
    expect(screen.getByLabelText(/Quality/)).toBeDisabled();
    expect(screen.getByText(/PNG is lossless/)).toBeInTheDocument();
  });

  it.each(["jpeg", "webp"] as const)("enables quality for %s", (format) => {
    setup({ format });
    expect(screen.getByLabelText(/Quality/)).toBeEnabled();
    expect(screen.queryByText(/PNG is lossless/)).not.toBeInTheDocument();
  });

  it("changes the output format", async () => {
    const { onOptionsChange } = setup();
    await userEvent.selectOptions(screen.getByRole("combobox"), "webp");
    expect(lastCall(onOptionsChange).format).toBe("webp");
  });
});
