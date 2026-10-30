"use client";

import Link from "next/link";
import AdminSessionGuard from "@/components/AdminSessionGuard";

export default function NotFound() {
  return (
    <AdminSessionGuard>
      <div className="flex flex-col items-center justify-center w-full h-[80vh] text-center animate-in fade-in duration-300">
        
        {/* 404 Graphic/Text */}
        <h1 className="text-7xl font-black text-gray-800 dark:text-gray-100 mb-2 tracking-tighter">
          404
        </h1>
        
        <div className="w-16 h-1.5 bg-[#c83b4c] rounded-full mb-6"></div>
        
        <h2 className="text-xl sm:text-2xl font-bold text-gray-700 dark:text-gray-300 mb-2">
          Page Not Found
        </h2>
        
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-8 max-w-sm">
          The page you are looking for doesn't exist or has been moved.
        </p>
        
        {/* Return Button */}
        <Link 
          href="/dashboard" 
          className="px-6 py-3 bg-[#c83b4c] text-white text-sm font-bold rounded-xl shadow-sm hover:bg-red-700 transition-colors"
        >
          Return to Dashboard
        </Link>

      </div>
    </AdminSessionGuard>
  );
}