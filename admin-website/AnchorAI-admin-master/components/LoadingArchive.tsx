"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";

const ArchiveIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-10 h-10">
    <polyline points="21 8 21 21 3 21 3 8"></polyline>
    <rect x="1" y="3" width="22" height="5"></rect>
    <line x1="10" y1="12" x2="14" y2="12"></line>
  </svg>
);

export default function LoadingArchive() {
  const [progress, setProgress] = useState(0);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    // Simulate loading progress over 2 seconds
    const interval = setInterval(() => {
      setProgress((prev) => (prev >= 100 ? 100 : prev + 2));
    }, 40);
    return () => clearInterval(interval);
  }, []);

  if (!mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-gray-900 border border-transparent dark:border-gray-700 rounded-2xl p-8 max-w-sm w-full mx-4 shadow-xl flex flex-col items-center text-center animate-in zoom-in-95 duration-200">
        
        <div className="text-gray-600 dark:text-gray-400 animate-pulse opacity-80 mb-4">
          <ArchiveIcon />
        </div>
        
        <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-1">Archiving User</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Please wait while we move the account to archives...</p>
        
        <div className="w-full h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden shadow-inner">
          <div className="h-full bg-gray-600 dark:bg-gray-500 rounded-full relative" style={{ width: `${progress}%`, transition: 'width 0.1s linear' }}>
             <div className="absolute top-0 left-0 w-full h-full bg-white/20 animate-pulse"></div>
          </div>
        </div>
        <p className="text-[10px] font-semibold text-gray-400 mt-2">{Math.floor(progress)}% Complete</p>

      </div>
    </div>,
    document.body
  );
}