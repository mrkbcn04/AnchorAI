"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

export interface ToastData {
  id: number;
  title: string;
  message: string;
}

interface NotificationBannerProps {
  toasts: ToastData[];
  removeToast: (id: number) => void;
}

export default function NotificationBanner({ toasts, removeToast }: NotificationBannerProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Guard: don't render on server, don't render when empty
  if (!mounted || toasts.length === 0) return null;

  return createPortal(
    // ─── Outer wrapper: use INLINE styles for critical layout so Tailwind
    //     purging / tailwindcss-animate conflicts can never hide this element ───
    <div
      style={{
        position: "fixed",
        top: "76px",
        right: "24px",
        zIndex: 99999,          // higher than any header/modal z-index
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        width: "296px",
        pointerEvents: "none",
      }}
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onRemove={removeToast} />
      ))}
    </div>,
    document.body
  );
}

// ── Isolated toast item with its own enter animation via CSS transition ────────
function ToastItem({ toast, onRemove }: { toast: ToastData; onRemove: (id: number) => void }) {
  const [visible, setVisible] = useState(false);

  // Trigger CSS enter transition on mount
  useEffect(() => {
    // rAF ensures the element is painted before we flip visibility
    const raf = requestAnimationFrame(() => {
      requestAnimationFrame(() => setVisible(true));
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div
      style={{
        pointerEvents: "auto",
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0)" : "translateY(-10px)",
        transition: "opacity 0.25s ease, transform 0.25s ease",
        position: "relative",
        display: "flex",
        alignItems: "flex-start",
        gap: "10px",
        padding: "14px",
        borderRadius: "14px",
        border: "1px solid",
      }}
      className="bg-white dark:bg-gray-800 border-gray-100 dark:border-gray-700 shadow-[0_10px_40px_-10px_rgba(0,0,0,0.18)] dark:shadow-[0_10px_40px_-10px_rgba(0,0,0,0.55)]"
    >
      {/* ── Unread dot ── */}
      <div
        style={{ marginTop: "4px", width: "8px", height: "8px", flexShrink: 0 }}
        className="rounded-full bg-red-500 shadow-[0_0_6px_rgba(239,68,68,0.8)] animate-pulse"
      />

      <div style={{ flex: 1, paddingRight: "20px", minWidth: 0 }}>
        <h4 className="text-sm font-bold text-gray-800 dark:text-gray-100 leading-tight truncate">
          {toast.title}
        </h4>
        <p
          className="text-xs text-gray-500 dark:text-gray-400 mt-1 leading-relaxed"
          style={{
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {toast.message}
        </p>
      </div>

      {/* ── Close button ── */}
      <button
        onClick={() => onRemove(toast.id)}
        style={{ position: "absolute", top: "8px", right: "8px" }}
        className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
        aria-label="Dismiss notification"
      >
        <svg viewBox="0 0 20 20" fill="currentColor" style={{ width: "16px", height: "16px" }}>
          <path
            fillRule="evenodd"
            d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
            clipRule="evenodd"
          />
        </svg>
      </button>
    </div>
  );
}