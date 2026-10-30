"use client";
import React from "react";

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

export default function ArchivedWarning({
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
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-gray-900 border border-transparent dark:border-gray-700 rounded-2xl p-8 w-[400px] shadow-2xl text-center animate-in zoom-in-95 duration-200">
        <Icons.AlertCircle />
        <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-2">
          Archive Account
        </h3>

        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 leading-relaxed">
          Are you sure you want to archive and deactivate{" "}
          <strong className="text-gray-800 dark:text-gray-200">
            {userEmail}
          </strong>
          ?
        </p>

        {/* Added a stronger warning box to match the severity of the new endpoint */}
        <div className="bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/30 rounded-xl p-3 mb-8 text-left">
          <p className="text-xs text-red-600 dark:text-red-400 leading-relaxed font-medium">
            <strong className="font-bold">Warning:</strong> This action will
            permanently deactivate the selected user’s account, and all account
            information will be securely archived. Please note that the archived
            email address cannot be used to register a new account.
          </p>
        </div>

        <div className="flex gap-3 w-full">
          <button
            onClick={onCancel}
            className="flex-1 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 font-bold text-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-2.5 rounded-xl bg-[#c83b4c] text-white font-bold text-sm hover:bg-red-700 transition-colors shadow-sm"
          >
            Confirm Archive
          </button>
        </div>
      </div>
    </div>
  );
}
