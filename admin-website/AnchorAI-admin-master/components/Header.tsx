"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import LogoutNotice from "./LogoutNotice";
import NotificationBanner, { ToastData } from "./NotificationBanner";
import { io } from "socket.io-client";

const API_URL = "https://mrkbcn04-anchorai-backend.hf.space";
const HF_API_TOKEN = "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";
const CACHE_KEY = "cached_admin_notifications";

const Icons = {
  UserSolid: () => (
    <svg
      viewBox="0 0 20 20"
      fill="currentColor"
      className="w-5 h-5 text-gray-400"
    >
      <path
        fillRule="evenodd"
        d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"
        clipRule="evenodd"
      />
    </svg>
  ),
  UserOutline: () => (
    <svg
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="2"
      className="w-4 h-4"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
      />
    </svg>
  ),
  Moon: () => (
    <svg
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="2"
      className="w-4 h-4"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
      />
    </svg>
  ),
  Sun: () => (
    <svg
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="2"
      className="w-4 h-4"
    >
      <circle cx="12" cy="12" r="5" />
      <line x1="12" y1="1" x2="12" y2="3" />
      <line x1="12" y1="21" x2="12" y2="23" />
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
      <line x1="1" y1="12" x2="3" y2="12" />
      <line x1="21" y1="12" x2="23" y2="12" />
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
    </svg>
  ),
  ChevronDown: () => (
    <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
      <path
        fillRule="evenodd"
        d="M5.293 7.293a1 1 0 0 1 1.414 0L10 10.586l3.293-3.293a1 1 0 1 1 1.414 1.414l-4 4a1 1 0 0 1-1.414 0l-4-4a1 1 0 0 1 0-1.414z"
        clipRule="evenodd"
      />
    </svg>
  ),
  Bell: () => (
    <svg viewBox="0 0 20 20" fill="currentColor" className="w-6 h-6">
      <path d="M10 2a6 6 0 0 0-6 6v3.586l-.707.707A1 1 0 0 0 4 14h12a1 1 0 0 0 .707-1.707L16 11.586V8a6 6 0 0 0-6-6zM10 18a3 3 0 0 1-3-3h6a3 3 0 0 1-3 3z" />
    </svg>
  ),
  SignOut: () => (
    <svg
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="2"
      className="w-4 h-4"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
      />
    </svg>
  ),
};

interface AdminData {
  accountId: string;
  userName: string;
  firstName: string;
  lastName: string;
  position: string;
  dateCreated: string;
}

interface NotificationItem {
  id: string | number;
  title: string;
  message: string;
  time: string;
  isRead: boolean;
  route: string;
}

