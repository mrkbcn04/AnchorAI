"use client";

import { useState, useEffect } from "react";

export default function ReplyFeedback({ isOpen, onClose, feedback, onSubmit }: { isOpen: boolean, onClose: () => void, feedback: any, onSubmit: (id: number, reply: string) => void }) {
  const [replyText, setReplyText] = useState("");

  useEffect(() => {
    if (isOpen) setReplyText("");
  }, [isOpen]);

  if (!isOpen || !feedback) return null;

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/40 backdrop-blur-sm animate-in fade-in duration-200 p-4">
      <div className="bg-white dark:bg-gray-900 border border-transparent dark:border-gray-700 rounded-3xl p-6 sm:p-8 w-full max-w-[550px] shadow-2xl flex flex-col animate-in zoom-in-95 duration-200">
        
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100">Reply to Feedback</h3>
          <button onClick={onClose} className="text-gray-400 dark:text-gray-500 hover:text-[#c83b4c] dark:hover:text-red-400 bg-gray-100 dark:bg-gray-800 hover:bg-red-50 dark:hover:bg-red-900/30 p-2 rounded-full transition-colors">
            <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4"><path fillRule="evenodd" d="M4.293 4.293a1 1 0 0 1 1.414 0L10 8.586l4.293-4.293a1 1 0 1 1 1.414 1.414L11.414 10l4.293 4.293a1 1 0 0 1-1.414-1.414L8.586 10 4.293 5.707a1 1 0 0 1 0-1.414z" clipRule="evenodd" /></svg>
          </button>
        </div>

        {/* User context box */}
        <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-2xl border border-gray-100 dark:border-gray-700 mb-6">
          <div className="flex justify-between items-start mb-2">
            <div>
              <p className="text-[10px] uppercase font-bold text-gray-400 dark:text-gray-500 mb-0.5">Replying to</p>
              <p className="text-sm font-bold text-gray-800 dark:text-gray-100">{feedback.name}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">{feedback.email}</p>
            </div>
            <span className="text-[10px] font-bold text-gray-600 dark:text-gray-400 bg-white dark:bg-gray-800 px-2.5 py-1 rounded border border-gray-200 dark:border-gray-700">{feedback.type}</span>
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-300 line-clamp-3 leading-relaxed">
            "{feedback.message}"
          </p>
        </div>

        {/* Text Area */}
        <div className="flex flex-col flex-1">
          <label className="text-[11px] font-bold text-gray-600 dark:text-gray-400 mb-2 ml-1 tracking-wider uppercase">Write your response</label>
          <textarea 
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder={`Hello ${feedback.name},\n\nThank you for reaching out...`}
            className="w-full h-[140px] p-4 text-sm border border-gray-200 dark:border-gray-700 rounded-2xl focus:outline-none focus:border-[#c83b4c] dark:focus:border-red-500 focus:ring-1 focus:ring-[#c83b4c] dark:focus:ring-red-500 bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 resize-none custom-scrollbar shadow-sm transition-colors"
          />
        </div>

        <div className="flex gap-3 mt-8">
          <button onClick={onClose} className="flex-1 py-3.5 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 font-bold hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
            Cancel
          </button>
          <button 
            onClick={() => onSubmit(feedback.id, replyText)} 
            disabled={!replyText.trim()}
            className="flex-1 py-3.5 rounded-xl bg-[#c83b4c] text-white font-bold hover:bg-red-700 disabled:opacity-50 transition-colors shadow-sm"
          >
            Send Reply
          </button>
        </div>
      </div>
    </div>
  );
}