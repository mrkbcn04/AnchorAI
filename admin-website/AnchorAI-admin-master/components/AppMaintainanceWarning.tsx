"use client";

export default function AppMaintainanceWarning({ 
  isOpen, 
  onClose, 
  onConfirm 
}: { 
  isOpen: boolean, 
  onClose: () => void, 
  onConfirm: () => void 
}) {
  
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/40 backdrop-blur-sm animate-in fade-in duration-200 p-4">
      <div className="bg-white dark:bg-gray-900 border border-transparent dark:border-gray-700 rounded-3xl p-6 sm:p-8 w-full max-w-[450px] shadow-2xl flex flex-col animate-in zoom-in-95 duration-200">
        
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-16 h-16 bg-red-100 dark:bg-red-900/20 text-[#c83b4c] dark:text-red-400 rounded-full flex items-center justify-center mb-4">
             <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} className="w-8 h-8">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-3">Enable Maintenance Mode</h3>
          <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed bg-red-50 dark:bg-red-900/10 p-4 rounded-xl border border-red-100 dark:border-red-900/30 text-left">
            <strong className="text-red-600 dark:text-red-400">Warning:</strong> Enabling this feature will immediately deny access to <strong className="text-gray-900 dark:text-gray-50">all users</strong> currently using the mobile app. 
            <br/><br/>
            It is highly recommended that you compose and <strong className="text-gray-900 dark:text-gray-50">send a Maintenance Advisory</strong> first to notify users before confirming this action.
          </p>
        </div>

        <div className="flex gap-3 w-full mt-auto">
          <button onClick={onClose} className="flex-1 py-3.5 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 font-bold hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
          <button 
            onClick={onConfirm} 
            className="flex-1 py-3.5 rounded-xl bg-[#c83b4c] text-white font-bold hover:bg-red-700 transition-colors shadow-sm"
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
}