import React from "react";

export default function LoadingDeletePolicy() {
  return (
    <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-white/80 dark:bg-gray-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative flex items-center justify-center w-20 h-20 mb-4">
        {/* Static Background Ring */}
        <div className="absolute inset-0 border-4 border-gray-100 dark:border-gray-800 rounded-full"></div>
        {/* Spinning Red Ring */}
        <div className="absolute inset-0 border-4 border-[#c83b4c] rounded-full border-t-transparent animate-spin"></div>
        {/* Trash Icon */}
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-8 h-8 text-[#c83b4c] dark:text-red-400 absolute">
          <polyline points="3 6 5 6 21 6"></polyline>
          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
        </svg>
      </div>
      <h2 className="text-lg font-bold text-gray-800 dark:text-gray-100">Deleting Section...</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Please wait while we remove this from the policy.</p>
    </div>
  );
}