"use client";

import React, { useEffect, useState } from "react";

const ScanIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-10 h-10">
    <path d="M4 7V4h3M20 7V4h-3M4 17v3h3M20 17v3h-3M9 12h6M12 9v6"></path>
  </svg>
);

export default function LoadingAnalyzeAll({ onComplete }: { onComplete: () => void }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // Simulate a slightly longer loading progress for multiple photos
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setTimeout(onComplete, 400); // slight delay after reaching 100%
          return 100;
        }
        return prev + 1.5;
      });
    }, 40);

    return () => clearInterval(interval);
  }, [onComplete]);

  return (
    <div className="flex flex-col items-center justify-center py-20 w-full h-full">
      <div className="text-[#bc3243] dark:text-red-400 animate-pulse opacity-80 mb-6">
        <ScanIcon />
      </div>
      
      <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 mb-2">Analyzing All Photos</h3>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-8 tracking-wide">Please wait while we process the batch...</p>
      
      <div className="w-full max-w-md h-2.5 bg-gray-200 dark:bg-gray-800 rounded-full overflow-hidden shadow-inner">
        <div 
          className="h-full bg-[#bc3243] rounded-full relative" 
          style={{ width: `${progress}%`, transition: 'width 0.1s linear' }}
        >
           <div className="absolute top-0 left-0 w-full h-full bg-white/20 animate-pulse"></div>
        </div>
      </div>
      <p className="text-xs font-semibold text-gray-400 mt-3">{Math.floor(progress)}% Complete</p>
    </div>
  );
}