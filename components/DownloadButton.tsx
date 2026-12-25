"use client";
import React from "react";

interface DownloadButtonProps {
  resizedBlob: Blob | null;
  format: string;
  width: number;
  height: number;
  isLoading: boolean;
  originalFileName?: string | null;
  hasError?: boolean;
}

const DownloadButton: React.FC<DownloadButtonProps> = ({
  resizedBlob,
  format,
  width,
  height,
  isLoading,
  originalFileName,
  hasError = false,
}) => {
  const handleDownload = () => {
    if (!resizedBlob) return;

    let fileName = "resized-image";
    if (originalFileName) {
      const nameWithoutExt = originalFileName.replace(/\.[^/.]+$/, "");
      fileName = `${nameWithoutExt}-${width}x${height}.${format}`;
    } else {
      fileName = `resized-image-${width}x${height}.${format}`;
    }

    const url = URL.createObjectURL(resizedBlob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return (
      <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-white/20 dark:border-gray-700 text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent mx-auto mb-4"></div>
        <p className="text-gray-700 dark:text-gray-300 font-medium">
          Processing your image...
        </p>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Resizing to {width} × {height}px
        </p>
      </div>
    );
  }

  if (!resizedBlob) {
    return (
      <button
        disabled
        className="px-8 py-4 bg-gray-400 text-white rounded-2xl font-semibold cursor-not-allowed shadow-lg opacity-70 flex items-center gap-3"
      >
        <span className="text-xl">{hasError ? "⚠️" : "📥"}</span>
        <span>
          {hasError
            ? "Resize failed. Change an option to try again"
            : "Preparing your download..."}
        </span>
      </button>
    );
  }

  return (
    <div className="bg-gradient-to-r from-green-500 to-emerald-600 rounded-2xl p-1 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
      <button
        onClick={handleDownload}
        className="px-8 py-4 bg-white/10 backdrop-blur-sm text-white rounded-xl font-semibold hover:bg-white/20 transition-all duration-300 flex items-center gap-3 w-full justify-center"
      >
        <span className="text-xl">💾</span>
        <div className="text-left">
          <div className="font-bold">Download Image</div>
          <div className="text-sm opacity-90 font-normal">
            {width} × {height}px • {format.toUpperCase()}
          </div>
        </div>
      </button>
    </div>
  );
};

export default DownloadButton;
