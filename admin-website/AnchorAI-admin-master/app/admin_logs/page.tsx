"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import AdminSessionGuard from "@/components/AdminSessionGuard";
import { io } from "socket.io-client";

// ── Constants ──────────────────────────────────────────────────────────────
const API_URL = "https://mrkbcn04-anchorai-backend.hf.space";
const HF_API_TOKEN = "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";
const ITEMS_PER_PAGE = 10;

// ── Role Helpers ───────────────────────────────────────────────────────────
const isSuperAdminRole = (pos = "") => {
  const lower = String(pos).toLowerCase().trim();
  const stripped = lower.replace(/[^a-z]/g, "");
  return (
    stripped.includes("superadmin") ||
    (lower.includes("super") && lower.includes("admin"))
  );
};

const isSuperAdminLogEntry = (log: AdminLogData) => {
  if (isSuperAdminRole(log.position)) return true;
  if (/-su$/i.test(String(log.accountId || "").trim())) return true;
  if (/-su$/i.test(String(log.userName || log.username || "").trim()))
    return true;
  return false;
};

const getStoredAdminInfo = () => {
  if (typeof window === "undefined") {
    return { accountId: "", userName: "", position: "" };
  }

  try {
    const candidateKeys = [
      "admin",
      "adminData",
      "adminUser",
      "adminSession",
      "user",
      "session",
    ];

    for (const key of candidateKeys) {
      const raw = localStorage.getItem(key) || sessionStorage.getItem(key);
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          const obj = parsed?.admin || parsed?.user || parsed;
          if (obj && (obj.position || obj.userName || obj.accountId)) {
            return {
              accountId: String(obj.accountId || ""),
              userName: String(obj.userName || obj.username || ""),
              position: String(obj.position || obj.role || ""),
            };
          }
        } catch {
          // Ignore non-JSON values
        }
      }
    }

    const directPos =
      localStorage.getItem("adminPosition") ||
      localStorage.getItem("position") ||
      sessionStorage.getItem("adminPosition") ||
      sessionStorage.getItem("position");
    const directAcc =
      localStorage.getItem("adminAccountId") ||
      localStorage.getItem("accountId") ||
      sessionStorage.getItem("adminAccountId") ||
      sessionStorage.getItem("accountId");
    const directUser =
      localStorage.getItem("adminUserName") ||
      localStorage.getItem("userName") ||
      sessionStorage.getItem("adminUserName") ||
      sessionStorage.getItem("userName");

    if (directPos || directAcc || directUser) {
      return {
        accountId: directAcc || "",
        userName: directUser || "",
        position: directPos || "",
      };
    }

    // Fallback scan across storage keys for any stored admin object
    for (const storage of [localStorage, sessionStorage]) {
      for (let i = 0; i < storage.length; i++) {
        const k = storage.key(i);
        if (!k) continue;
        const val = storage.getItem(k);
        if (val && val.startsWith("{")) {
          try {
            const parsed = JSON.parse(val);
            const obj = parsed?.admin || parsed;
            if (
              obj &&
              typeof obj === "object" &&
              obj.position &&
              (obj.userName || obj.accountId)
            ) {
              return {
                accountId: String(obj.accountId || ""),
                userName: String(obj.userName || ""),
                position: String(obj.position || ""),
              };
            }
          } catch {
            // Ignore parse errors
          }
        }
      }
    }
  } catch (err) {
    console.error("Failed to read admin session info:", err);
  }

  return { accountId: "", userName: "", position: "" };
};

// ── Icons ──────────────────────────────────────────────────────────────────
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
  AlertCircle: () => (
    <svg
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
      className="w-5 h-5 text-red-500"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  ),
  Spinner: () => (
    <svg
      className="animate-spin w-5 h-5 text-[#c83b4c]"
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
  ),
};

interface AdminLogData {
  _id: string;
  accountId: string;
  userName: string;
  username?: string;
  position: string;
  logs: string;
  createdAt: string;
}

