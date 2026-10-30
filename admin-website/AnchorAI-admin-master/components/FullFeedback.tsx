"use client";

import React, { useState } from "react";
import { createPortal } from "react-dom";

export default function FullFeedback({ isOpen, onClose, feedback }: any) {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  if (!isOpen || !feedback) return null;

  // ── FACEBOOK-STYLE LIGHTBOX PORTAL ──
  const Lightbox = () => {
    if (!selectedImage) return null;
    return createPortal(
      <div
        className="fixed inset-0 z-[9999] bg-black/95 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-200"
        onClick={() => setSelectedImage(null)}
      >
        <button
          className="absolute top-6 right-6 text-white bg-white/10 hover:bg-white/20 rounded-full p-2 transition-colors"
          onClick={() => setSelectedImage(null)}
        >
          <svg
            className="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
        <img
          src={selectedImage}
          alt="Enlarged Feedback Attachment"
          className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl animate-in zoom-in-95 duration-200"
          onClick={(e) => e.stopPropagation()} // Prevent closing when clicking the image itself
        />
      </div>,
      document.body,
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-[#1a1d24] text-gray-200 w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="p-6 pb-4">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-xl font-bold text-white">Feedback Details</h2>
              <p className="text-xs text-gray-400 mt-1">
                Submitted on {feedback.date}
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-white transition-colors bg-[#252830] p-1.5 rounded-full"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="px-6 py-2 flex flex-col gap-5 overflow-y-auto max-h-[60vh] custom-scrollbar">
          {/* User Info & Status */}
          <div className="flex justify-between items-start border-b border-gray-700/50 pb-5">
            <div>
              <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                User Info
              </p>
              <p className="font-bold text-white text-sm">{feedback.name}</p>
              <p className="text-xs text-gray-400">{feedback.email}</p>
              <p className="text-xs text-gray-400">{feedback.barangay}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                Category & Status
              </p>
              <span className="inline-block bg-[#252830] text-gray-300 border border-gray-700/50 text-[10px] font-semibold px-2 py-1 rounded mb-2">
                {feedback.type || "General"}
              </span>
              <br />
              <span
                className={`inline-block text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${feedback.status === "Pending" ? "text-yellow-500 bg-yellow-500/10 border border-yellow-500/20" : "text-green-500 bg-green-500/10 border border-green-500/20"}`}
              >
                {feedback.status}
              </span>
            </div>
          </div>

          {/* Subject */}
          <div>
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
              Subject
            </p>
            <p className="text-sm text-white font-semibold">
              {feedback.subject}
            </p>
          </div>

          {/* Details */}
          <div>
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
              Details
            </p>
            <div className="bg-[#14161b] border border-gray-700/50 p-4 rounded-xl text-sm text-gray-300 whitespace-pre-wrap leading-relaxed">
              {feedback.message}
            </div>
          </div>

          {/* 📷 Attached Photos Section */}
          {feedback.attachments && feedback.attachments.length > 0 && (
            <div>
              <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">
                Attached Photos ({feedback.attachments.length})
              </p>
              <div className="flex flex-wrap gap-3">
                {feedback.attachments.map((url: string, idx: number) => (
                  <div
                    key={idx}
                    className="w-20 h-20 rounded-xl overflow-hidden border border-gray-700/50 cursor-pointer hover:border-gray-500 transition-all relative group shadow-sm bg-[#14161b]"
                    onClick={() => setSelectedImage(url)}
                  >
                    <img
                      src={url}
                      alt={`Attachment ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />

                    {/* Hover Zoom Icon Overlay */}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                      <svg
                        className="w-5 h-5 text-white drop-shadow-md"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7"
                        />
                      </svg>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 pt-4 mt-auto border-t border-gray-700/50 bg-[#1a1d24]">
          <button
            onClick={onClose}
            className="w-full py-3 rounded-xl bg-[#14161b] hover:bg-[#252830] text-gray-300 font-bold text-sm border border-gray-700/50 transition-colors"
          >
            Close Window
          </button>
        </div>
      </div>

      {/* Render the full screen image if clicked */}
      <Lightbox />
    </div>
  );
}