export default function Header() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const isDarkMode = mounted && theme === "dark";
  const handleDarkModeToggle = () => setTheme(isDarkMode ? "light" : "dark");

  const [isOpen, setIsOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState<string>("");
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [toasts, setToasts] = useState<ToastData[]>([]);
  const [adminData, setAdminData] = useState<AdminData | null>(null);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const isLoggedIn = !!adminData; // Guard flag to check authentication state

  useEffect(() => {
    const syncDataAndClock = () => {
      const now = new Date();
      const hours = now.getHours().toString().padStart(2, "0");
      const minutes = now.getMinutes().toString().padStart(2, "0");
      const seconds = now.getSeconds().toString().padStart(2, "0");
      setCurrentTime(`${hours}:${minutes}:${seconds}`);

      const storedAdmin = sessionStorage.getItem("adminData");
      if (storedAdmin) {
        try {
          const parsed = JSON.parse(storedAdmin);
          setAdminData((prev) =>
            prev?.userName !== parsed.userName ? parsed : prev,
          );
        } catch {
          setAdminData(null);
        }
      } else {
        setAdminData(null);
      }
    };

    syncDataAndClock();
    const timerId = setInterval(syncDataAndClock, 1000);

    return () => {
      clearInterval(timerId);
    };
  }, []);

  const fetchNotifications = useCallback(async (isLiveEvent = false) => {
    // Failsafe to guarantee no requests are made if not authenticated
    if (!sessionStorage.getItem("adminData")) return;

    try {
      const headers = {
        Authorization: `Bearer ${HF_API_TOKEN}`,
        "Cache-Control": "no-cache",
      };
      const res = await fetch(
        `${API_URL}/api/admin/notifications?_t=${Date.now()}`,
        { headers, cache: "no-store" },
      );
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setNotifications((prev) => {
            const prevIds = new Set(prev.map((p) => String(p.id)));
            const mappedNotifs: NotificationItem[] = data.data.map(
              (item: any) => {
                let route = "/";
                if (
                  item.category === "Feedback" ||
                  item.category === "Feedback Reply"
                )
                  route = "/feedback";
                else if (
                  item.category === "Reported" ||
                  item.title === "Reported Comment"
                )
                  route = "/community";
                else if (
                  item.category === "Community" ||
                  item.title === "Pending Post for Approval"
                )
                  route = "/community";
                else if (
                  item.category === "User" ||
                  item.title === "New User Registration"
                )
                  route = "/users";
                else if (
                  item.category === "Support" ||
                  item.title.includes("Support")
                )
                  route = "/support_desk";

                return {
                  id: String(item._id || item.id || Math.random()),
                  title: item.title || "Notification",
                  message:
                    item.body || item.message || "You have a new notification.",
                  time: item.date || "Recently",
                  isRead: item.isRead === true,
                  route,
                };
              },
            );

            if (isLiveEvent) {
              const newNotifs = mappedNotifs.filter(
                (n) => !prevIds.has(String(n.id)),
              );
              newNotifs.forEach((n) => {
                const toastId = Date.now() + Math.floor(Math.random() * 10000);
                setToasts((tPrev) => [
                  { id: toastId, title: n.title, message: n.message },
                  ...tPrev,
                ]);
                setTimeout(
                  () =>
                    setToasts((tPrev) => tPrev.filter((t) => t.id !== toastId)),
                  5000,
                );
              });
            }
            sessionStorage.setItem(CACHE_KEY, JSON.stringify(mappedNotifs));
            return mappedNotifs;
          });
        }
      }
    } catch (error) {
      console.error("Failed to fetch notifications", error);
    }
  }, []);

  useEffect(() => {
    // Gatekeeper: only connect socket and fetch if the user is actively logged in
    if (!isLoggedIn) return;

    const cached = sessionStorage.getItem(CACHE_KEY);
    if (cached) setNotifications(JSON.parse(cached));
    fetchNotifications(false);

    const socket = io(API_URL, {
      auth: { token: HF_API_TOKEN },
      extraHeaders: { Authorization: `Bearer ${HF_API_TOKEN}` },
    });
    socket.on("connect", () => socket.emit("join_admin_room"));
    socket.io.on("reconnect", () => socket.emit("join_admin_room"));

    const handleLiveUpdate = () =>
      setTimeout(() => fetchNotifications(true), 800);
    socket.on("new_feedback_submitted", handleLiveUpdate);
    socket.on("new_feedback_reply", handleLiveUpdate);
    socket.on("new_user_registered", handleLiveUpdate);
    socket.on("new_post", handleLiveUpdate);
    socket.on("new_report", handleLiveUpdate);
    socket.on("support_tickets_updated", handleLiveUpdate);

    return () => {
      socket.disconnect();
    };
  }, [fetchNotifications, isLoggedIn]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      )
        setIsOpen(false);
      if (notifRef.current && !notifRef.current.contains(event.target as Node))
        setIsNotifOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogoutConfirm = () => {
    sessionStorage.removeItem("adminData");
    setIsLogoutModalOpen(false);
    setAdminData(null); // Force local state sync to disconnect socket immediately
    router.push("/");
  };

  const handleNotificationClick = async (
    notifId: string | number,
    route: string,
  ) => {
    setNotifications((prev) => {
      const updated = prev.map((n) =>
        n.id === notifId ? { ...n, isRead: true } : n,
      );
      sessionStorage.setItem(CACHE_KEY, JSON.stringify(updated));
      return updated;
    });
    setIsNotifOpen(false);
    router.push(route);
    try {
      await fetch(`${API_URL}/api/admin/notifications/mark-read`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({ id: notifId }),
      });
    } catch {}
  };

  const handleMarkAllAsRead = async () => {
    setNotifications((prev) => {
      const updated = prev.map((n) => ({ ...n, isRead: true }));
      sessionStorage.setItem(CACHE_KEY, JSON.stringify(updated));
      return updated;
    });
    try {
      await fetch(`${API_URL}/api/admin/notifications/mark-read`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
      });
    } catch {}
  };

  return (
    <>
      <header className="bg-white dark:bg-gray-900 px-6 py-4 flex items-center justify-between flex-shrink-0 z-20 rounded-b-2xl shadow-[0_4px_20px_-10px_rgba(0,0,0,0.05)] dark:shadow-[0_4px_20px_-10px_rgba(0,0,0,0.3)] border-b border-gray-50 dark:border-gray-700/50 relative">
        <div className="relative" ref={dropdownRef}>
          <div
            className="flex items-center gap-3 cursor-pointer select-none group"
            onClick={() => setIsOpen(!isOpen)}
          >
            <div className="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-sm text-gray-600 font-bold overflow-hidden border border-gray-200 dark:border-gray-600 group-hover:border-gray-300 dark:group-hover:border-gray-500 transition-colors">
              <Icons.UserSolid />
            </div>
            <div className="flex flex-col leading-tight">
              <span className="text-sm font-bold text-gray-800 dark:text-gray-100 leading-tight">
                {adminData?.firstName ?? "Admin"}{" "}
                {adminData?.lastName ?? "Admin"}
              </span>
              {adminData?.position && (
                <span className="text-[11px] font-medium text-[#bc3243] leading-tight">
                  {adminData.position}
                </span>
              )}
            </div>
            <span
              className={`text-gray-400 dark:text-gray-500 ml-1 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
            >
              <Icons.ChevronDown />
            </span>
          </div>

          {isOpen && (
            <div className="absolute top-[calc(100%+16px)] left-0 w-56 bg-white dark:bg-gray-800 rounded-2xl shadow-[0_10px_40px_-10px_rgba(0,0,0,0.15)] dark:shadow-[0_10px_40px_-10px_rgba(0,0,0,0.5)] border border-gray-100 dark:border-gray-700 py-3 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
              <button
                className="w-full flex items-center gap-3 px-5 py-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors text-left"
                onClick={() => {
                  setIsOpen(false);
                  router.push("/admin_profile");
                }}
              >
                <span className="text-gray-700 dark:text-gray-300 font-bold">
                  <Icons.UserOutline />
                </span>
                <span className="text-sm font-bold text-gray-700 dark:text-gray-200 tracking-wide">
                  My details
                </span>
              </button>
              <div
                className="w-full flex items-center justify-between px-5 py-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors cursor-pointer"
                onClick={handleDarkModeToggle}
              >
                <div className="flex items-center gap-3">
                  <span className="text-gray-700 dark:text-gray-300 font-bold">
                    {mounted && isDarkMode ? <Icons.Sun /> : <Icons.Moon />}
                  </span>
                  <span className="text-sm font-bold text-gray-700 dark:text-gray-200 tracking-wide">
                    Dark mode
                  </span>
                </div>
                <div
                  className={`w-10 h-6 rounded-full p-1 transition-colors duration-300 ${isDarkMode ? "bg-[#bc3243]" : "bg-gray-200"}`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-white shadow-sm transition-transform duration-300 ${isDarkMode ? "translate-x-4" : "translate-x-0"}`}
                  />
                </div>
              </div>
              <div className="w-full h-px bg-gray-100 dark:bg-gray-700 my-1"></div>
              <button
                className="w-full flex items-center gap-3 px-5 py-3 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors text-left text-red-600"
                onClick={() => {
                  setIsOpen(false);
                  setIsLogoutModalOpen(true);
                }}
              >
                <span className="font-bold">
                  <Icons.SignOut />
                </span>
                <span className="text-sm font-bold tracking-wide">
                  Sign out
                </span>
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-5">
          <div className="bg-gray-50 dark:bg-gray-800 px-3 py-1.5 rounded-lg border border-gray-100 dark:border-gray-700">
            <span className="text-sm font-mono font-bold text-gray-700 dark:text-gray-300 tracking-wider">
              {currentTime || "00:00:00"}
            </span>
          </div>

          <div className="relative" ref={notifRef}>
            <button
              onClick={() => setIsNotifOpen(!isNotifOpen)}
              className="relative text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-100 transition-colors mt-1"
            >
              <Icons.Bell />
              {unreadCount > 0 && (
                <span className="absolute top-0 right-0 w-3 h-3 bg-red-500 border-2 border-white dark:border-gray-900 rounded-full flex items-center justify-center" />
              )}
            </button>
            <NotificationBanner
              toasts={toasts}
              removeToast={(id) =>
                setToasts((prev) => prev.filter((t) => t.id !== id))
              }
            />

            {isNotifOpen && (
              <div className="absolute top-[calc(100%+16px)] right-0 w-80 sm:w-96 bg-white dark:bg-gray-800 rounded-2xl shadow-[0_10px_40px_-10px_rgba(0,0,0,0.15)] dark:shadow-[0_10px_40px_-10px_rgba(0,0,0,0.5)] border border-gray-100 dark:border-gray-700 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="px-5 py-3 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-gray-800 dark:text-gray-100">
                    Notifications
                  </h3>
                  {unreadCount > 0 && (
                    <span className="bg-red-100 dark:bg-red-900/40 text-[#bc3243] dark:text-red-400 text-[10px] font-bold px-2 py-0.5 rounded-full">
                      {unreadCount} New
                    </span>
                  )}
                </div>
                <div className="max-h-80 overflow-y-auto custom-scrollbar">
                  {notifications.length === 0 ? (
                    <div className="px-5 py-8 text-center text-sm text-gray-500 dark:text-gray-400">
                      No notifications yet.
                    </div>
                  ) : (
                    notifications.map((notif) => (
                      <div
                        key={notif.id}
                        onClick={() =>
                          handleNotificationClick(notif.id, notif.route)
                        }
                        className={`relative px-5 py-3.5 cursor-pointer transition-colors border-b border-gray-50 dark:border-gray-700/50 last:border-0 hover:bg-gray-50 dark:hover:bg-gray-700/40 ${!notif.isRead ? "bg-red-50/20 dark:bg-red-900/10" : ""}`}
                      >
                        {!notif.isRead && (
                          <div className="absolute top-1/2 -translate-y-1/2 left-2 w-1.5 h-1.5 rounded-full bg-red-500 shadow-[0_0_6px_rgba(239,68,68,0.8)] animate-pulse" />
                        )}
                        <div
                          className={`${!notif.isRead ? "pl-2" : ""} transition-all`}
                        >
                          <p
                            className={`text-xs ${!notif.isRead ? "font-bold text-gray-900 dark:text-gray-50" : "font-semibold text-gray-700 dark:text-gray-300"}`}
                          >
                            {notif.title}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-2 leading-relaxed">
                            {notif.message}
                          </p>
                          <span className="text-[10px] font-semibold text-gray-400 dark:text-gray-500 mt-1.5 block">
                            {notif.time}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
                <div className="px-4 py-2 border-t border-gray-100 dark:border-gray-700 text-center">
                  <button
                    onClick={handleMarkAllAsRead}
                    disabled={unreadCount === 0}
                    className={`text-xs font-bold transition-colors ${unreadCount === 0 ? "text-gray-300 dark:text-gray-600 cursor-not-allowed" : "text-[#bc3243] hover:underline"}`}
                  >
                    Mark all as read
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>
      <LogoutNotice
        isOpen={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
        onConfirm={handleLogoutConfirm}
      />
    </>
  );
}
