"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";

const FAQIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-10 h-10">
    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm2.07-7.75l-.9.92C13.45 12.9 13 13.5 13 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H8c0-2.21 1.79-4 4-4s4 1.79 4 4c0 .88-.36 1.68-.93 2.25z"/>
  </svg>
);

export default function LoadingFAQ() {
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
        <div className="text-[#c83b4c] dark:text-red-400 animate-pulse opacity-80 mb-4">
          <FAQIcon />
        </div>
        <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-1">Publishing FAQ</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Please wait while we process and save this FAQ entry...</p>
        <div className="w-full h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden shadow-inner">
          <div className="h-full bg-[#c83b4c] rounded-full relative" style={{ width: `${progress}%`, transition: 'width 0.1s linear' }}>
             <div className="absolute top-0 left-0 w-full h-full bg-white/20 animate-pulse"></div>
          </div>
        </div>
        <p className="text-[10px] font-semibold text-gray-400 mt-2">{Math.floor(progress)}% Complete</p>
      </div>
    </div>,
    document.body
  );
}