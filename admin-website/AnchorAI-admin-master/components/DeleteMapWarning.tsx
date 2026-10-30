"use client";

import React from "react";
import { createPortal } from "react-dom";

const Icons = {
  AlertCircle: () => (
    <svg
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
      className="w-12 h-12 text-[#c83b4c] mx-auto mb-4"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  ),
};

export default function DeleteMapWarning({
  isOpen,
  centerName,
  onConfirm,
  onClose,
}: {
  isOpen: boolean;
  centerName?: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/40 backdrop-blur-sm animate-in fade-in duration-200 p-4">
      <div className="bg-white dark:bg-gray-900 border border-transparent dark:border-gray-700 rounded-2xl p-6 sm:p-8 w-[400px] max-w-full shadow-2xl text-center animate-in zoom-in-95 duration-200">
        <Icons.AlertCircle />
        <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-2">
          Archive Evacuation Center
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-8 leading-relaxed">
          Are you sure you want to archive{" "}
          <strong className="text-gray-800 dark:text-gray-200 break-all">
            "{centerName}"
          </strong>{" "}
          from the map? This action cannot be undone.
        </p>
        <div className="flex gap-3 w-full">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 font-bold text-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-2.5 rounded-xl bg-[#c83b4c] text-white font-bold text-sm hover:bg-red-700 transition-colors shadow-sm"
          >
            Archive
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
