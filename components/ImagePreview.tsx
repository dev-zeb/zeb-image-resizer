"use client";
import React from "react";
import Image from "next/image";
import { ImageState } from "../types";

interface ImagePreviewProps {
  imageState: ImageState;
  options: { width: number; height: number };
}

const ImagePreview: React.FC<ImagePreviewProps> = ({ imageState, options }) => {
  if (!imageState.originalUrl) {
    return (
      <div className="w-full max-w-4xl mx-auto bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl p-8 text-center shadow-lg border border-white/20 dark:border-gray-700">
        <div className="text-6xl mb-4 opacity-60">🖼️</div>
        <p className="text-lg text-gray-600 dark:text-gray-300 font-medium">
          Upload an image to get started
        </p>
        <p className="text-gray-500 dark:text-gray-400 mt-2">
          Your resized preview will appear here
        </p>
      </div>
    );
  }

  if (imageState.isLoading) {
    return (
      <div className="w-full max-w-4xl mx-auto bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl p-8 text-center shadow-lg border border-white/20 dark:border-gray-700">
        <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-500 border-t-transparent mx-auto mb-4"></div>
        <p className="text-lg font-medium text-gray-700 dark:text-gray-300">Processing image...</p>
        <p className="text-gray-500 dark:text-gray-400 mt-2">
          Resizing to {options.width} × {options.height}px
        </p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Original Image Card */}
        <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-white/20 dark:border-gray-700">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Original Image
            </h3>
          </div>
          <div className="relative bg-gray-100 dark:bg-gray-900 rounded-xl p-4">
            <Image
              src={imageState.originalUrl}
              alt="Original"
              width={imageState.originalDimensions?.width ?? options.width}
              height={imageState.originalDimensions?.height ?? options.height}
              className="w-full h-auto max-h-96 object-contain rounded-lg shadow-inner"
            />
            {imageState.originalDimensions && (
              <div className="absolute bottom-4 left-4 bg-black/80 text-white px-3 py-2 rounded-lg text-sm font-medium backdrop-blur-sm">
                {imageState.originalDimensions.width} ×{" "}
                {imageState.originalDimensions.height}px
              </div>
            )}
          </div>
        </div>

        {/* Resized Image Card */}
        <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-white/20 dark:border-gray-700">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Resized Image
            </h3>
          </div>
          <div className="relative bg-gray-100 dark:bg-gray-900 rounded-xl p-4">
            {imageState.resizedUrl ? (
              <Image
                src={imageState.resizedUrl}
                alt="Resized"
                width={options.width}
                height={options.height}
                className="w-full h-auto max-h-96 object-contain rounded-lg shadow-inner"
              />
            ) : (
              <div className="w-full h-96 bg-gray-200 dark:bg-gray-700 rounded-lg flex flex-col items-center justify-center">
                <div className="text-4xl mb-4 opacity-50">✨</div>
                <p className="text-gray-500 dark:text-gray-400 font-medium">Resized preview</p>
                <p className="text-gray-400 text-sm mt-1">Will appear here</p>
              </div>
            )}
            <div className="absolute bottom-4 left-4 bg-black/80 text-white px-3 py-2 rounded-lg text-sm font-medium backdrop-blur-sm">
              {options.width} × {options.height}px
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ImagePreview;
