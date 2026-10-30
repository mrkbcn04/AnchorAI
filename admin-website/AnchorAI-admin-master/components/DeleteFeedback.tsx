"use client";

export default function DeleteFeedback({
  isOpen,
  onClose,
  onConfirm,
  feedback,
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  feedback: any;
}) {
  if (!isOpen || !feedback) return null;

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/40 backdrop-blur-sm animate-in fade-in duration-200 p-4">
      <div className="bg-white dark:bg-gray-900 border border-transparent dark:border-gray-700 rounded-3xl p-6 sm:p-8 w-full max-w-[400px] shadow-2xl text-center animate-in zoom-in-95 duration-200">
        <div className="w-16 h-16 bg-red-100 dark:bg-red-900/20 text-[#c83b4c] dark:text-red-400 rounded-full flex items-center justify-center mx-auto mb-5">
          <svg
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
            className="w-8 h-8"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
            />
          </svg>
        </div>
        <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-2">
          Archive Feedback?
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-8 leading-relaxed">
          Are you sure you want to archive the feedback from{" "}
          <strong className="text-gray-800 dark:text-gray-200">
            {feedback.email}
          </strong>
          ? This action cannot be undone.
        </p>
        <div className="flex gap-3 w-full">
          <button
            onClick={onClose}
            className="flex-1 py-3.5 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 font-bold hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-3.5 rounded-xl bg-[#c83b4c] text-white font-bold hover:bg-red-700 transition-colors shadow-sm"
          >
            Archive
          </button>
        </div>
      </div>
    </div>
  );
}
