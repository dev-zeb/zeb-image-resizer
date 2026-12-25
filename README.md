# Zeb Image Resizer

A small web app for resizing images in the browser. Upload an image, choose the
size, background and output format, preview the result next to the original,
and download it.

## Features

- Drag-and-drop or click to upload JPEG, PNG, WebP or GIF images (up to 10MB)
- Custom width and height (1 to 5000 px), with an optional aspect-ratio lock
- Presets for Instagram posts and stories, Facebook covers, Twitter headers,
  HD (16:9) and square images
- Solid or transparent background for the area around the image
- Output as JPEG, PNG or WebP, with a quality setting for JPEG and WebP
- Live preview that updates shortly after you change an option

When the target size has a different shape from the image, the image is fitted
inside it without stretching, and the leftover area is filled with the
background colour. JPEG cannot store transparency, so a transparent background
becomes white in JPEG output.

## How it works

The page is a Next.js client component. Each change to the options sends the
image to `POST /api/resize`, which checks the request and resizes the image
with [sharp](https://sharp.pixelplumbing.com/).

| Path                      | Purpose                                         |
| ------------------------- | ----------------------------------------------- |
| `app/page.tsx`            | Page state, debounced resize requests           |
| `app/api/resize/route.ts` | API route                                       |
| `lib/resizeRequest.ts`    | Checks and parses the form data sent to the API |
| `lib/resizeImage.ts`      | Resizing and encoding with sharp                |
| `lib/imageUtils.ts`       | Upload checks and image helpers for the browser |
| `lib/constants.ts`        | Limits and formats shared by client and server  |
| `components/`             | Upload, controls, preview and download UI       |

### API

`POST /api/resize` takes `multipart/form-data`:

| Field                   | Value                                           |
| ----------------------- | ----------------------------------------------- |
| `image`                 | The image file (JPEG, PNG, WebP or GIF, ≤ 10MB) |
| `width`, `height`       | Whole numbers from 1 to 5000                    |
| `quality`               | Whole number from 1 to 100                      |
| `format`                | `jpeg`, `png` or `webp`                         |
| `backgroundColor`       | Hex colour such as `#ffffff` (default white)    |
| `transparentBackground` | `true` or `false`                               |

It returns the resized image. Invalid input gets a `400`, `413` or `415` status
with a JSON body like `{ "error": "..." }`.

## Development

Requires Node.js 20 or later.

```bash
npm install
npm run dev        # http://localhost:3000
```

| Command              | What it does                     |
| -------------------- | -------------------------------- |
| `npm run dev`        | Start the dev server (Turbopack) |
| `npm run build`      | Production build                 |
| `npm start`          | Serve the production build       |
| `npm run lint`       | ESLint                           |
| `npm test`           | Run the tests once               |
| `npm run test:watch` | Run the tests in watch mode      |

## Tests

Tests use [Vitest](https://vitest.dev/) and
[Testing Library](https://testing-library.com/). They sit next to the code
they cover (`*.test.ts` / `*.test.tsx`):

- `lib/*.test.ts`: request checks, the sharp resizing (real images, pixel
  checks) and browser helpers
- `app/api/resize/route.test.ts`: the API route end to end
- `components/*.test.tsx`: each UI component
- `app/page.test.tsx`: the upload-to-preview flow with a mocked API

Components run in jsdom; server tests use the Node environment through a
`// @vitest-environment node` comment.
