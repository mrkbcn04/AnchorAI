"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import RestrictWarning from "../../components/RestrictWarning";
import ArchivedWarning from "../../components/ArchivedWarning";
import LiftRestrictWarning from "../../components/LiftRestrictWarning";
import EndAllSessionWarning from "../../components/EndAllSessionWarning";
import AdminsessionGuard from "@/components/AdminSessionGuard";
import { io, Socket } from "socket.io-client";

// ── Constants ──────────────────────────────────────────────────────────────
const API_URL = "https://mrkbcn04-anchorai-backend.hf.space";
const HF_API_TOKEN = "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";

const CACHE_KEYS = {
  users: "users_data_cache_v2",
  restricted: "restricted_data_cache_v2",
  archived: "archived_data_cache_v2",
};

// ── Unified Action Loading Component ──────────────────────────────────────────
const ActionLoading = ({
  isOpen,
  message,
}: {
  isOpen: boolean;
  message: string;
}) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-gray-900 p-6 sm:p-8 rounded-2xl shadow-2xl flex flex-col items-center gap-4 border border-gray-100 dark:border-gray-800 scale-in-center">
        <svg
          className="animate-spin w-10 h-10 text-[#c83b4c]"
          viewBox="0 0 24 24"
          fill="none"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8v8z"
          />
        </svg>
        <p className="text-sm font-bold text-gray-800 dark:text-gray-100 animate-pulse">
          {message}
        </p>
      </div>
    </div>
  );
};

// ── Cache & Fetch Helpers ───────────────────────────────────────────────────
function readCache<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeCache(key: string, data: unknown) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(key, JSON.stringify(data));
  } catch {
    /* quota – non-fatal */
  }
}

const safeJson = async (res: Response | { ok: boolean }) => {
  if (!res.ok) return null;
  try {
    const text = await (res as Response).text();
    return JSON.parse(text);
  } catch {
    return null;
  }
};

// ── Icons ─────────────────────────────────────────────────────────────────────
const Icons = {
  Search: () => (
    <svg
      viewBox="0 0 20 20"
      fill="currentColor"
      className="w-5 h-5 text-gray-400"
    >
      <path
        fillRule="evenodd"
        d="M8 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM2 8a6 6 0 1 1 10.89 3.476l4.817 4.817a1 1 0 0 1-1.414 1.414l-4.816-4.816A6 6 0 0 1 2 8z"
        clipRule="evenodd"
      />
    </svg>
  ),
  X: () => (
    <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
      <path
        fillRule="evenodd"
        d="M4.293 4.293a1 1 0 0 1 1.414 0L10 8.586l4.293-4.293a1 1 0 1 1 1.414 1.414L11.414 10l4.293 4.293a1 1 0 0 1-1.414-1.414L10 11.414l-4.293 4.293a1 1 0 0 1-1.414-1.414L8.586 10 4.293 5.707a1 1 0 0 1 0-1.414z"
        clipRule="evenodd"
      />
    </svg>
  ),
  Eye: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-3.5 h-3.5"
    >
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
  Users: () => (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className="w-5 h-5 sm:w-6 sm:h-6"
    >
      <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
    </svg>
  ),
  PencilEdit: () => (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className="w-5 h-5 sm:w-6 sm:h-6"
    >
      <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" />
    </svg>
  ),
  Mail: () => (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
      <path d="M1.5 8.67v8.58a3 3 0 003 3h15a3 3 0 003-3V8.67l-8.928 5.493a3 3 0 01-3.144 0L1.5 8.67z" />
      <path d="M22.5 6.908V6.75a3 3 0 00-3-3h-15a3 3 0 00-3 3v.158l9.714 5.978a1.5 1.5 0 001.572 0L22.5 6.908z" />
    </svg>
  ),
  Expand: () => (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className="w-4 h-4 text-gray-500 hover:text-[#c83b4c] transition-colors"
    >
      <path d="M10 21V19H6.41L18.41 7H15V5H21V11H19V7.41L7.41 19.41H10V21H5V16H7V18.59Z" />
    </svg>
  ),
  Restrict: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-4 h-4"
    >
      <circle cx="12" cy="12" r="10"></circle>
      <line x1="4.93" y1="4.93" x2="19.07" y2="19.07"></line>
    </svg>
  ),
  Archive: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-4 h-4"
    >
      <polyline points="21 8 21 21 3 21 3 8"></polyline>
      <rect x="1" y="3" width="22" height="5"></rect>
      <line x1="10" y1="12" x2="14" y2="12"></line>
    </svg>
  ),
  LogOut: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-4 h-4"
    >
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
      <polyline points="16 17 21 12 16 7"></polyline>
      <line x1="21" y1="12" x2="9" y2="12"></line>
    </svg>
  ),
  ArrowLeft: () => (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-5 h-5"
    >
      <path d="M15 10H5M5 10L10 5M5 10L10 15" />
    </svg>
  ),
  AlertCircle: () => (
    <svg
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
      className="w-12 h-12 text-[#c83b4c] mx-auto mb-4"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  ),
  TriangleDown: ({ className }: { className?: string }) => (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={`w-3.5 h-3.5 pointer-events-none ${className || ""}`}
    >
      <path d="M7 10l5 5 5-5z" />
    </svg>
  ),
  Refresh: () => (
    <svg
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={2}
      stroke="currentColor"
      className="w-5 h-5"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
      />
    </svg>
  ),
  MoreHorizontal: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-4 h-4"
    >
      <circle cx="12" cy="12" r="1.5" />
      <circle cx="19" cy="12" r="1.5" />
      <circle cx="5" cy="12" r="1.5" />
    </svg>
  ),
};

// ── Types ─────────────────────────────────────────────────────────────────────
interface User {
  id: string;
  accountId?: string;
  email: string;
  username?: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  suffix?: string;
  profileImage?: string;
  birthdate?: string;
  barangay?: string;
  accountStatus?: string;
  status: string;
  isOnline?: boolean;
  lastActive?: string;
  createdAt?: string;
  reason?: string;
  twoFactorEnabled?: boolean;
  authType?: string;
  lastLoginDevice?: string;
  accountDeletion?: boolean;
}

function StatusBadge({ status }: { status: string }) {
  let colorClasses =
    "bg-gray-100 text-gray-600 border-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600";
  if (status === "Active")
    colorClasses =
      "bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-700/50";
  else if (status === "Inactive")
    colorClasses =
      "bg-gray-100 text-gray-600 border-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600";
  else if (status === "Restricted")
    colorClasses =
      "bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400 dark:border-yellow-700/50";
  else if (status === "Archived")
    colorClasses =
      "bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-700/50";
  return (
    <span
      className={`px-2.5 py-1 rounded-full text-[9px] lg:text-[10px] font-bold uppercase tracking-wider inline-flex items-center justify-center border ${colorClasses}`}
    >
      {status}
    </span>
  );
}

