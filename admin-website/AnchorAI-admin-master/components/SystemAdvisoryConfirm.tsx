"use client";

export default function SystemAdvisoryConfirm({ isOpen, onClose }: { isOpen: boolean, onClose: () => void }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/40 backdrop-blur-sm animate-in fade-in duration-200 p-4">
      <div className="bg-white dark:bg-gray-900 border border-transparent dark:border-gray-700 rounded-3xl p-6 sm:p-8 w-full max-w-[400px] shadow-2xl text-center animate-in zoom-in-95 duration-200">
        <div className="w-16 h-16 bg-yellow-100 dark:bg-yellow-900/20 text-yellow-500 dark:text-yellow-400 rounded-full flex items-center justify-center mx-auto mb-5">
          <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3} className="w-8 h-8">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-2">Maintenance Underway</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-8 leading-relaxed">
          The system maintenance schedule has been confirmed. All constituents have been successfully notified.
        </p>
        <button 
          onClick={onClose} 
          className="w-full py-3.5 rounded-xl bg-[#c83b4c] text-white font-bold hover:bg-red-700 transition-colors shadow-sm"
        >
          Acknowledge
        </button>
      </div>
    </div>
  );
}