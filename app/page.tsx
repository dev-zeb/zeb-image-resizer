"use client";
import React, { useState, useCallback, useEffect, useRef } from "react";
import ImageUpload from "../components/ImageUpload";
import ImagePreview from "../components/ImagePreview";
import ResizeControls from "../components/ResizeControls";
import DownloadButton from "../components/DownloadButton";
import { ImageState, ResizeOptions } from "../types";
import { getImageDimensions } from "../lib/imageUtils";

export default function Home() {
  const [resizeOptions, setResizeOptions] = useState<ResizeOptions>({
    width: 800,
    height: 600,
    maintainAspectRatio: true,
    quality: 85,
    format: "png",
    backgroundColor: "#ffffff",
    transparentBackground: false,
  });

  const [imageState, setImageState] = useState<ImageState>({
    originalFile: null,
    originalUrl: "",
    resizedUrl: null,
    resizedBlob: null,
    isLoading: false,
    error: null,
  });

  // The in-flight resize request, so a newer one can cancel it.
  const resizeRequestRef = useRef<AbortController | null>(null);

  // Release blob URLs once they are replaced or the page unmounts.
  useEffect(() => {
    const url = imageState.originalUrl;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [imageState.originalUrl]);

  useEffect(() => {
    const url = imageState.resizedUrl;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [imageState.resizedUrl]);

  const handleImageSelect = useCallback(async (file: File) => {
    let originalDimensions: { width: number; height: number };
    try {
      originalDimensions = await getImageDimensions(file);
    } catch {
      setImageState((prev) => ({
        ...prev,
        error: "Could not read this image. The file may be corrupted.",
      }));
      return;
    }

    resizeRequestRef.current?.abort();
    const originalUrl = URL.createObjectURL(file);

    setImageState({
      originalFile: file,
      originalUrl,
      resizedUrl: null,
      resizedBlob: null,
      isLoading: false,
      error: null,
      originalDimensions,
      originalFileName: file.name,
    });

    setResizeOptions((prev) => ({
      ...prev,
      width: originalDimensions.width,
      height: originalDimensions.height,
    }));
  }, []);

  const handleResize = useCallback(async () => {
    if (!imageState.originalFile) return;

    resizeRequestRef.current?.abort();
    const controller = new AbortController();
    resizeRequestRef.current = controller;

    setImageState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      const formData = new FormData();
      formData.append("image", imageState.originalFile);
      formData.append("width", resizeOptions.width.toString());
      formData.append("height", resizeOptions.height.toString());
      formData.append("quality", resizeOptions.quality.toString());
      formData.append("format", resizeOptions.format);
      formData.append("backgroundColor", resizeOptions.backgroundColor);
      formData.append(
        "transparentBackground",
        resizeOptions.transparentBackground.toString()
      );

      const response = await fetch("/api/resize", {
        method: "POST",
        body: formData,
        signal: controller.signal,
      });

      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.error ?? "Failed to resize image");
      }

      const blob = await response.blob();
      // A newer request took over while this one was finishing.
      if (controller.signal.aborted) return;
      const resizedUrl = URL.createObjectURL(blob);

      setImageState((prev) => ({
        ...prev,
        resizedUrl,
        resizedBlob: blob,
        isLoading: false,
      }));
    } catch (error) {
      if (controller.signal.aborted) return;
      console.error("Resize failed:", error);
      setImageState((prev) => ({
        ...prev,
        error:
          error instanceof Error ? error.message : "Failed to resize image",
        isLoading: false,
      }));
    }
  }, [imageState.originalFile, resizeOptions]);

  React.useEffect(() => {
    if (!imageState.originalFile) return;

    const timeoutId = setTimeout(() => {
      handleResize();
    }, 500);

    return () => {
      clearTimeout(timeoutId);
      // Options changed or the page unmounted: drop the outdated request.
      resizeRequestRef.current?.abort();
    };
  }, [resizeOptions, imageState.originalFile, handleResize]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 py-8">
      <div className="container mx-auto px-4 space-y-8">
        {/* Header */}
        <div className="text-center space-y-4">
          <div className="inline-flex items-center gap-3 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl px-6 py-4 shadow-lg border border-white/20">
            <div className="text-3xl">🎨</div>
            <div className="text-left">
              <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Zeb Image Resizer
              </h1>
              <p className="text-lg text-gray-600 dark:text-gray-300 font-medium">
                Resize. Customize. Perfect.
              </p>
            </div>
          </div>
          <p className="text-gray-600 dark:text-gray-400 max-w-2xl mx-auto leading-relaxed">
            Upload your images and resize them with custom dimensions,
            background colors, and format options. Perfect for social media,
            websites, and digital content.
          </p>
        </div>

        {/* Image Upload */}
        <ImageUpload
          onImageSelect={handleImageSelect}
          currentImage={imageState.originalFile}
        />

        {imageState.originalFile && (
          <div className="space-y-8">
            {/* Main Content Grid */}
            <div className="grid lg:grid-cols-3 gap-8 items-start">
              {/* Resize Controls - Left Sidebar */}
              <div className="lg:col-span-1">
                <ResizeControls
                  options={resizeOptions}
                  onOptionsChange={setResizeOptions}
                  originalDimensions={imageState.originalDimensions}
                />
              </div>

              {/* Image Preview and Download - Right Content */}
              <div className="lg:col-span-2 space-y-6">
                {/* Image Preview */}
                <ImagePreview imageState={imageState} options={resizeOptions} />

                {/* Download Button - Centered below preview */}
                <div className="flex justify-center">
                  <DownloadButton
                    resizedBlob={imageState.resizedBlob}
                    format={resizeOptions.format}
                    width={resizeOptions.width}
                    height={resizeOptions.height}
                    isLoading={imageState.isLoading}
                    originalFileName={imageState.originalFileName}
                    hasError={Boolean(imageState.error)}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {imageState.error && (
          <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 bg-red-100 border border-red-400 text-red-700 px-6 py-4 rounded-xl shadow-lg backdrop-blur-sm max-w-md mx-auto">
            <div className="flex items-center gap-3">
              <div className="text-xl">⚠️</div>
              <div>
                <p className="font-semibold">Error</p>
                <p>{imageState.error}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
