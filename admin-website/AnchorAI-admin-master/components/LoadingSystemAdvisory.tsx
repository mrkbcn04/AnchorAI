"use client";

export default function LoadingSystemAdvisory({ isOpen }: { isOpen: boolean }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-white/60 dark:bg-gray-950/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-gray-200 dark:border-gray-700 border-t-[#c83b4c] dark:border-t-red-500 rounded-full animate-spin"></div>
        <p className="text-sm font-bold text-gray-700 dark:text-gray-200 tracking-wide animate-pulse">Broadcasting System Advisory...</p>
      </div>
    </div>
  );
}