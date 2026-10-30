"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";

// Set strictly to 10 minutes
const INACTIVITY_TIME_MS = 5 * 60 * 1000;
const COUNTDOWN_SECONDS = 60;

// Module-level variable to track which guard instance handles the modal
let activeGuardId: string | null = null;

export default function AdminSessionGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();

  // Unique ID for this specific mount of the component
  const instanceId = useRef(Math.random().toString(36)).current;
  const [isPrimary, setIsPrimary] = useState(false);

  // ✅ NEW: Authorization state to block UI rendering
  const [isAuthorized, setIsAuthorized] = useState(false);

  const [isOpen, setIsOpen] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(COUNTDOWN_SECONDS);

  const idleTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const countdownIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const isOpenRef = useRef(false);
  const isLoggedOutRef = useRef(false);
  const isCountingDownRef = useRef(false);

  const isLoginPage = pathname === "/" || pathname === "/login";

  // ─── SINGLETON REGISTRATION ───────────────────────────────────────
  useEffect(() => {
    if (!activeGuardId) {
      activeGuardId = instanceId;
      setIsPrimary(true);
    }
    return () => {
      if (activeGuardId === instanceId) {
        activeGuardId = null;
      }
    };
  }, [instanceId]);

  // ─── helpers ──────────────────────────────────────────────────────
  const clearAllTimers = useCallback(() => {
    if (idleTimeoutRef.current) clearTimeout(idleTimeoutRef.current);
    if (countdownIntervalRef.current)
      clearInterval(countdownIntervalRef.current);
    idleTimeoutRef.current = null;
    countdownIntervalRef.current = null;
  }, []);

  // ─── 1. LOGOUT ────────────────────────────────────────────────────
  const handleLogout = useCallback(() => {
    if (isLoggedOutRef.current) return;

    isLoggedOutRef.current = true;
    isCountingDownRef.current = false;
    isOpenRef.current = false;
    setIsAuthorized(false); // Instantly hide content upon logout

    clearAllTimers();
    setIsOpen(false);

    sessionStorage.removeItem("adminData");
    localStorage.removeItem("adminData");

    router.replace("/");
  }, [router, clearAllTimers]);

  // ─── AUTH CHECK (Redirect if not logged in - RUNS ON ALL INSTANCES)
  useEffect(() => {
    const hasAdminData =
      sessionStorage.getItem("adminData") || localStorage.getItem("adminData");

    if (isLoginPage) {
      if (hasAdminData) {
        router.replace("/not-found");
      } else {
        setIsAuthorized(true); // Allow login page to render
      }
      return;
    }

    if (!hasAdminData) {
      handleLogout();
    } else {
      setIsAuthorized(true); // ✅ Valid data found, unlock the UI
    }
  }, [pathname, isLoginPage, handleLogout, router]);

  // ─── 2. COUNTDOWN (RUNS ONLY ON PRIMARY) ──────────────────────────
  const startCountdown = useCallback(() => {
    if (!isPrimary) return;

    if (isCountingDownRef.current || isLoggedOutRef.current || isLoginPage)
      return;

    isCountingDownRef.current = true;
    isOpenRef.current = true;
    setIsOpen(true);
    setTimeRemaining(COUNTDOWN_SECONDS);

    clearAllTimers();

    countdownIntervalRef.current = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(countdownIntervalRef.current!);
          countdownIntervalRef.current = null;
          handleLogout();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, [handleLogout, clearAllTimers, isLoginPage, isPrimary]);

  // ─── 3. IDLE TIMER (RUNS ONLY ON PRIMARY) ─────────────────────────
  const resetIdleTimer = useCallback(() => {
    if (!isPrimary) return;
    if (isLoggedOutRef.current || isCountingDownRef.current || isLoginPage)
      return;

    clearAllTimers();

    idleTimeoutRef.current = setTimeout(() => {
      startCountdown();
    }, INACTIVITY_TIME_MS);
  }, [startCountdown, clearAllTimers, isLoginPage, isPrimary]);

  // ─── 4. STAY LOGGED IN ────────────────────────────────────────────
  const handleStayLoggedIn = useCallback(() => {
    isCountingDownRef.current = false;
    isOpenRef.current = false;
    setIsOpen(false);
    clearAllTimers();
    resetIdleTimer();
  }, [resetIdleTimer, clearAllTimers]);

  // ─── 5. GLOBAL LISTENERS (RUNS ONLY ON PRIMARY) ───────────────────
  useEffect(() => {
    if (!isPrimary) return;

    if (isLoginPage) {
      clearAllTimers();
      setIsOpen(false);
      isCountingDownRef.current = false;
      isOpenRef.current = false;
      return;
    }

    const events = [
      "mousemove",
      "keydown",
      "mousedown",
      "touchstart",
      "scroll",
    ];
    let lastActivity = 0;

    const onActivity = () => {
      if (isOpenRef.current) return;

      const now = Date.now();
      if (now - lastActivity > 1000) {
        lastActivity = now;
        resetIdleTimer();
      }
    };

    events.forEach((e) =>
      window.addEventListener(e, onActivity, { passive: true }),
    );
    resetIdleTimer();

    return () => {
      events.forEach((e) => window.removeEventListener(e, onActivity));
      clearAllTimers();
    };
  }, [resetIdleTimer, clearAllTimers, isLoginPage, isPrimary]);

  const formatTime = (s: number) =>
    `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;

  // ✅ HARD RENDER BLOCK: Displays a neutral loading screen while checking auth
  if (!isAuthorized && !isLoginPage) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-gray-50 dark:bg-gray-900 z-[9999]">
        <div className="animate-spin w-8 h-8 border-4 border-[#c83b4c] border-t-transparent rounded-full"></div>
      </div>
    );
  }

  return (
    <>
      {children}

      {/* ONLY RENDER THE MODAL IF THIS IS THE PRIMARY INSTANCE */}
      {isPrimary && isOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in duration-200 p-4">
          <div className="bg-white dark:bg-gray-900 border border-transparent dark:border-gray-700 rounded-3xl p-6 sm:p-8 w-full max-w-[450px] shadow-2xl flex flex-col animate-in zoom-in-95 duration-200">
            <div className="flex flex-col items-center text-center mb-6">
              <div className="w-16 h-16 bg-orange-100 dark:bg-orange-900/20 text-orange-500 dark:text-orange-400 rounded-full flex items-center justify-center mb-4">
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
                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>

              <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-3">
                Session Expiring Soon
              </h3>

              <div className="bg-orange-50 dark:bg-orange-900/10 p-4 rounded-xl border border-orange-100 dark:border-orange-900/30 w-full">
                <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed mb-3 text-center">
                  You have been inactive for a while. For your security, you
                  will be automatically logged out in:
                </p>
                <div className="text-3xl font-black text-orange-600 dark:text-orange-400 text-center tabular-nums tracking-wider">
                  {formatTime(timeRemaining)}
                </div>
              </div>
            </div>

            <div className="flex gap-3 w-full mt-auto">
              <button
                onClick={handleLogout}
                className="flex-1 py-3.5 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 font-bold hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                Log Out Now
              </button>
              <button
                onClick={handleStayLoggedIn}
                className="flex-1 py-3.5 rounded-xl bg-[#c83b4c] text-white font-bold hover:bg-red-700 transition-colors shadow-sm"
              >
                Stay Logged In
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
