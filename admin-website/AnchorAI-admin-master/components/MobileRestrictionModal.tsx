"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";

// ── Monitor/Desktop Icon ────────────────────────────────────────────────────
const MonitorIcon = () => (
  <svg
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={1.5}
    className="w-14 h-14 text-[#bc3243] mx-auto mb-4"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M9 17.25v1.007a3 3 0 01-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0115 18.257V17.25m6-12V15a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 15V5.25m18 0A2.25 2.25 0 0018.75 3H5.25A2.25 2.25 0 003 5.25m18 0V12a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 12V5.25"
    />
  </svg>
);

export default function MobileRestrictionModal() {
  const [isMobileOrTablet, setIsMobileOrTablet] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);

    const handleResize = () => {
      // 1024px breaks at standard desktop layout dimensions (catches mobile and tablets)
      setIsMobileOrTablet(window.innerWidth < 1024);
    };

    // Run initial execution on mount
    handleResize();

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Prevent server-side rendering mismatch issues & only render if screen is too small
  if (!mounted || !isMobileOrTablet) return null;

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-md p-4 animate-in fade-in duration-300">
      <div className="bg-white dark:bg-gray-900 border border-transparent dark:border-gray-800 rounded-3xl p-6 sm:p-8 w-full max-w-[420px] shadow-2xl text-center animate-in zoom-in-95 duration-300">
        <MonitorIcon />

        <h3 className="text-2xl font-black text-gray-800 dark:text-gray-100 mb-3 tracking-tight">
          Desktop View Required
        </h3>

        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 leading-relaxed">
          The AnchorAI Admin Dashboard is optimized exclusively for larger
          displays. To ensure complete administrative capability, layout
          accuracy, and security, please switch to a{" "}
          <span className="font-bold text-gray-800 dark:text-gray-200">
            desktop PC, workstation, or laptop
          </span>
          .
        </p>

        <div className="bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/20 rounded-xl p-4 text-center">
          <p className="text-xs text-[#bc3243] dark:text-red-400 font-medium leading-normal">
            Mobile and tablet interactions are restricted on this environment to
            safeguard system operations.
          </p>
        </div>
      </div>
    </div>,
    document.body,
  );
}
