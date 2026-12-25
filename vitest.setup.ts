import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";

// jsdom has no real blob URLs (and Node's version rejects jsdom's Blob), so
// give each test fresh, predictable stand-ins.
beforeEach(() => {
  let counter = 0;
  URL.createObjectURL = vi.fn(() => `blob:mock/${++counter}`);
  URL.revokeObjectURL = vi.fn();
});

afterEach(() => {
  cleanup();
});
