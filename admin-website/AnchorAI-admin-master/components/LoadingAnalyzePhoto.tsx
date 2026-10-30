"use client";

import React, { useEffect, useState } from "react";

const ScanIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-10 h-10">
    <path d="M4 7V4h3M20 7V4h-3M4 17v3h3M20 17v3h-3M9 12h6M12 9v6"></path>
  </svg>
);

export default function LoadingAnalyzePhoto({ onComplete }: { onComplete: () => void }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // Simulate loading progress
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setTimeout(onComplete, 300); // slight delay after reaching 100%
          return 100;
        }
        return prev + 2;
      });
    }, 40); // 40ms * 50 steps = 2 seconds

    return () => clearInterval(interval);
  }, [onComplete]);

  return (
    <div className="flex flex-col items-center justify-center py-10 w-full">
      <div className="relative w-full max-w-[500px] aspect-[4/3] bg-gray-100 dark:bg-gray-900 rounded-xl overflow-hidden shadow-inner border border-gray-200 dark:border-gray-700 flex flex-col items-center justify-center">
        
        <div 
          className="absolute left-0 w-full h-1 bg-[#bc3243] shadow-[0_5px_15px_rgba(188,50,67,0.6)] z-10"
          style={{ top: `${progress}%`, transition: 'top 0.1s linear' }}
        />

        <div className="text-[#bc3243] dark:text-red-400 animate-pulse opacity-50 mb-4">
          <ScanIcon />
        </div>
        
        <p className="text-sm font-bold text-gray-500 dark:text-gray-400 tracking-widest uppercase">Analyzing Image</p>
        
        <div className="w-48 h-1.5 bg-gray-200 dark:bg-gray-800 rounded-full mt-4 overflow-hidden">
          <div 
            className="h-full bg-[#bc3243] rounded-full" 
            style={{ width: `${progress}%`, transition: 'width 0.1s linear' }}
          />
        </div>
        <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-2">{progress}% Complete</p>
      </div>
    </div>
  );
}