export default function AdminLogsPage() {
  const [logs, setLogs] = useState<AdminLogData[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalRecords, setTotalRecords] = useState(0);

  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [searchDate, setSearchDate] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [isScrolling, setIsScrolling] = useState(true);

  // Refs for socket callbacks to avoid stale closures
  const currentPageRef = useRef(currentPage);
  const searchRef = useRef(debouncedSearch);
  const dateRef = useRef(searchDate);

  useEffect(() => {
    currentPageRef.current = currentPage;
  }, [currentPage]);
  useEffect(() => {
    searchRef.current = debouncedSearch;
  }, [debouncedSearch]);
  useEffect(() => {
    dateRef.current = searchDate;
  }, [searchDate]);

  // ── Debounce Search Input ──
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch((prev) => {
        if (prev !== searchQuery) {
          setCurrentPage(1);
        }
        return searchQuery;
      });
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // ── Format Date for Display (MM/DD/YYYY) ──
  const formatDisplayDate = (isoString: string) => {
    if (!isoString) return "—";
    const date = new Date(isoString);
    return date.toLocaleDateString("en-US", {
      month: "2-digit",
      day: "2-digit",
      year: "numeric",
    });
  };

  // ── Fetch Logic (Direct to Server with Role Verification) ──
  const fetchLogs = useCallback(
    async (page: number, search: string, date: string, showLoader = true) => {
      if (showLoader) setIsLoading(true);
      setFetchError(null);

      try {
        const viewer = getStoredAdminInfo();
        const viewerIsSuperAdmin =
          isSuperAdminRole(viewer.position) ||
          /-su$/i.test(viewer.accountId) ||
          /-su$/i.test(viewer.userName);

        let url = `${API_URL}/api/admin/logs?page=${page}&limit=${ITEMS_PER_PAGE}`;

        // Attach viewer identity so backend enforces Super Admin log visibility rules
        if (viewer.accountId) {
          url += `&viewerAccountId=${encodeURIComponent(viewer.accountId)}`;
        }
        if (viewer.userName) {
          url += `&viewerUserName=${encodeURIComponent(viewer.userName)}`;
        }
        if (viewer.position) {
          url += `&viewerPosition=${encodeURIComponent(viewer.position)}`;
        }

        // Convert YYYY-MM-DD from the native date picker to MM/DD/YYYY
        let formattedDateQuery = "";
        if (date) {
          const [year, month, day] = date.split("-");
          formattedDateQuery = `${month}/${day}/${year}`;
        }

        let finalSearch = search;
        if (formattedDateQuery && !finalSearch.includes(formattedDateQuery)) {
          finalSearch = finalSearch
            ? `${finalSearch} ${formattedDateQuery}`
            : formattedDateQuery;
        }

        if (finalSearch) {
          url += `&search=${encodeURIComponent(finalSearch)}`;
        }

        if (date) {
          url += `&date=${encodeURIComponent(date)}`;
        }

        const res = await fetch(url, {
          headers: {
            Authorization: `Bearer ${HF_API_TOKEN}`,
            "Content-Type": "application/json",
          },
        });

        if (!res.ok) throw new Error(`Server error: ${res.status}`);
        const data = await res.json();

        const incomingLogs: AdminLogData[] = Array.isArray(data.logs)
          ? data.logs
          : [];

        // Client-side guard: filter out Super Admin logs if viewer is a regular admin
        const visibleLogs = viewerIsSuperAdmin
          ? incomingLogs
          : incomingLogs.filter((log) => !isSuperAdminLogEntry(log));

        setLogs(visibleLogs);
        setTotalPages(data.totalPages || 0);
        setTotalRecords(data.totalLogs || 0);
      } catch (err: any) {
        if (showLoader) setFetchError(err.message || "Failed to load logs.");
        console.error("Log fetch failed:", err);
      } finally {
        if (showLoader) setIsLoading(false);
      }
    },
    [],
  );

  // ── Trigger fetch when page, search, or date changes ──
  useEffect(() => {
    fetchLogs(currentPage, debouncedSearch, searchDate);
  }, [currentPage, debouncedSearch, searchDate, fetchLogs]);

  // ── ⚡ 100% WEBSOCKET DRIVEN LOGIC ⚡ ──
  useEffect(() => {
    const socket = io(API_URL, {
      auth: { token: HF_API_TOKEN },
      extraHeaders: { Authorization: `Bearer ${HF_API_TOKEN}` },
    });

    socket.on("connect", () => {
      socket.emit("join_admin_room");
    });

    const syncLogs = () => {
      console.log(
        "⚡ [SOCKET - LOGS] Admin action detected! Syncing logs directly from server...",
      );
      fetchLogs(
        currentPageRef.current,
        searchRef.current,
        dateRef.current,
        false,
      );
    };

    socket.on("app_status_update", syncLogs);
    socket.on("new_advisory_published", syncLogs);
    socket.on("new_feedback_submitted", syncLogs);
    socket.on("user_restricted", syncLogs);
    socket.on("apphome_updated", syncLogs);

    return () => {
      socket.disconnect();
    };
  }, [fetchLogs]);

  // ── Scrollbar Magic ──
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

  // ── Table Styling Constants ──
  const tdClass =
    "px-4 lg:px-5 py-3 lg:py-4 text-[10px] lg:text-[11px] font-medium text-gray-600 dark:text-gray-300";
  const evenRowClass = "bg-white dark:bg-gray-900";
  const oddRowClass = "bg-gray-50 dark:bg-gray-800/50";
  const emptyTdClass =
    "px-5 py-12 text-center text-xs lg:text-sm text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800";
  const theadClass = "bg-[#f8c8cb] dark:bg-red-950/60";
  const paginationBtnClass =
    "text-[10px] lg:text-[11px] font-bold text-[#c83b4c] disabled:opacity-40 transition-opacity px-2";
  const pageNumClass = (active: boolean) =>
    `w-5 h-5 lg:w-6 lg:h-6 rounded text-[9px] lg:text-[11px] font-bold transition-colors ${active ? "bg-[#c83b4c] text-white shadow-sm" : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"}`;

  const SkeletonRows = () => (
    <>
      {Array.from({ length: ITEMS_PER_PAGE }).map((_, i) => (
        <tr key={i} className={i % 2 === 0 ? evenRowClass : oddRowClass}>
          {Array.from({ length: 5 }).map((_, j) => (
            <td key={j} className="px-4 lg:px-5 py-3 lg:py-4">
              <div
                className="h-3 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"
                style={{ width: `${40 + ((j * 20) % 40)}%` }}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );

  return (
    <AdminSessionGuard>
      <div className="flex gap-4 lg:gap-6 h-full items-start overflow-y-auto pr-1 lg:pr-2 custom-scrollbar relative w-full">
        <style
          dangerouslySetInnerHTML={{
            __html: `
            .custom-scrollbar::-webkit-scrollbar, .table-scrollbar::-webkit-scrollbar { width: 5px; height: 5px; }
            .custom-scrollbar::-webkit-scrollbar-track, .table-scrollbar::-webkit-scrollbar-track { background: transparent; }
            .custom-scrollbar::-webkit-scrollbar-thumb:vertical, .table-scrollbar::-webkit-scrollbar-thumb:vertical {
              background-color: ${isScrolling ? "#cbd5e1" : "transparent"}; border-radius: 10px;
            }
            .custom-scrollbar::-webkit-scrollbar-thumb:horizontal, .table-scrollbar::-webkit-scrollbar-thumb:horizontal {
              background-color: #cbd5e1; border-radius: 10px;
            }
            .custom-scrollbar::-webkit-scrollbar-button, .table-scrollbar::-webkit-scrollbar-button { display: none; }
            .dark ::-webkit-scrollbar-thumb:vertical, .dark .custom-scrollbar::-webkit-scrollbar-thumb {
              background-color: ${isScrolling ? "#4b5563" : "transparent"};
            }
            .dark ::-webkit-scrollbar-thumb:horizontal, .dark .custom-scrollbar::-webkit-scrollbar-thumb {
              background-color: ${isScrolling ? "#4b5563" : "transparent"};
            }
          `,
          }}
        />

        <div className="flex-1 flex flex-col gap-4 lg:gap-5 w-full min-h-0">
          {/* Top Bar with Search and Date Filter */}
          <div className="flex flex-col sm:flex-row gap-3 w-full flex-shrink-0">
            <div className="relative w-full sm:flex-1">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none">
                <Icons.Search />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search logs by ID, username, position, action, or date (08/01/2026)"
                className="w-full pl-10 sm:pl-11 pr-4 py-3 sm:py-3.5 text-xs sm:text-sm border border-gray-100 dark:border-gray-700 rounded-2xl focus:outline-none focus:border-[#c83b4c] focus:ring-1 focus:ring-[#c83b4c] bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 shadow-sm"
              />
            </div>

            {/* ── Date Picker Filter ── */}
            <div className="relative w-full sm:w-48">
              <input
                type="date"
                value={searchDate}
                onChange={(e) => {
                  setSearchDate(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full px-4 py-3 sm:py-3.5 text-xs sm:text-sm border border-gray-100 dark:border-gray-700 rounded-2xl focus:outline-none focus:border-[#c83b4c] focus:ring-1 focus:ring-[#c83b4c] bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 shadow-sm"
                title="Filter by Date"
              />
            </div>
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
                onClick={() =>
                  fetchLogs(currentPage, debouncedSearch, searchDate, true)
                }
                className="text-[10px] font-bold text-[#c83b4c] hover:underline whitespace-nowrap"
              >
                Retry
              </button>
            </div>
          )}

          {/* Table Area */}
          <div className="flex flex-col mt-0 lg:mt-2 w-full">
            <div className="flex items-center justify-between mb-2 lg:mb-3 px-1">
              <h2 className="text-lg lg:text-xl font-bold text-gray-800 dark:text-gray-100">
                {isLoading
                  ? "Loading Logs..."
                  : `Total Records: ${totalRecords}`}
              </h2>
              {isLoading && <Icons.Spinner />}
            </div>

            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col w-full">
              <div className="overflow-x-auto w-full table-scrollbar bg-white dark:bg-gray-900 rounded-2xl">
                <table className="w-full text-left border-collapse min-w-[900px]">
                  <thead className={theadClass}>
                    <tr>
                      <th className="px-4 lg:px-5 py-3 text-[10px] sm:text-[11px] font-bold text-gray-800 dark:text-gray-200 whitespace-nowrap">
                        Account ID
                      </th>
                      <th className="px-4 lg:px-5 py-3 text-[10px] sm:text-[11px] font-bold text-gray-800 dark:text-gray-200 whitespace-nowrap">
                        Username
                      </th>
                      <th className="px-4 lg:px-5 py-3 text-[10px] sm:text-[11px] font-bold text-gray-800 dark:text-gray-200 whitespace-nowrap">
                        Position
                      </th>
                      <th className="px-4 lg:px-5 py-3 text-[10px] sm:text-[11px] font-bold text-gray-800 dark:text-gray-200 whitespace-nowrap">
                        Date
                      </th>
                      <th className="px-4 lg:px-5 py-3 text-[10px] sm:text-[11px] font-bold text-gray-800 dark:text-gray-200 whitespace-nowrap">
                        Log Detail
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoading && logs.length === 0 ? (
                      <SkeletonRows />
                    ) : logs.length === 0 ? (
                      <tr>
                        <td colSpan={5} className={emptyTdClass}>
                          No log records found
                        </td>
                      </tr>
                    ) : (
                      logs.map((log, idx) => (
                        <tr
                          key={log._id}
                          className={`border-b border-gray-100 dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-800/80 transition-colors ${idx % 2 === 0 ? evenRowClass : oddRowClass}`}
                        >
                          <td
                            className={`${tdClass} font-mono text-[9px] lg:text-[10px]`}
                          >
                            {log.accountId || "—"}
                          </td>
                          <td
                            className={`${tdClass} whitespace-nowrap font-bold text-gray-700 dark:text-gray-200`}
                          >
                            {log.userName || log.username || "—"}
                          </td>
                          <td className={`${tdClass} whitespace-nowrap`}>
                            <span className="bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 px-2 py-1 rounded text-[9px] font-bold uppercase tracking-wider">
                              {log.position || "Admin"}
                            </span>
                          </td>
                          <td className={`${tdClass} whitespace-nowrap`}>
                            {formatDisplayDate(log.createdAt)}
                          </td>
                          <td
                            className={`${tdClass} max-w-[300px] truncate cursor-help`}
                            title={log.logs}
                          >
                            {log.logs}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Pagination */}
          {!isLoading && totalPages > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-2 py-3 lg:py-4 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm flex-shrink-0 w-full mt-auto mb-4">
              <button
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className={paginationBtnClass}
              >
                &larr; Previous
              </button>

              <div className="flex flex-wrap gap-1 mx-1 lg:mx-2">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (p) => {
                    if (
                      totalPages > 7 &&
                      p > 2 &&
                      p < totalPages - 1 &&
                      Math.abs(p - currentPage) > 1
                    ) {
                      if (p === 3 || p === totalPages - 2)
                        return (
                          <span key={p} className="text-gray-400">
                            ...
                          </span>
                        );
                      return null;
                    }
                    return (
                      <button
                        key={p}
                        onClick={() => setCurrentPage(p)}
                        className={pageNumClass(currentPage === p)}
                      >
                        {p}
                      </button>
                    );
                  },
                )}
              </div>

              <button
                onClick={() =>
                  setCurrentPage(Math.min(totalPages, currentPage + 1))
                }
                disabled={currentPage === totalPages}
                className={paginationBtnClass}
              >
                Next &rarr;
              </button>
            </div>
          )}
        </div>
      </div>
    </AdminSessionGuard>
  );
}
