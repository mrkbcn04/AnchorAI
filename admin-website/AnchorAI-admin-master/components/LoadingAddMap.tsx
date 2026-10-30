"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";

const MapPlusIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-10 h-10">
    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
    <circle cx="12" cy="10" r="3"></circle>
    <line x1="12" y1="17" x2="12" y2="23"></line>
    <line x1="9" y1="20" x2="15" y2="20"></line>
  </svg>
);

export default function LoadingAddMap() {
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
          <MapPlusIcon />
        </div>
        <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-1">Adding Center</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Please wait while we add this evacuation center to the map...</p>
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