"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";

const SaveIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-10 h-10">
    <path d="M17 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2V7l-4-4zm-5 16c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3zm3-10H5V5h10v4z"/>
  </svg>
);

export default function LoadingChangeMap() {
  const [progress, setProgress] = useState(0);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const interval = setInterval(() => {
      setProgress((prev) => (prev >= 100 ? 100 : prev + 2));
    }, 40);
    return () => clearInterval(interval);
  }, []);

  if (!mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-gray-900 border border-transparent dark:border-gray-700 rounded-2xl p-8 max-w-sm w-full mx-4 shadow-xl flex flex-col items-center text-center animate-in zoom-in-95 duration-200">
        <div className="text-[#bc3243] dark:text-red-400 animate-pulse opacity-80 mb-4">
          <SaveIcon />
        </div>
        <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-1">Saving Changes</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Please wait while we update the evacuation center details...</p>
        <div className="w-full h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden shadow-inner">
          <div className="h-full bg-[#bc3243] rounded-full relative" style={{ width: `${progress}%`, transition: 'width 0.1s linear' }}>
             <div className="absolute top-0 left-0 w-full h-full bg-white/20 animate-pulse"></div>
          </div>
        </div>
        <p className="text-[10px] font-semibold text-gray-400 mt-2">{Math.floor(progress)}% Complete</p>
      </div>
    </div>,
    document.body
  );
}