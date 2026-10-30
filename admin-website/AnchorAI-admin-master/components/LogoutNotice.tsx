"use client";

import React from "react";

interface LogoutNoticeProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export default function LogoutNotice({ isOpen, onClose, onConfirm }: LogoutNoticeProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-gray-900 border border-transparent dark:border-gray-700 rounded-2xl p-6 md:p-8 w-full max-w-sm shadow-xl flex flex-col items-center text-center mx-4 animate-in zoom-in-95 duration-200">
        
        {/* Warning Icon Graphic */}
        <div className="w-12 h-12 bg-red-50 dark:bg-red-900/20 text-[#bc3243] dark:text-red-400 rounded-full flex items-center justify-center mb-4">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
            <polyline points="16 17 21 12 16 7"></polyline>
            <line x1="21" y1="12" x2="9" y2="12"></line>
          </svg>
        </div>
        
        <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-2">Sign Out</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
          Are you sure you want to log out of your admin account? You will need to sign in again to access the dashboard.
        </p>
        
        {/* Action Buttons */}
        <div className="flex w-full gap-3">
          <button 
            onClick={onClose}
            className="flex-1 px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-bold hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-sm"
          >
            Cancel
          </button>
          <button 
            onClick={onConfirm}
            className="flex-1 px-4 py-2.5 rounded-xl bg-[#bc3243] text-white font-bold hover:bg-[#a32838] transition-colors shadow-sm text-sm"
          >
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}