function ClientPortal({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return createPortal(children, document.body);
}

// ── Landscape Form-Like User Info Modal (Non-Editable Fields) ────────────────
function UserInfoModal({
  user,
  onClose,
}: {
  user: User | null;
  onClose: () => void;
}) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [user]);

  if (!user) return null;

  const initials =
    `${(user.firstName || "").charAt(0)}${(user.lastName || "").charAt(0)}`.toUpperCase() ||
    (user.email || "U").charAt(0).toUpperCase();

  const formattedUsername = user.username
    ? user.username.startsWith("@")
      ? user.username
      : `@${user.username}`
    : "No username set";

  const fieldLabelClass =
    "block text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1";

  // Non-editable opaque container class (replaces input box appearance)
  const fieldValueClass =
    "w-full px-3.5 py-2 text-xs font-semibold text-gray-700 dark:text-gray-200 bg-gray-100/70 dark:bg-gray-800/40 border border-gray-200/50 dark:border-gray-700/50 rounded-xl cursor-default select-text truncate opacity-25";

  return (
    <ClientPortal>
      <div
        className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200"
        onClick={onClose}
      >
        {/* Rectangular Landscape Container */}
        <div
          className="relative w-full max-w-4xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Top Accent Banner */}
          <div className="h-2 w-full bg-[#c83b4c]" />

          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-full text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            title="Close"
          >
            <Icons.X />
          </button>

          <div className="px-6 sm:px-8 pt-5 pb-6">
            {/* Top Center Profile Picture & Status */}
            <div className="flex flex-col items-center justify-center mb-5">
              <div className="relative">
                {user.profileImage && !imgError ? (
                  <img
                    src={user.profileImage}
                    alt={`${user.firstName || "User"} Profile`}
                    onError={() => setImgError(true)}
                    className="w-20 h-20 sm:w-24 sm:h-24 rounded-full object-cover border-4 border-[#c83b4c]/20 shadow-md bg-gray-100 dark:bg-gray-800"
                  />
                ) : (
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-br from-[#c83b4c] to-[#9e2a38] text-white flex items-center justify-center text-2xl sm:text-3xl font-extrabold border-4 border-[#c83b4c]/20 shadow-md select-none">
                    {initials}
                  </div>
                )}
                <span
                  title={user.isOnline ? "Online" : "Offline"}
                  className={`absolute bottom-1 right-1 w-4 h-4 rounded-full border-2 border-white dark:border-gray-900 ${
                    user.isOnline ? "bg-green-500" : "bg-gray-400"
                  }`}
                />
              </div>

              <div className="mt-2.5 flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-bold text-gray-800 dark:text-gray-100">
                  {formattedUsername}
                </h3>
                <StatusBadge
                  status={user.status || user.accountStatus || "Inactive"}
                />
              </div>
              <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5">
                Account ID: {user.id || user.accountId || "—"}
              </p>
            </div>

            {/* Read-Only Info Display Grid */}
            <div className="space-y-3.5">
              {/* Row 1: First Name, Middle Initial, Last Name */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                <div className="sm:col-span-5">
                  <label className={fieldLabelClass}>First Name</label>
                  <div className={fieldValueClass}>{user.firstName || "—"}</div>
                </div>
                <div className="sm:col-span-2">
                  <label className={fieldLabelClass}>Middle Initial</label>
                  <div className={`${fieldValueClass} text-center`}>
                    {user.middleName || "—"}
                  </div>
                </div>
                <div className="sm:col-span-5">
                  <label className={fieldLabelClass}>Last Name</label>
                  <div className={fieldValueClass}>
                    {user.suffix
                      ? `${user.lastName || ""} ${user.suffix}`.trim()
                      : user.lastName || "—"}
                  </div>
                </div>
              </div>

              {/* Row 2: Username, Email Address, Barangay */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                <div className="sm:col-span-4">
                  <label className={fieldLabelClass}>Username</label>
                  <div className={fieldValueClass}>{user.username || "—"}</div>
                </div>
                <div className="sm:col-span-5">
                  <label className={fieldLabelClass}>Email Address</label>
                  <div className={fieldValueClass}>{user.email || "—"}</div>
                </div>
                <div className="sm:col-span-3">
                  <label className={fieldLabelClass}>Barangay</label>
                  <div className={fieldValueClass}>{user.barangay || "—"}</div>
                </div>
              </div>

              {/* Row 3: Birthdate, Account Status, Last Active Session, Created At */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                <div className="sm:col-span-3">
                  <label className={fieldLabelClass}>Birthdate</label>
                  <div className={fieldValueClass}>{user.birthdate || "—"}</div>
                </div>
                <div className="sm:col-span-3">
                  <label className={fieldLabelClass}>Account Status</label>
                  <div className={fieldValueClass}>
                    {user.status || user.accountStatus || "—"}
                  </div>
                </div>
                <div className="sm:col-span-3">
                  <label className={fieldLabelClass}>Last Active Session</label>
                  <div className={fieldValueClass}>
                    {user.isOnline ? "Active (Online)" : user.lastActive || "—"}
                  </div>
                </div>
                <div className="sm:col-span-3">
                  <label className={fieldLabelClass}>Created At</label>
                  <div className={fieldValueClass}>{user.createdAt || "—"}</div>
                </div>
              </div>

              {/* Row 4: Auth Type, Device, Restriction Reason / 2FA */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                <div className="sm:col-span-4">
                  <label className={fieldLabelClass}>Sign-In Method</label>
                  <div className={fieldValueClass}>
                    {user.authType || "Email & Password"}
                  </div>
                </div>
                <div className="sm:col-span-4">
                  <label className={fieldLabelClass}>Last Login Device</label>
                  <div className={fieldValueClass}>
                    {user.lastLoginDevice || "—"}
                  </div>
                </div>
                <div className="sm:col-span-4">
                  <label className={fieldLabelClass}>
                    {user.status === "Restricted"
                      ? "Restriction Reason"
                      : "Two-Factor Auth (2FA)"}
                  </label>
                  <div className={fieldValueClass}>
                    {user.status === "Restricted"
                      ? user.reason || "Restricted by admin"
                      : user.twoFactorEnabled
                        ? "Enabled"
                        : "Disabled"}
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="mt-5 pt-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-[#c83b4c] text-white hover:bg-[#b03242] transition-colors shadow-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </ClientPortal>
  );
}

const ITEMS_PER_PAGE = 7;
type ColType = "text" | "date" | "status" | "none";

const HEADERS_ALL = [
  { l: "Email Address", k: "email", t: "text" as ColType },
  { l: "First Name", k: "firstName", t: "text" as ColType },
  { l: "Middle Name", k: "middleName", t: "text" as ColType },
  { l: "Last Name", k: "lastName", t: "text" as ColType },
  { l: "Birthdate", k: "birthdate", t: "date" as ColType },
  { l: "Barangay", k: "barangay", t: "text" as ColType },
  { l: "Account Status", k: "status", t: "status" as ColType },
  { l: "Last Active Session", k: "lastActive", t: "date" as ColType },
  { l: "Created At", k: "createdAt", t: "date" as ColType },
  { l: "Action", k: "action", t: "none" as ColType },
];
const HEADERS_ACTIVE = [
  { l: "Email Address", k: "email", t: "text" as ColType },
  { l: "First Name", k: "firstName", t: "text" as ColType },
  { l: "Middle Name", k: "middleName", t: "text" as ColType },
  { l: "Last Name", k: "lastName", t: "text" as ColType },
  { l: "Barangay", k: "barangay", t: "text" as ColType },
  { l: "Created At", k: "createdAt", t: "date" as ColType },
  { l: "Action", k: "action", t: "none" as ColType },
];
const HEADERS_RESTRICTED = [
  { l: "Email Address", k: "email", t: "text" as ColType },
  { l: "First Name", k: "firstName", t: "text" as ColType },
  { l: "Middle Name", k: "middleName", t: "text" as ColType },
  { l: "Last Name", k: "lastName", t: "text" as ColType },
  { l: "Barangay", k: "barangay", t: "text" as ColType },
  { l: "Reason", k: "reason", t: "text" as ColType },
  { l: "Action", k: "action", t: "none" as ColType },
];
const HEADERS_ARCHIVED = [
  { l: "Email Address", k: "email", t: "text" as ColType },
  { l: "Deactivation Date", k: "deletedAt", t: "date" as ColType },
];

const ALL_KNOWN_HEADERS = [
  ...HEADERS_ALL,
  ...HEADERS_ACTIVE,
  ...HEADERS_RESTRICTED,
  ...HEADERS_ARCHIVED,
];

export default function UsersPage() {
  const router = useRouter();

  const [view, setView] = useState<"all" | "manage" | "active">("all");
  const [tab, setTab] = useState<"restricted" | "archived">("restricted");

  const [allUsers, setAllUsers] = useState<User[]>(() => {
    const cached = readCache<User[]>(CACHE_KEYS.users);
    return Array.isArray(cached) ? cached : [];
  });
  const [restrictedUsers, setRestrictedUsers] = useState<User[]>(() => {
    const cached = readCache<User[]>(CACHE_KEYS.restricted);
    return Array.isArray(cached) ? cached : [];
  });
  const [archivedUsers, setArchivedUsers] = useState<any[]>(() => {
    const cached = readCache<any[]>(CACHE_KEYS.archived);
    return Array.isArray(cached) ? cached : [];
  });

  const [isLoading, setIsLoading] = useState(!readCache(CACHE_KEYS.users));
  const [fetchError, setFetchError] = useState<string | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const isFetchingRef = useRef(false);

  // Loading States
  const [isRestricting, setIsRestricting] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);
  const [isLifting, setIsLifting] = useState(false);
  const [isEndingSession, setIsEndingSession] = useState(false);

  // Selected User for View Modal
  const [selectedUserForView, setSelectedUserForView] = useState<User | null>(
    null,
  );

  const syncPresenceSnapshot = useCallback(async () => {
    try {
      const res = await fetch(
        `${API_URL}/api/admin/presence?_t=${Date.now()}`,
        {
          headers: {
            Authorization: `Bearer ${HF_API_TOKEN}`,
            "Cache-Control": "no-cache, no-store, must-revalidate",
            Pragma: "no-cache",
          },
          cache: "no-store",
        },
      );
      const data = await safeJson(res);
      if (!data || !data.users) return;

      const presenceMap: Record<
        string,
        { isOnline: boolean; lastSeen: string }
      > = {};
      for (const p of data.users) {
        presenceMap[p.accountId] = {
          isOnline: p.isOnline,
          lastSeen: p.lastSeen,
        };
      }

      setAllUsers((prev) =>
        prev.map((u) => {
          const uId = u.id || u.accountId || (u as any)._id;
          if (!uId) return u;
          const p = presenceMap[uId];
          if (!p) return u;
          return {
            ...u,
            isOnline: p.isOnline,
            lastActive: p.isOnline ? "Active" : p.lastSeen,
            status:
              u.status === "Restricted" || u.status === "Archived"
                ? u.status
                : p.isOnline
                  ? "Active"
                  : "Inactive",
          };
        }),
      );
    } catch (err) {
      console.warn("[USERS] Presence snapshot failed:", err);
    }
  }, []);

  const fetchUsers = useCallback(
    async (silent = false) => {
      if (isFetchingRef.current) return;
      isFetchingRef.current = true;

      if (!silent) {
        setFetchError(null);
        if (!readCache(CACHE_KEYS.users)) setIsLoading(true);
      }

      try {
        const headers = {
          Authorization: `Bearer ${HF_API_TOKEN}`,
          "Content-Type": "application/json",
          "Cache-Control": "no-cache, no-store, must-revalidate",
          Pragma: "no-cache",
        };
        const cb = `?_t=${Date.now()}`;

        const [usersRes, restrictedRes, archivedRes] = await Promise.all([
          fetch(`${API_URL}/api/admin/users${cb}`, {
            headers,
            cache: "no-store",
          }).catch(() => ({ ok: false })),
          fetch(`${API_URL}/api/admin/restricted-users${cb}`, {
            headers,
            cache: "no-store",
          }).catch(() => ({ ok: false })),
          fetch(`${API_URL}/api/admin/archived-users${cb}`, {
            headers,
            cache: "no-store",
          }).catch(() => ({ ok: false })),
        ]);

        const [usersData, restrictedData, archivedData] = await Promise.all([
          safeJson(usersRes as Response),
          safeJson(restrictedRes as Response),
          safeJson(archivedRes as Response),
        ]);
        let hasError = false;

        if (usersData && usersData.users) {
          const all: User[] = usersData.users.filter(
            (u: User) =>
              !["Restricted", "restricted", "Archived"].includes(
                u.accountStatus || "",
              ),
          );
          setAllUsers(all);
          writeCache(CACHE_KEYS.users, all);
        } else {
          hasError = true;
        }

        if (restrictedData && restrictedData.restricted) {
          setRestrictedUsers(restrictedData.restricted);
          writeCache(CACHE_KEYS.restricted, restrictedData.restricted);
        } else {
          hasError = true;
        }

        if (archivedData && archivedData.archived) {
          setArchivedUsers(archivedData.archived);
          writeCache(CACHE_KEYS.archived, archivedData.archived);
        } else {
          hasError = true;
        }

        if (hasError && !silent) {
          setFetchError(
            "Some data could not be fetched due to server overload.",
          );
        }
      } catch (err: any) {
        console.error("[USERS] Fetch error:", err);
        if (!silent) setFetchError(err.message || "Failed to load users.");
      } finally {
        isFetchingRef.current = false;
        if (!silent) setIsLoading(false);
        syncPresenceSnapshot();
      }
    },
    [syncPresenceSnapshot],
  );

  const patchUserPresence = useCallback(
    (payload: { accountId: string; isOnline: boolean; lastSeen: string }) => {
      setAllUsers((prev) =>
        prev.map((u) => {
          const uId = u.id || u.accountId || (u as any)._id;
          if (uId !== payload.accountId) return u;
          return {
            ...u,
            isOnline: payload.isOnline,
            lastActive: payload.isOnline ? "Active" : payload.lastSeen,
            status:
              u.status === "Restricted" || u.status === "Archived"
                ? u.status
                : payload.isOnline
                  ? "Active"
                  : "Inactive",
          };
        }),
      );
    },
    [],
  );

  useEffect(() => {
    fetchUsers(false);
    const socket = io(API_URL, {
      auth: { token: HF_API_TOKEN },
      extraHeaders: { Authorization: `Bearer ${HF_API_TOKEN}` },
      transports: ["websocket", "polling"],
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      socket.emit("join_admin_room");
      syncPresenceSnapshot();
    });
    socket.io.on("reconnect", () => {
      socket.emit("join_admin_room");
      syncPresenceSnapshot();
    });
    socket.on(
      "user_presence_update",
      (payload: {
        accountId: string;
        isOnline: boolean;
        lastSeen: string;
        lastSeenAt: string;
      }) => {
        patchUserPresence(payload);
      },
    );

    let debounceTimer: NodeJS.Timeout;
    const silentRefresh = () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => fetchUsers(true), 500);
    };

    socket.on("user_restricted", silentRefresh);
    socket.on("user_archived", silentRefresh);
    socket.on("user_lifted", silentRefresh);
    socket.on("new_user_registered", silentRefresh);
    socket.on("force_logout_all", silentRefresh);

    return () => {
      clearTimeout(debounceTimer);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [fetchUsers, syncPresenceSnapshot, patchUserPresence]);

  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [managePage, setManagePage] = useState(1);
  const [actionMenuState, setActionMenuState] = useState<{
    id: string;
    x: number;
    y: number;
    row: User;
    isUpwards?: boolean;
  } | null>(null);
  const [activeSortMenu, setActiveSortMenu] = useState<{
    key: string;
    top: number;
    left: number;
  } | null>(null);
  const [sortConfig, setSortConfig] = useState<{
    key: string;
    direction: "asc" | "desc";
  }>({ key: "createdAt", direction: "desc" });
  const [isScrolling, setIsScrolling] = useState(true);

  const [modal, setModal] = useState<{
    isOpen: boolean;
    type: "restrict" | "archive" | "lift" | "end_sessions" | null;
    user: User | null;
  }>({ isOpen: false, type: null, user: null });
  const [portalNode, setPortalNode] = useState<HTMLElement | null>(null);

  useEffect(() => {
    setPortalNode(document.getElementById("filter-portal-slot"));
  }, []);

  useEffect(() => {
    let scrollTimeout: NodeJS.Timeout;
    const handleScroll = () => {
      setIsScrolling(true);
      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => setIsScrolling(false), 2000);
    };
    window.addEventListener("scroll", handleScroll, true);
    scrollTimeout = setTimeout(() => setIsScrolling(false), 2000);
    return () => {
      window.removeEventListener("scroll", handleScroll, true);
      clearTimeout(scrollTimeout);
    };
  }, []);

  const closeModal = () => setModal({ isOpen: false, type: null, user: null });

  const openModal = (
    type: "restrict" | "archive" | "lift" | "end_sessions",
    user: User,
  ) => {
    setModal({ isOpen: true, type, user });
    setActionMenuState(null);
  };

  const handleConfirmAction = async (e?: any) => {
    if (e && typeof e.preventDefault === "function") e.preventDefault();
    if (!modal.user || !modal.type) return;
    const targetUser = modal.user;

    const targetId =
      targetUser.id || targetUser.accountId || (targetUser as any)._id;
    if (!targetId) return;

    const adminSessionStr = sessionStorage.getItem("adminData");
    const adminData = adminSessionStr ? JSON.parse(adminSessionStr) : {};
    const adminPayload = {
      adminAccountId: adminData.accountId,
      adminUserName: adminData.userName,
      adminPosition: adminData.position,
    };

    if (modal.type === "restrict") {
      setModal((prev) => ({ ...prev, isOpen: false }));
      setIsRestricting(true);

      const optimisticAll = allUsers.filter(
        (u) => (u.id || u.accountId || (u as any)._id) !== targetId,
      );
      const optimisticRestricted = [
        {
          ...targetUser,
          id: targetId,
          accountStatus: "Restricted",
          status: "Restricted",
          lastActive: "Restricted",
          reason: "Restricted by admin",
        },
        ...restrictedUsers,
      ];
      setAllUsers(optimisticAll);
      setRestrictedUsers(optimisticRestricted);

      try {
        await fetch(`${API_URL}/api/admin/users/${targetId}/restrict`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${HF_API_TOKEN}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(adminPayload),
        });
        fetchUsers(true);
      } catch {
        fetchUsers(true);
      } finally {
        setIsRestricting(false);
      }
    } else if (modal.type === "archive") {
      setModal((prev) => ({ ...prev, isOpen: false }));
      setIsArchiving(true);
      const today = new Date().toLocaleDateString("en-US", {
        month: "2-digit",
        day: "2-digit",
        year: "numeric",
        timeZone: "Asia/Manila",
      });

      const optimisticAll = allUsers.filter(
        (u) => (u.id || u.accountId || (u as any)._id) !== targetId,
      );
      const optimisticRestricted = restrictedUsers.filter(
        (u) => (u.id || u.accountId || (u as any)._id) !== targetId,
      );
      const optimisticArchived = [
        {
          id: targetId,
          email: targetUser.email,
          status: "Archived",
          deletedAt: today,
        },
        ...archivedUsers,
      ];

      setAllUsers(optimisticAll);
      setRestrictedUsers(optimisticRestricted);
      setArchivedUsers(optimisticArchived);

      try {
        await fetch(`${API_URL}/api/admin/delete-account`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${HF_API_TOKEN}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email: targetUser.email, ...adminPayload }),
        });
        fetchUsers(true);
      } catch {
        fetchUsers(true);
      } finally {
        setIsArchiving(false);
      }
    } else if (modal.type === "lift") {
      setModal((prev) => ({ ...prev, isOpen: false }));
      setIsLifting(true);

      const optimisticRestricted = restrictedUsers.filter(
        (u) => (u.id || u.accountId || (u as any)._id) !== targetId,
      );
      const optimisticAll = [
        {
          ...targetUser,
          id: targetId,
          accountStatus: "Active",
          status: targetUser.isOnline ? "Active" : "Inactive",
          lastActive: targetUser.isOnline
            ? "Active"
            : targetUser.lastActive || "Inactive",
        },
        ...allUsers,
      ];

      setRestrictedUsers(optimisticRestricted);
      setAllUsers(optimisticAll);

      try {
        await fetch(`${API_URL}/api/admin/users/${targetId}/lift-restriction`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${HF_API_TOKEN}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(adminPayload),
        });
        fetchUsers(true);
      } catch {
        fetchUsers(true);
      } finally {
        setIsLifting(false);
      }
    } else if (modal.type === "end_sessions") {
      setModal((prev) => ({ ...prev, isOpen: false }));
      setIsEndingSession(true);

      setAllUsers((prev) =>
        prev.map((u) => {
          const uId = u.id || u.accountId || (u as any)._id;
          if (uId === targetId)
            return {
              ...u,
              isOnline: false,
              status: "Inactive",
              lastActive: "Just now",
            };
          return u;
        }),
      );

      try {
        await fetch(`${API_URL}/api/admin/users/${targetId}/end-sessions`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${HF_API_TOKEN}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(adminPayload),
        });
        fetchUsers(true);
      } catch {
        fetchUsers(true);
      } finally {
        setIsEndingSession(false);
      }
    }
  };

  const handleSortClick = (key: string, direction: "asc" | "desc") => {
    setSortConfig({ key, direction });
    setActiveSortMenu(null);
    setCurrentPage(1);
    setManagePage(1);
  };

  const applySort = (data: any[]) => {
    return [...data].sort((a: any, b: any) => {
      let valA = a[sortConfig.key],
        valB = b[sortConfig.key];
      if (
        ["createdAt", "birthdate", "archivedOn", "deletedAt"].includes(
          sortConfig.key,
        )
      ) {
        valA = new Date(valA || 0).getTime();
        valB = new Date(valB || 0).getTime();
        return sortConfig.direction === "asc" ? valA - valB : valB - valA;
      } else if (sortConfig.key === "lastActive") {
        const getSortValue = (val: string) => {
          if (val === "Restricted") return 100000;
          if (val === "Archived") return 100001;
          return val === "Active" ? 0 : parseInt(val) || 999;
        };
        return getSortValue(a.lastActive) - getSortValue(b.lastActive);
      } else if (sortConfig.key === "status") {
        const w = (s: string, d: string) => {
          if (d === "desc") {
            if (s === "Inactive") return 1;
            if (s === "Active") return 2;
            if (s === "Restricted") return 3;
            return 4;
          } else {
            if (s === "Active") return 1;
            if (s === "Inactive") return 2;
            if (s === "Restricted") return 3;
            return 4;
          }
        };
        return (
          w(a.status, sortConfig.direction) - w(b.status, sortConfig.direction)
        );
      } else {
        valA = (valA || "").toString().toLowerCase();
        valB = (valB || "").toString().toLowerCase();
        if (valA < valB) return sortConfig.direction === "asc" ? -1 : 1;
        if (valA > valB) return sortConfig.direction === "asc" ? 1 : -1;
        return 0;
      }
    });
  };

  const onlineUsers = allUsers.filter((u) => u.isOnline);
  const combinedAllUsers = [...allUsers, ...restrictedUsers].filter(
    (u) =>
      u.status?.toLowerCase() !== "archived" &&
      u.accountStatus?.toLowerCase() !== "archived",
  );
  const activeDataSet = view === "active" ? onlineUsers : combinedAllUsers;

  const matchesSearch = (u: any) => {
    const q = searchQuery.toLowerCase();
    return (
      (u.email || "").toLowerCase().includes(q) ||
      (u.username || "").toLowerCase().includes(q) ||
      (u.firstName || "").toLowerCase().includes(q) ||
      (u.lastName || "").toLowerCase().includes(q) ||
      (u.barangay || "").toLowerCase().includes(q)
    );
  };

  const filteredUsers = applySort(activeDataSet.filter(matchesSearch));
  const filteredRestricted = applySort(restrictedUsers.filter(matchesSearch));
  const filteredArchived = applySort(archivedUsers.filter(matchesSearch));

  const totalPages = Math.ceil(filteredUsers.length / ITEMS_PER_PAGE);
  const paginatedUsers = filteredUsers.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE,
  );
  const totalManagePages = Math.ceil(
    (tab === "restricted"
      ? filteredRestricted.length
      : filteredArchived.length) / ITEMS_PER_PAGE,
  );
  const paginatedRestricted = filteredRestricted.slice(
    (managePage - 1) * ITEMS_PER_PAGE,
    managePage * ITEMS_PER_PAGE,
  );
  const paginatedArchived = filteredArchived.slice(
    (managePage - 1) * ITEMS_PER_PAGE,
    managePage * ITEMS_PER_PAGE,
  );

  useEffect(() => {
    setCurrentPage(1);
    setManagePage(1);
  }, [searchQuery, view, tab]);

  const renderHeaderCell = (label: string, key: string, type: ColType) => {
    if (type === "none") {
      return (
        <th
          key={key}
          className="px-2.5 lg:px-3.5 py-3 text-[10px] xl:text-[11px] font-bold text-gray-800 dark:text-gray-200 text-center whitespace-nowrap"
        >
          {label}
        </th>
      );
    }
    const isOpen = activeSortMenu?.key === key;
    const isActiveSort = sortConfig.key === key;
    return (
      <th
        key={key}
        className="px-2.5 lg:px-3.5 py-3 text-[10px] xl:text-[11px] font-bold text-gray-800 dark:text-gray-200 whitespace-nowrap cursor-pointer group select-none hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
        onClick={(e) => {
          e.stopPropagation();
          setActionMenuState(null);
          if (isOpen) setActiveSortMenu(null);
          else {
            const rect = e.currentTarget.getBoundingClientRect();
            setActiveSortMenu({ key, top: rect.bottom + 4, left: rect.left });
          }
        }}
      >
        <div className="flex items-center gap-1">
          {label}{" "}
          <Icons.TriangleDown
            className={`transition-transform duration-200 ${isActiveSort ? "text-[#c83b4c] opacity-100" : "text-gray-400 opacity-0 group-hover:opacity-100"} ${sortConfig.direction === "asc" && isActiveSort && type !== "date" ? "rotate-180" : ""}`}
          />
        </div>
      </th>
    );
  };

  const tdClass =
    "px-2.5 lg:px-3.5 py-3 lg:py-3.5 text-[10px] xl:text-[11px] font-medium text-gray-600 dark:text-gray-300";
  const evenRowClass = "bg-white dark:bg-gray-900";
  const oddRowClass = "bg-gray-50 dark:bg-gray-800/50";
  const hoverRowClass = "bg-red-50 dark:bg-red-900/20";
  const emptyTdClass =
    "px-5 py-12 text-center text-xs lg:text-sm text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800";
  const theadClass = "bg-[#f8c8cb] dark:bg-red-950/60";
  const paginationBtnClass =
    "text-[10px] lg:text-[11px] font-bold text-[#c83b4c] disabled:opacity-40 transition-opacity px-2";
  const pageNumClass = (active: boolean) =>
    `w-5 h-5 lg:w-6 lg:h-6 rounded text-[9px] lg:text-[11px] font-bold transition-colors ${active ? "bg-[#c83b4c] text-white shadow-sm" : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"}`;

  const SkeletonRows = ({ cols }: { cols: number }) => (
    <>
      {Array.from({ length: ITEMS_PER_PAGE }).map((_, i) => (
        <tr key={i} className={i % 2 === 0 ? evenRowClass : oddRowClass}>
          {Array.from({ length: cols }).map((_, j) => (
            <td key={j} className="px-2.5 lg:px-3.5 py-3 lg:py-3.5">
              <div
                className="h-3 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"
                style={{ width: `${60 + ((j * 13) % 40)}%` }}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );

  const PaginationBar = ({
    page,
    total,
    onPageChange,
    onRestoreDefault,
    showRestore,
    showClearSearch,
    onClearSearch,
  }: any) => {
    if (total <= 0) return null;
    const getPageNumbers = () => {
      if (total <= 9) return Array.from({ length: total }, (_, i) => i + 1);
      const pages: (number | "...")[] = [];
      const delta = 2,
        left = Math.max(2, page - delta),
        right = Math.min(total - 1, page + delta);
      pages.push(1);
      if (left > 2) pages.push("...");
      for (let i = left; i <= right; i++) pages.push(i);
      if (right < total - 1) pages.push("...");
      pages.push(total);
      return pages;
    };
    return (
      <div className="flex flex-wrap items-center justify-center gap-2 py-3 lg:py-4 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm flex-shrink-0 w-full mt-auto mb-4">
        <button
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page === 1}
          className={paginationBtnClass}
        >
          &larr; Previous
        </button>
        <div className="flex flex-wrap gap-1 mx-1 lg:mx-2">
          {getPageNumbers().map((p, idx) =>
            p === "..." ? (
              <span
                key={`ellipsis-${idx}`}
                className="w-5 h-5 lg:w-6 lg:h-6 flex items-center justify-center text-[9px] text-gray-400"
              >
                …
              </span>
            ) : (
              <button
                key={p}
                onClick={() => onPageChange(p as number)}
                className={pageNumClass(page === p)}
              >
                {p}
              </button>
            ),
          )}
        </div>
        <button
          onClick={() => onPageChange(Math.min(total, page + 1))}
          disabled={page === total}
          className={paginationBtnClass}
        >
          Next &rarr;
        </button>
        {showRestore && (
          <button
            onClick={onRestoreDefault}
            className="text-[10px] lg:text-[11px] font-bold text-[#c83b4c] ml-2 lg:ml-4 hover:underline"
          >
            Restore Default
          </button>
        )}
        {showClearSearch && (
          <button
            onClick={onClearSearch}
            className="text-[10px] lg:text-[11px] font-bold text-[#c83b4c] ml-2 lg:ml-4 hover:underline"
          >
            Show all
          </button>
        )}
      </div>
    );
  };

  return (
    <AdminsessionGuard>
      <div className="flex gap-4 lg:gap-6 h-full items-start overflow-y-auto overflow-x-auto pr-1 lg:pr-2 custom-scrollbar relative w-full">
        {/* Unified Action Loading Overlay */}
        <ActionLoading isOpen={isRestricting} message="Restricting User..." />
        <ActionLoading isOpen={isArchiving} message="Archiving User..." />
        <ActionLoading isOpen={isLifting} message="Lifting Restriction..." />
        <ActionLoading
          isOpen={isEndingSession}
          message="Ending User Sessions..."
        />

        {/* User Full Information Modal (Non-Editable Format) */}
        <UserInfoModal
          user={selectedUserForView}
          onClose={() => setSelectedUserForView(null)}
        />

        <style
          dangerouslySetInnerHTML={{
            __html: `
          .custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
          .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
          .custom-scrollbar::-webkit-scrollbar-thumb:vertical { background-color: ${isScrolling ? "#cbd5e1" : "transparent"}; border-radius: 10px; }
          .custom-scrollbar::-webkit-scrollbar-thumb:horizontal { background-color: #cbd5e1; border-radius: 10px; }
          .custom-scrollbar::-webkit-scrollbar-button { display: none; }
          .dark .custom-scrollbar::-webkit-scrollbar-thumb:vertical { background-color: ${isScrolling ? "#4b5563" : "transparent"}; }
          .dark .custom-scrollbar::-webkit-scrollbar-thumb:horizontal { background-color: #4b5563; }
          .no-scrollbar::-webkit-scrollbar { display: none; width: 0; height: 0; }
          .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        `,
          }}
        />

        {portalNode
          ? createPortal(
              <aside className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-700 rounded-2xl shadow-sm p-5 flex flex-col h-full max-h-full overflow-y-auto custom-scrollbar">
                <div className="flex items-center justify-between mb-4 flex-shrink-0">
                  <h2 className="text-lg font-bold text-gray-700 dark:text-gray-200">
                    Filter
                  </h2>
                </div>
                <p className="text-xs text-gray-400 dark:text-gray-500">
                  Filters are managed from the backend.
                </p>
              </aside>,
              portalNode,
            )
          : null}

        <RestrictWarning
          isOpen={modal.isOpen && modal.type === "restrict"}
          userEmail={modal.user?.email}
          onConfirm={handleConfirmAction}
          onCancel={closeModal}
        />
        <ArchivedWarning
          isOpen={modal.isOpen && modal.type === "archive"}
          userEmail={modal.user?.email}
          onConfirm={handleConfirmAction}
          onCancel={closeModal}
        />
        <LiftRestrictWarning
          isOpen={modal.isOpen && modal.type === "lift"}
          userEmail={modal.user?.email}
          onConfirm={handleConfirmAction}
          onCancel={closeModal}
        />
        <EndAllSessionWarning
          isOpen={modal.isOpen && modal.type === "end_sessions"}
          userEmail={modal.user?.email}
          onConfirm={handleConfirmAction}
          onCancel={closeModal}
        />

        {activeSortMenu && (
          <ClientPortal>
            <div
              className="fixed inset-0 z-[100] cursor-default"
              onMouseDown={(e) => {
                e.stopPropagation();
                setActiveSortMenu(null);
              }}
            />
            <div
              className="fixed z-[110] bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-600 py-1.5 flex flex-col animate-in fade-in zoom-in-95 duration-150 cursor-default min-w-[140px] sm:min-w-[150px]"
              style={{ top: activeSortMenu.top, left: activeSortMenu.left }}
            >
              {ALL_KNOWN_HEADERS.find((h) => h.k === activeSortMenu.key)?.t ===
                "text" && (
                <>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSortClick(activeSortMenu.key, "asc");
                    }}
                    className={`text-left px-4 py-2.5 text-[11px] font-bold transition-colors ${sortConfig.key === activeSortMenu.key && sortConfig.direction === "asc" ? "bg-red-50 dark:bg-red-900/20 text-[#c83b4c]" : "text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700"}`}
                  >
                    A - Z
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSortClick(activeSortMenu.key, "desc");
                    }}
                    className={`text-left px-4 py-2.5 text-[11px] font-bold transition-colors ${sortConfig.key === activeSortMenu.key && sortConfig.direction === "desc" ? "bg-red-50 dark:bg-red-900/20 text-[#c83b4c]" : "text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700"}`}
                  >
                    Z - A
                  </button>
                </>
              )}
              {ALL_KNOWN_HEADERS.find((h) => h.k === activeSortMenu.key)?.t ===
                "date" && (
                <>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSortClick(activeSortMenu.key, "desc");
                    }}
                    className={`text-left px-4 py-2.5 text-[11px] font-bold transition-colors ${sortConfig.key === activeSortMenu.key && sortConfig.direction === "desc" ? "bg-red-50 dark:bg-red-900/20 text-[#c83b4c]" : "text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700"}`}
                  >
                    Newest - Oldest
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSortClick(activeSortMenu.key, "asc");
                    }}
                    className={`text-left px-4 py-2.5 text-[11px] font-bold transition-colors ${sortConfig.key === activeSortMenu.key && sortConfig.direction === "asc" ? "bg-red-50 dark:bg-red-900/20 text-[#c83b4c]" : "text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700"}`}
                  >
                    Oldest - Newest
                  </button>
                </>
              )}
              {ALL_KNOWN_HEADERS.find((h) => h.k === activeSortMenu.key)?.t ===
                "status" && (
                <>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSortClick(activeSortMenu.key, "asc");
                    }}
                    className={`text-left px-4 py-2.5 text-[11px] font-bold transition-colors ${sortConfig.key === activeSortMenu.key && sortConfig.direction === "asc" ? "bg-red-50 dark:bg-red-900/20 text-[#c83b4c]" : "text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700"}`}
                  >
                    Active - Inactive
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSortClick(activeSortMenu.key, "desc");
                    }}
                    className={`text-left px-4 py-2.5 text-[11px] font-bold transition-colors ${sortConfig.key === activeSortMenu.key && sortConfig.direction === "desc" ? "bg-red-50 dark:bg-red-900/20 text-[#c83b4c]" : "text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700"}`}
                  >
                    Inactive - Active
                  </button>
                </>
              )}
            </div>
          </ClientPortal>
        )}

        {actionMenuState && (
          <ClientPortal>
            <div
              className="fixed inset-0 z-[100] cursor-default"
              onMouseDown={(e) => {
                e.stopPropagation();
                setActionMenuState(null);
              }}
            />
            <div
              className="fixed z-[110] bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-600 py-1 flex flex-col animate-in fade-in zoom-in-95 duration-150 cursor-default min-w-[140px] sm:min-w-[150px]"
              style={{
                left: actionMenuState.x,
                ...(actionMenuState.isUpwards
                  ? { bottom: window.innerHeight - actionMenuState.y }
                  : { top: actionMenuState.y }),
              }}
            >
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  const targetRow = actionMenuState.row;
                  setActionMenuState(null);
                  setSelectedUserForView(targetRow);
                }}
                className="flex items-center gap-2 w-full px-4 py-2.5 text-[11px] font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-[#c83b4c] transition-colors"
              >
                <Icons.Eye /> View Account
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setActionMenuState(null);
                  router.push(
                    `/support_desk?action=email&email=${encodeURIComponent(actionMenuState.row.email)}`,
                  );
                }}
                className="flex items-center gap-2 w-full px-4 py-2.5 text-[11px] font-bold text-gray-700 dark:text-gray-200 hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-blue-600 transition-colors"
              >
                <Icons.Mail /> Send Email
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setActionMenuState(null);
                  openModal("restrict", actionMenuState.row);
                }}
                className="flex items-center gap-2 w-full px-4 py-2.5 text-[11px] font-bold text-gray-700 dark:text-gray-200 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-[#c83b4c] transition-colors"
              >
                <Icons.Restrict /> Restrict User
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setActionMenuState(null);
                  openModal("end_sessions", actionMenuState.row);
                }}
                className="flex items-center gap-2 w-full px-4 py-2.5 text-[11px] font-bold text-gray-700 dark:text-gray-200 hover:bg-orange-50 dark:hover:bg-orange-900/20 hover:text-orange-600 transition-colors"
              >
                <Icons.LogOut /> End All Session
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setActionMenuState(null);
                  openModal("archive", actionMenuState.row);
                }}
                className="flex items-center gap-2 w-full px-4 py-2.5 text-[11px] font-bold text-gray-700 dark:text-gray-200 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-[#c83b4c] transition-colors"
              >
                <Icons.Archive /> Archive User
              </button>
            </div>
          </ClientPortal>
        )}

        <div className="flex-1 flex flex-col gap-4 lg:gap-5 w-full min-h-0">
          <div className="flex gap-3 w-full flex-shrink-0 items-center">
            <div className="relative flex-1">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none">
                <Icons.Search />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search User by name, username, email, or barangay"
                className="w-full pl-10 sm:pl-11 pr-4 py-3 sm:py-3.5 text-xs sm:text-sm border border-gray-100 dark:border-gray-700 rounded-2xl focus:outline-none focus:border-[#c83b4c] focus:ring-1 focus:ring-[#c83b4c] bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 shadow-sm"
              />
            </div>

            <button
              onClick={() => {
                setIsLoading(true);
                fetchUsers(false);
              }}
              className="p-3 sm:p-3.5 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-700 rounded-2xl text-gray-500 hover:text-[#c83b4c] dark:text-gray-400 dark:hover:text-[#c83b4c] hover:border-[#c83b4c] shadow-sm transition-all flex-shrink-0 flex items-center justify-center"
              title="Reload Users"
            >
              <Icons.Refresh />
            </button>
          </div>

          {fetchError && (
            <div className="flex items-center gap-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-2xl px-4 py-3">
              <Icons.AlertCircle />
              <div className="flex-1">
                <p className="text-xs font-bold text-red-700 dark:text-red-400">
                  {fetchError}
                </p>
              </div>
              <button
                onClick={() => fetchUsers(false)}
                className="text-[10px] font-bold text-[#c83b4c] hover:underline whitespace-nowrap"
              >
                Retry
              </button>
            </div>
          )}

          {view !== "active" && (
            <div className="flex flex-col lg:flex-row gap-4 lg:gap-5 items-stretch flex-shrink-0 w-full">
              <div className="flex gap-4 lg:gap-5 w-full lg:w-auto h-20 lg:h-24">
                <button
                  onClick={() => setView("all")}
                  className={`flex-1 lg:w-40 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all shadow-sm border ${view === "all" ? "bg-[#c83b4c] text-white border-[#c83b4c]" : "bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"}`}
                >
                  <Icons.Users />
                  <span className="text-xs sm:text-sm font-bold">
                    All Users
                  </span>
                </button>
                <button
                  onClick={() => setView("manage")}
                  className={`flex-1 lg:w-40 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all shadow-sm border ${view === "manage" ? "bg-[#c83b4c] text-white border-[#c83b4c]" : "bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 border-gray-100 dark:border-gray-700 hover:border-[#c83b4c] hover:bg-gray-50 dark:hover:bg-gray-800"}`}
                >
                  <Icons.PencilEdit />
                  <span className="text-xs sm:text-sm font-bold text-center">
                    Manage Account
                  </span>
                </button>
              </div>

              <div className="flex-1 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-700 rounded-2xl shadow-sm flex flex-col overflow-hidden min-h-[6rem] w-full">
                <div className="px-4 lg:px-5 py-2.5 flex items-center justify-between border-b border-gray-100 dark:border-gray-700">
                  <div className="flex items-center gap-2 lg:gap-2.5">
                    <div className="flex items-center gap-1.5 lg:gap-2 text-xs lg:text-sm font-bold text-gray-700 dark:text-gray-200">
                      Active users{" "}
                      <span className="relative flex h-2 lg:h-2.5 w-2 lg:w-2.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 lg:h-2.5 w-2 lg:w-2.5 bg-green-500"></span>
                      </span>
                    </div>
                    {isLoading && onlineUsers.length === 0 ? (
                      <div className="h-4 w-6 bg-gray-200 dark:bg-gray-700 rounded-full animate-pulse" />
                    ) : (
                      <span className="bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-[10px] font-bold px-2 py-0.5 rounded-full">
                        {onlineUsers.length}
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => setView("active")}
                    className="text-gray-400 hover:text-[#c83b4c] transition-colors"
                  >
                    <Icons.Expand />
                  </button>
                </div>
                <div className="overflow-x-auto w-full custom-scrollbar">
                  <table className="w-full text-left min-w-[320px]">
                    <thead>
                      <tr className="bg-[#f8c8cb] dark:bg-red-950/60">
                        <th className="px-4 lg:px-5 py-1 text-[10px] font-bold text-gray-700 dark:text-gray-200">
                          Email Address
                        </th>
                        <th className="px-4 lg:px-5 py-1 text-[10px] font-bold text-gray-700 dark:text-gray-200">
                          Barangay
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {isLoading && onlineUsers.length === 0 ? (
                        <>
                          {[1, 2].map((i) => (
                            <tr
                              key={i}
                              className="bg-white dark:bg-gray-900 animate-pulse"
                            >
                              <td className="px-4 lg:px-5 py-2">
                                <div className="h-3 w-3/4 bg-gray-200 dark:bg-gray-800 rounded"></div>
                              </td>
                              <td className="px-4 lg:px-5 py-2">
                                <div className="h-3 w-1/2 bg-gray-200 dark:bg-gray-800 rounded"></div>
                              </td>
                            </tr>
                          ))}
                        </>
                      ) : onlineUsers.length === 0 ? (
                        <tr>
                          <td
                            colSpan={2}
                            className="px-4 lg:px-5 py-2 text-[10px] text-gray-400"
                          >
                            No users currently online.
                          </td>
                        </tr>
                      ) : (
                        onlineUsers.slice(0, 2).map((u, i) => (
                          <tr
                            key={u.id || u.accountId || (u as any)._id || i}
                            className="bg-white dark:bg-gray-900"
                          >
                            <td className="px-4 lg:px-5 py-1.5 lg:py-1 text-[10px] lg:text-[11px] font-medium text-gray-600 dark:text-gray-300 truncate max-w-[180px] lg:max-w-none">
                              {u.email}
                            </td>
                            <td className="px-4 lg:px-5 py-1.5 lg:py-1 text-[10px] lg:text-[11px] font-medium text-gray-600 dark:text-gray-300">
                              {u.barangay}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {view === "active" && (
            <div className="flex flex-col mt-0 lg:mt-2 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm animate-in fade-in slide-in-from-bottom-2 duration-300 w-full">
              <div className="flex items-center justify-between p-4 lg:p-5 border-b border-gray-100 dark:border-gray-700 flex-shrink-0 flex-wrap gap-2">
                <div className="flex items-center gap-2 lg:gap-3">
                  <button
                    onClick={() => setView("all")}
                    className="text-gray-500 dark:text-gray-400 hover:text-[#c83b4c] transition-colors"
                  >
                    <Icons.ArrowLeft />
                  </button>
                  <h2 className="text-lg lg:text-xl font-bold text-gray-800 dark:text-gray-100">
                    Active Users
                  </h2>
                </div>
                <span className="bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-[9px] lg:text-[10px] font-bold px-2 py-0.5 rounded-full">
                  {filteredUsers.length} Result
                  {filteredUsers.length !== 1 && "s"}
                </span>
              </div>
              <div className="overflow-x-auto w-full custom-scrollbar bg-white dark:bg-gray-900 rounded-b-2xl">
                <table className="w-full text-left border-collapse min-w-[750px]">
                  <thead className={theadClass}>
                    <tr>
                      {HEADERS_ACTIVE.map((h) =>
                        renderHeaderCell(h.l, h.k, h.t),
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {isLoading && paginatedUsers.length === 0 ? (
                      <SkeletonRows cols={7} />
                    ) : paginatedUsers.length === 0 ? (
                      <tr>
                        <td colSpan={7} className={emptyTdClass}>
                          No active users found
                        </td>
                      </tr>
                    ) : (
                      paginatedUsers.map((row, idx) => (
                        <tr
                          key={
                            row.id || row.accountId || (row as any)._id || idx
                          }
                          className={`border-b border-gray-100 dark:border-gray-700/50 ${idx % 2 === 0 ? evenRowClass : oddRowClass}`}
                        >
                          <td className={`${tdClass} truncate max-w-[200px]`}>
                            {row.email}
                          </td>
                          <td className={tdClass}>{row.firstName}</td>
                          <td className={tdClass}>{row.middleName}</td>
                          <td className={tdClass}>{row.lastName}</td>
                          <td className={tdClass}>{row.barangay}</td>
                          <td className={tdClass}>{row.createdAt}</td>
                          <td className="px-2.5 lg:px-3.5 py-3 text-center whitespace-nowrap">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveSortMenu(null);
                                if (actionMenuState?.id === row.id) {
                                  setActionMenuState(null);
                                } else {
                                  const rect =
                                    e.currentTarget.getBoundingClientRect();
                                  const spaceBelow =
                                    window.innerHeight - rect.bottom;
                                  setActionMenuState({
                                    id: row.id,
                                    row,
                                    x: rect.right - 160,
                                    y:
                                      spaceBelow < 250
                                        ? rect.top - 4
                                        : rect.bottom + 4,
                                    isUpwards: spaceBelow < 250,
                                  });
                                }
                              }}
                              className="inline-flex items-center justify-center p-1.5 rounded-lg border transition-all text-gray-500 hover:text-[#c83b4c] hover:bg-red-50 dark:hover:bg-red-900/20 border-gray-200 dark:border-gray-700 hover:border-[#c83b4c]/30"
                              title="Actions"
                            >
                              <Icons.MoreHorizontal />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {view === "all" && (
            <div className="flex flex-col mt-0 lg:mt-2 w-full">
              <h2 className="text-lg lg:text-xl font-bold text-gray-800 dark:text-gray-100 mb-2 lg:mb-3 px-1">
                {isLoading && paginatedUsers.length === 0
                  ? "Loading…"
                  : `Result: ${filteredUsers.length}`}
              </h2>
              <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col w-full overflow-hidden">
                <div className="overflow-x-auto w-full custom-scrollbar bg-white dark:bg-gray-900 rounded-2xl">
                  <table className="w-full text-left border-collapse min-w-[1050px]">
                    <thead className={theadClass}>
                      <tr>
                        {HEADERS_ALL.map((h) =>
                          renderHeaderCell(h.l, h.k, h.t),
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {isLoading && paginatedUsers.length === 0 ? (
                        <SkeletonRows cols={10} />
                      ) : paginatedUsers.length === 0 ? (
                        <tr>
                          <td colSpan={10} className={emptyTdClass}>
                            No results found
                          </td>
                        </tr>
                      ) : (
                        paginatedUsers.map((row, idx) => {
                          const isActionable =
                            row.status !== "Restricted" &&
                            row.status !== "Archived";
                          return (
                            <tr
                              key={
                                row.id ||
                                row.accountId ||
                                (row as any)._id ||
                                idx
                              }
                              className={`border-b border-gray-100 dark:border-gray-700/50 transition-colors ${actionMenuState?.id === row.id ? hoverRowClass : idx % 2 === 0 ? evenRowClass : oddRowClass}`}
                            >
                              <td
                                className={`${tdClass} truncate max-w-[180px] xl:max-w-[220px]`}
                                title={row.email}
                              >
                                {row.email}
                              </td>
                              <td
                                className={`${tdClass} whitespace-nowrap truncate max-w-[110px]`}
                              >
                                {row.firstName}
                              </td>
                              <td className={`${tdClass} whitespace-nowrap`}>
                                {row.middleName}
                              </td>
                              <td
                                className={`${tdClass} whitespace-nowrap truncate max-w-[110px]`}
                              >
                                {row.lastName}
                              </td>
                              <td className={`${tdClass} whitespace-nowrap`}>
                                {row.birthdate}
                              </td>
                              <td
                                className={`${tdClass} whitespace-nowrap truncate max-w-[110px]`}
                              >
                                {row.barangay}
                              </td>
                              <td className="px-2.5 lg:px-3.5 py-3 lg:py-3.5 whitespace-nowrap">
                                <StatusBadge status={row.status} />
                              </td>
                              <td className="px-2.5 lg:px-3.5 py-3 lg:py-3.5 text-[10px] xl:text-[11px] font-medium whitespace-nowrap">
                                {row.isOnline ? (
                                  <span className="text-green-600 font-bold">
                                    Active
                                  </span>
                                ) : (
                                  <span className="text-gray-600 dark:text-gray-300">
                                    {row.lastActive}
                                  </span>
                                )}
                              </td>
                              <td className={`${tdClass} whitespace-nowrap`}>
                                {row.createdAt}
                              </td>
                              <td className="px-2.5 lg:px-3.5 py-3 lg:py-3.5 text-center whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setActiveSortMenu(null);
                                    if (!isActionable) return;
                                    if (actionMenuState?.id === row.id) {
                                      setActionMenuState(null);
                                    } else {
                                      const rect =
                                        e.currentTarget.getBoundingClientRect();
                                      const spaceBelow =
                                        window.innerHeight - rect.bottom;
                                      setActionMenuState({
                                        id: row.id,
                                        row,
                                        x: rect.right - 160,
                                        y:
                                          spaceBelow < 250
                                            ? rect.top - 4
                                            : rect.bottom + 4,
                                        isUpwards: spaceBelow < 250,
                                      });
                                    }
                                  }}
                                  disabled={!isActionable}
                                  className={`inline-flex items-center justify-center p-1.5 rounded-lg border transition-all ${
                                    isActionable
                                      ? "text-gray-500 hover:text-[#c83b4c] hover:bg-red-50 dark:hover:bg-red-900/20 border-gray-200 dark:border-gray-700 hover:border-[#c83b4c]/30"
                                      : "text-gray-300 dark:text-gray-600 border-transparent cursor-not-allowed opacity-50"
                                  }`}
                                  title="Actions"
                                >
                                  <Icons.MoreHorizontal />
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {view === "manage" && (
            <div className="flex flex-col mt-0 lg:mt-2 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm animate-in fade-in duration-300 w-full overflow-hidden">
              <div className="flex border-b border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 flex-shrink-0 rounded-t-2xl">
                <button
                  onClick={() => setTab("restricted")}
                  className={`flex-1 flex items-center justify-center gap-1.5 lg:gap-2 py-3 lg:py-4 text-xs lg:text-sm font-bold transition-all rounded-tl-2xl ${tab === "restricted" ? "bg-white dark:bg-gray-900 text-[#c83b4c] border-t-4 border-t-[#c83b4c]" : "text-gray-500 dark:text-gray-400 border-t-4 border-t-transparent hover:bg-gray-200 dark:hover:bg-gray-700"}`}
                >
                  <Icons.Restrict /> Restricted{" "}
                  <span
                    className={`px-2 py-0.5 rounded-full text-[9px] lg:text-[11px] border ${tab === "restricted" ? "border-[#c83b4c]" : "border-gray-300 dark:border-gray-600"}`}
                  >
                    {restrictedUsers.length}
                  </span>
                </button>
                <button
                  onClick={() => setTab("archived")}
                  className={`flex-1 flex items-center justify-center gap-1.5 lg:gap-2 py-3 lg:py-4 text-xs lg:text-sm font-bold transition-all rounded-tr-2xl ${tab === "archived" ? "bg-white dark:bg-gray-900 text-[#c83b4c] border-t-4 border-t-[#c83b4c]" : "text-gray-500 dark:text-gray-400 border-t-4 border-t-transparent hover:bg-gray-200 dark:hover:bg-gray-700"}`}
                >
                  <Icons.Archive /> Archived{" "}
                  <span
                    className={`px-2 py-0.5 rounded-full text-[9px] lg:text-[11px] border ${tab === "archived" ? "border-[#c83b4c]" : "border-gray-300 dark:border-gray-600"}`}
                  >
                    {archivedUsers.length}
                  </span>
                </button>
              </div>

              <div className="flex flex-col bg-white dark:bg-gray-900 rounded-b-2xl">
                <div className="p-3 lg:p-4 flex-shrink-0">
                  <p className="text-[9px] lg:text-[10px] text-gray-400 dark:text-gray-500 font-medium tracking-wide uppercase">
                    {tab === "restricted"
                      ? "Accounts that have been restricted due to violations."
                      : "Accounts that have been deactivated or moved to archive."}
                  </p>
                </div>
                <div className="overflow-x-auto w-full custom-scrollbar bg-white dark:bg-gray-900 rounded-b-2xl">
                  {tab === "restricted" ? (
                    <table className="w-full text-left border-collapse min-w-[900px]">
                      <thead className={theadClass}>
                        <tr>
                          {HEADERS_RESTRICTED.map((h) =>
                            renderHeaderCell(h.l, h.k, h.t),
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {isLoading && paginatedRestricted.length === 0 ? (
                          <SkeletonRows cols={7} />
                        ) : paginatedRestricted.length === 0 ? (
                          <tr>
                            <td colSpan={7} className={emptyTdClass}>
                              No restricted accounts found
                            </td>
                          </tr>
                        ) : (
                          paginatedRestricted.map((u, i) => (
                            <tr
                              key={u.id || u.accountId || (u as any)._id || i}
                              className={`border-b border-gray-100 dark:border-gray-700/50 ${i % 2 === 0 ? evenRowClass : oddRowClass}`}
                            >
                              <td
                                className={`${tdClass} truncate max-w-[180px]`}
                                title={u.email}
                              >
                                {u.email}
                              </td>
                              <td className={tdClass}>{u.firstName}</td>
                              <td className={tdClass}>{u.middleName}</td>
                              <td className={tdClass}>{u.lastName}</td>
                              <td className={tdClass}>{u.barangay}</td>
                              <td className={tdClass}>{u.reason || "—"}</td>
                              <td className="px-2.5 lg:px-3.5 py-3 lg:py-3.5 flex items-center justify-center gap-1.5 whitespace-nowrap">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedUserForView(u);
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[9px] lg:text-[10px] font-bold rounded-full border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:border-[#c83b4c] hover:text-[#c83b4c] transition-colors"
                                >
                                  <Icons.Eye />
                                  View
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openModal("lift", u);
                                  }}
                                  className="px-3 py-1.5 text-[9px] lg:text-[10px] font-bold rounded-full border border-green-500 text-green-600 bg-white dark:bg-transparent hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors"
                                >
                                  Lift Restriction
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openModal("archive", u);
                                  }}
                                  className="px-3 py-1.5 text-[9px] lg:text-[10px] font-bold rounded-full border border-[#c83b4c] text-[#c83b4c] bg-white dark:bg-transparent hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                                >
                                  Archive
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  ) : (
                    <table className="w-full text-left border-collapse min-w-[500px]">
                      <thead className={theadClass}>
                        <tr>
                          {HEADERS_ARCHIVED.map((h) =>
                            renderHeaderCell(h.l, h.k, h.t),
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {isLoading && paginatedArchived.length === 0 ? (
                          <SkeletonRows cols={2} />
                        ) : paginatedArchived.length === 0 ? (
                          <tr>
                            <td colSpan={2} className={emptyTdClass}>
                              No archived accounts found
                            </td>
                          </tr>
                        ) : (
                          paginatedArchived.map((u, i) => (
                            <tr
                              key={u.id || u.accountId || (u as any)._id || i}
                              className={`border-b border-gray-100 dark:border-gray-700/50 ${i % 2 === 0 ? evenRowClass : oddRowClass}`}
                            >
                              <td
                                className={`${tdClass} break-all max-w-[600px]`}
                              >
                                {u.email}
                              </td>
                              <td className={`${tdClass} whitespace-nowrap`}>
                                {u.deletedAt}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  )}
                </div>

                {totalManagePages > 0 && (
                  <div className="flex flex-wrap items-center justify-center gap-2 py-3 lg:py-4 bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-700 flex-shrink-0">
                    <button
                      onClick={() => setManagePage((p) => Math.max(1, p - 1))}
                      disabled={managePage === 1}
                      className={paginationBtnClass}
                    >
                      &larr; Previous
                    </button>
                    <div className="flex flex-wrap gap-1 mx-1 lg:mx-2">
                      {Array.from(
                        { length: totalManagePages },
                        (_, i) => i + 1,
                      ).map((page) => (
                        <button
                          key={page}
                          onClick={() => setManagePage(page)}
                          className={pageNumClass(page === managePage)}
                        >
                          {page}
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={() =>
                        setManagePage((p) => Math.min(totalManagePages, p + 1))
                      }
                      disabled={managePage === totalManagePages}
                      className={paginationBtnClass}
                    >
                      Next &rarr;
                    </button>
                    {searchQuery !== "" && (
                      <button
                        onClick={() => {
                          setSearchQuery("");
                          setManagePage(1);
                        }}
                        className="text-[10px] lg:text-[11px] font-bold text-[#c83b4c] ml-2 lg:ml-4 hover:underline"
                      >
                        Show all
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {(view === "all" || view === "active") && totalPages > 0 && (
            <PaginationBar
              page={currentPage}
              total={totalPages}
              onPageChange={(p: number) => setCurrentPage(p)}
              showRestore={
                sortConfig.key !== "createdAt" ||
                sortConfig.direction !== "desc"
              }
              onRestoreDefault={() => handleSortClick("createdAt", "desc")}
              showClearSearch={searchQuery !== ""}
              onClearSearch={() => {
                setSearchQuery("");
                setCurrentPage(1);
              }}
            />
          )}
        </div>
      </div>
    </AdminsessionGuard>
  );
}
