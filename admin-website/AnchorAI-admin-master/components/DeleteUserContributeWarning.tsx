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
      className="w-12 h-12 text-[#bc3243] mx-auto mb-4"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  ),
};

export default function DeleteUserContributeWarning({
  isOpen,
  userEmail,
  onConfirm,
  onCancel,
}: {
  isOpen: boolean;
  userEmail?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/40 backdrop-blur-sm animate-in fade-in duration-200 p-4">
      <div className="bg-white dark:bg-gray-900 border border-transparent dark:border-gray-700 rounded-2xl p-6 sm:p-8 w-[400px] max-w-full shadow-2xl text-center animate-in zoom-in-95 duration-200">
        <Icons.AlertCircle />
        <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-2">
          Delete Contribution
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-8 leading-relaxed">
          Are you sure you want to permanently delete the contribution entry for{" "}
          <strong className="text-gray-800 dark:text-gray-200 break-all">
            {userEmail}
          </strong>
          ? All associated photos will be removed.
        </p>
        <div className="flex gap-3 w-full">
          <button
            onClick={onCancel}
            className="flex-1 py-3 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 font-bold hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-3 rounded-xl bg-[#bc3243] text-white font-bold hover:bg-[#a32838] transition-colors shadow-sm"
          >
            Delete
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
