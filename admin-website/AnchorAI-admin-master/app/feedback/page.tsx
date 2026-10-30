"use client";

import { useState, useEffect, useCallback, useRef, Suspense } from "react";
import { createPortal } from "react-dom";
import { useSearchParams, useRouter } from "next/navigation";
import FullFeedback from "../../components/FullFeedback";
import ReplyFeedback from "../../components/ReplyFeedback";
import ReplyFeedbackSuccess from "../../components/ReplyFeedbackSuccess";
import ArchiveFeedback from "../../components/DeleteFeedback";
import ArchiveFeedbackSuccess from "../../components/DeleteFeedbackSuccess";
import AdminSessionGuard from "@/components/AdminSessionGuard";
import { io } from "socket.io-client";

const API_URL = "https://mrkbcn04-anchorai-backend.hf.space";
const HF_API_TOKEN = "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";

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
  Menu: () => (
    <svg
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
      className="w-5 h-5"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4 6h16M4 12h16M4 18h16"
      />
    </svg>
  ),
  Hourglass: () => (
    <svg
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
      className="w-5 h-5"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4 4h16v4l-6 6 6 6v4H4v-4l6-6-6-6V4z"
      />
    </svg>
  ),
  CheckCircle: () => (
    <svg
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
      className="w-5 h-5"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  ),
  Archive: () => (
    <svg
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
      className="w-5 h-5"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"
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
};

function ClientPortal({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return createPortal(children, document.body);
}

const filterTypes = [
  "All",
  "Bug Report",
  "Feature Request",
  "Complaint",
  "Question",
  "Compliment",
  "System Issue",
];

const ITEMS_PER_PAGE = 7;
type ColType = "text" | "date" | "status" | "none";
const HEADERS = [
  { l: "Email Address", k: "email", t: "text" as ColType },
  { l: "Name", k: "name", t: "text" as ColType },
  { l: "Barangay", k: "barangay", t: "text" as ColType },
  { l: "Type", k: "type", t: "none" as ColType },
  { l: "Date", k: "date", t: "date" as ColType },
  { l: "Status", k: "status", t: "status" as ColType },
  { l: "Action", k: "action", t: "none" as ColType },
];

function formatFeedbackRecord(f: any) {
  return {
    ...f,
    name:
      f.firstName !== "Unknown" && f.firstName
        ? `${f.firstName} ${f.lastName}`
        : "Unknown User",
    status: f.status
      ? f.status.charAt(0).toUpperCase() + f.status.slice(1).toLowerCase()
      : "Pending",
  };
}

// Calculate precise days and hours left until 7 days auto-archive triggers
function getTimeUntilArchive(updatedAtStr: string) {
  if (!updatedAtStr) return "7d 0h";

  const updatedDate = new Date(updatedAtStr);
  const now = new Date();

  // Target archive date is exactly 7 days after the last update
  const targetArchiveDate = new Date(
    updatedDate.getTime() + 7 * 24 * 60 * 60 * 1000,
  );

  const diffTime = targetArchiveDate.getTime() - now.getTime();

  if (diffTime <= 0) return "0d 0h";

  const days = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  const hours = Math.floor(
    (diffTime % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60),
  );

  // Conditionally format the string based on remaining time
  if (days === 0) return `${hours}h`;
  return `${days}d ${hours}h`;
}

function FeedbackContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [feedbacks, setFeedbacks] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [summaryCounts, setSummaryCounts] = useState({
    total: 0,
    pending: 0,
    acknowledged: 0,
    archived: 0,
  });
  const [totalPages, setTotalPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [activeCard, setActiveCard] = useState<0 | 1 | 2 | 3>(0);
  const [activeType, setActiveType] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [viewModal, setViewModal] = useState<{
    isOpen: boolean;
    feedback: any;
  }>({ isOpen: false, feedback: null });
  const [replyModal, setReplyModal] = useState<{
    isOpen: boolean;
    feedback: any;
  }>({ isOpen: false, feedback: null });
  const [archiveModal, setArchiveModal] = useState<{
    isOpen: boolean;
    feedback: any;
  }>({ isOpen: false, feedback: null });

  const [isLoadingOpen, setIsLoadingOpen] = useState(false);
  const [isSuccessOpen, setIsSuccessOpen] = useState(false);
  const [isArchiveLoadingOpen, setIsArchiveLoadingOpen] = useState(false);
  const [isArchiveSuccessOpen, setIsArchiveSuccessOpen] = useState(false);

  const [sortConfig, setSortConfig] = useState<{
    key: string;
    direction: "asc" | "desc";
  }>({ key: "date", direction: "desc" });
  const [activeSortMenu, setActiveSortMenu] = useState<{
    key: string;
    top: number;
    left: number;
  } | null>(null);
  const [isScrolling, setIsScrolling] = useState(true);

  const pageRef = useRef(currentPage);
  const searchRef = useRef(debouncedSearch);
  const cardRef = useRef(activeCard);
  const typeRef = useRef(activeType);
  const sortRef = useRef(sortConfig);

  useEffect(() => {
    pageRef.current = currentPage;
  }, [currentPage]);
  useEffect(() => {
    searchRef.current = debouncedSearch;
  }, [debouncedSearch]);
  useEffect(() => {
    cardRef.current = activeCard;
  }, [activeCard]);
  useEffect(() => {
    typeRef.current = activeType;
  }, [activeType]);
  useEffect(() => {
    sortRef.current = sortConfig;
  }, [sortConfig]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch((prev) => {
        if (prev !== searchQuery) setCurrentPage(1);
        return searchQuery;
      });
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeCard, activeType]);

  const fetchFeedbacks = useCallback(
    async (
      page: number,
      search: string,
      card: number,
      type: string,
      sort: any,
      silent = false,
    ) => {
      if (!silent) setIsLoading(true);
      try {
        let statusParam = "All";
        if (card === 1) statusParam = "Pending";
        if (card === 2) statusParam = "Acknowledged";
        if (card === 3) statusParam = "Archived";

        let url = `${API_URL}/api/admin/feedbacks?page=${page}&limit=${ITEMS_PER_PAGE}`;
        if (search) url += `&search=${encodeURIComponent(search)}`;
        if (statusParam !== "All") url += `&status=${statusParam}`;
        if (type !== "All") url += `&type=${encodeURIComponent(type)}`;
        if (sort) url += `&sortBy=${sort.key}&sortDirection=${sort.direction}`;

        const res = await fetch(url, {
          headers: {
            Authorization: `Bearer ${HF_API_TOKEN}`,
            "Content-Type": "application/json",
            "Cache-Control": "no-cache",
          },
          cache: "no-store",
        });
        if (!res.ok) throw new Error(`Server returned ${res.status}`);

        const data = await res.json();
        const formatted = (data.feedbacks || data.data || []).map(
          formatFeedbackRecord,
        );

        setFeedbacks(formatted);
        setTotalPages(data.totalPages || 1);

        if (data.counts) {
          setSummaryCounts({
            total: data.counts.total || 0,
            pending: data.counts.pending || 0,
            acknowledged: data.counts.acknowledged || 0,
            archived: data.counts.archived || 0,
          });
        }
      } catch (error) {
        console.warn("[FEEDBACK] Fetch failed:", error);
        setFeedbacks([]);
      } finally {
        if (!silent) setIsLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    fetchFeedbacks(
      currentPage,
      debouncedSearch,
      activeCard,
      activeType,
      sortConfig,
    );
  }, [
    currentPage,
    debouncedSearch,
    activeCard,
    activeType,
    sortConfig,
    fetchFeedbacks,
  ]);

  useEffect(() => {
    const socket = io(API_URL, {
      auth: { token: HF_API_TOKEN },
      extraHeaders: { Authorization: `Bearer ${HF_API_TOKEN}` },
    });

    socket.on("connect", () => {
      socket.emit("join_admin_room");
    });

    socket.io.on("reconnect", () => {
      socket.emit("join_admin_room");
      fetchFeedbacks(
        pageRef.current,
        searchRef.current,
        cardRef.current,
        typeRef.current,
        sortRef.current,
        true,
      );
    });

    if (socket.connected) socket.emit("join_admin_room");

    let debounceTimer: NodeJS.Timeout;
    const triggerSilentSync = () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        fetchFeedbacks(
          pageRef.current,
          searchRef.current,
          cardRef.current,
          typeRef.current,
          sortRef.current,
          true,
        );
      }, 500);
    };

    socket.on("new_feedback_submitted", triggerSilentSync);
    socket.on("feedback_replied", triggerSilentSync);
    socket.on("feedback_deleted", triggerSilentSync);

    return () => {
      clearTimeout(debounceTimer);
      socket.disconnect();
    };
  }, [fetchFeedbacks]);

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

  useEffect(() => {
    const replyId = searchParams.get("replyId");
    if (replyId && feedbacks.length > 0) {
      const targetFeedback = feedbacks.find(
        (f) => String(f.id) === replyId && f.status === "Pending",
      );
      if (targetFeedback) {
        setActiveCard(1);
        setReplyModal({ isOpen: true, feedback: targetFeedback });
        router.replace("/feedback");
      }
    }
  }, [searchParams, router, feedbacks]);

  const handleReplySubmit = async (id: number | string, replyText: string) => {
    setReplyModal({ isOpen: false, feedback: null });
    setIsLoadingOpen(true);

    const targetFeedback = feedbacks.find((f) => f.id === id);
    const userEmail = targetFeedback?.email || "Unknown User";
    const adminSessionStr = sessionStorage.getItem("adminData");
    const adminData = adminSessionStr ? JSON.parse(adminSessionStr) : {};

    try {
      await fetch(`${API_URL}/api/admin/feedbacks/reply`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({
          id,
          replyText,
          userEmail,
          adminAccountId: adminData.accountId,
          adminUserName: adminData.userName,
          adminPosition: adminData.position,
        }),
      });
    } catch (e) {
      console.warn("Failed to reply on server.");
    } finally {
      fetchFeedbacks(
        pageRef.current,
        searchRef.current,
        cardRef.current,
        typeRef.current,
        sortRef.current,
        true,
      );
      setIsLoadingOpen(false);
      setIsSuccessOpen(true);
    }
  };

  const handleArchiveSubmit = async () => {
    const targetFeedback = archiveModal.feedback;
    setArchiveModal({ isOpen: false, feedback: null });
    setIsArchiveLoadingOpen(true);

    const adminSessionStr = sessionStorage.getItem("adminData");
    const adminData = adminSessionStr ? JSON.parse(adminSessionStr) : {};

    try {
      await fetch(`${API_URL}/api/admin/feedbacks/archive`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({
          id: targetFeedback.id,
          adminAccountId: adminData.accountId,
          adminUserName: adminData.userName,
          adminPosition: adminData.position,
        }),
      });
    } catch (e) {
      console.warn("Failed to archive on server.");
    } finally {
      fetchFeedbacks(
        pageRef.current,
        searchRef.current,
        cardRef.current,
        typeRef.current,
        sortRef.current,
        true,
      );
      setIsArchiveLoadingOpen(false);
      setIsArchiveSuccessOpen(true);
    }
  };

  const renderHeaderCell = (label: string, key: string, type: ColType) => {
    if (type === "none")
      return (
        <th
          key={key}
          className="px-5 py-3 text-[11px] font-bold text-gray-800 dark:text-gray-200 text-center whitespace-nowrap"
        >
          {label}
        </th>
      );
    const isOpen = activeSortMenu?.key === key,
      isActiveSort = sortConfig.key === key;
    return (
      <th
        key={key}
        className="px-5 py-3 text-[11px] font-bold text-gray-800 dark:text-gray-200 whitespace-nowrap cursor-pointer group select-none hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
        onClick={(e) => {
          e.stopPropagation();
          if (isOpen) setActiveSortMenu(null);
          else {
            const rect = e.currentTarget.getBoundingClientRect();
            setActiveSortMenu({ key, top: rect.bottom + 4, left: rect.left });
          }
        }}
      >
        <div className="flex items-center gap-1.5 justify-center sm:justify-start">
          {label}
          <Icons.TriangleDown
            className={`transition-transform duration-200 ${isActiveSort ? "text-[#c83b4c] opacity-100" : "text-gray-400 opacity-0 group-hover:opacity-100"} ${sortConfig.direction === "asc" && isActiveSort && type !== "date" ? "rotate-180" : ""}`}
          />
        </div>
      </th>
    );
  };

  const pageNumBtn = (active: boolean) =>
    `w-5 h-5 lg:w-6 lg:h-6 rounded text-[9px] lg:text-[11px] font-bold transition-colors flex items-center justify-center ${active ? "bg-[#c83b4c] text-white shadow-sm" : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"}`;

  const tdClass =
    "px-5 py-4 text-[11px] font-medium text-gray-600 dark:text-gray-300";
  const evenRow = "bg-white dark:bg-gray-900";
  const oddRow = "bg-gray-50/50 dark:bg-gray-800/50";

  const displayFeedbacks = feedbacks.filter((row) => {
    if (activeCard === 0 && row.status === "Archived") return false;
    if (activeCard === 1 && row.status !== "Pending") return false;
    if (activeCard === 2 && row.status !== "Acknowledged") return false;
    if (activeCard === 3 && row.status !== "Archived") return false;
    if (activeType !== "All" && row.type !== activeType) return false;
    return true;
  });

  return (
    <div className="flex-1 flex flex-col gap-6 h-full overflow-y-auto pr-2 custom-scrollbar relative">
      <style
        dangerouslySetInnerHTML={{
          __html: `
        .custom-scrollbar::-webkit-scrollbar, .table-scrollbar::-webkit-scrollbar { width: 5px; height: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track, .table-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb:vertical, .table-scrollbar::-webkit-scrollbar-thumb:vertical { background-color: ${isScrolling ? "#cbd5e1" : "transparent"}; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:horizontal, .table-scrollbar::-webkit-scrollbar-thumb:horizontal { background-color: #cbd5e1; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-button, .table-scrollbar::-webkit-scrollbar-button { display: none; }
        .dark ::-webkit-scrollbar-thumb:horizontal, .dark .custom-scrollbar::-webkit-scrollbar-thumb { background-color: ${isScrolling ? "#4b5563" : "transparent"}; }
        .dark ::-webkit-scrollbar-thumb:vertical, .dark .custom-scrollbar::-webkit-scrollbar-thumb { background-color: ${isScrolling ? "#4b5563" : "transparent"}; }
      `,
        }}
      />

      <FullFeedback
        isOpen={viewModal.isOpen}
        onClose={() => setViewModal({ isOpen: false, feedback: null })}
        feedback={viewModal.feedback}
      />
      <ReplyFeedback
        isOpen={replyModal.isOpen}
        onClose={() => setReplyModal({ isOpen: false, feedback: null })}
        feedback={replyModal.feedback}
        onSubmit={handleReplySubmit}
      />

      <ActionLoading isOpen={isLoadingOpen} message="Sending Reply..." />
      <ActionLoading
        isOpen={isArchiveLoadingOpen}
        message="Archiving Feedback..."
      />

      <ReplyFeedbackSuccess
        isOpen={isSuccessOpen}
        onClose={() => setIsSuccessOpen(false)}
      />
      <ArchiveFeedback
        isOpen={archiveModal.isOpen}
        onClose={() => setArchiveModal({ isOpen: false, feedback: null })}
        onConfirm={handleArchiveSubmit}
        feedback={archiveModal.feedback}
      />
      <ArchiveFeedbackSuccess
        isOpen={isArchiveSuccessOpen}
        onClose={() => setIsArchiveSuccessOpen(false)}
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
            className="fixed z-[110] bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-600 py-1.5 flex flex-col animate-in fade-in zoom-in-95 duration-150 cursor-default min-w-[140px]"
            style={{ top: activeSortMenu.top, left: activeSortMenu.left }}
          >
            {HEADERS.find((h) => h.k === activeSortMenu.key)?.t === "text" && (
              <>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSortConfig({
                      key: activeSortMenu.key,
                      direction: "asc",
                    });
                    setActiveSortMenu(null);
                  }}
                  className="text-left px-4 py-2.5 text-[11px] font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  A - Z
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSortConfig({
                      key: activeSortMenu.key,
                      direction: "desc",
                    });
                    setActiveSortMenu(null);
                  }}
                  className="text-left px-4 py-2.5 text-[11px] font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  Z - A
                </button>
              </>
            )}
            {HEADERS.find((h) => h.k === activeSortMenu.key)?.t === "date" && (
              <>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSortConfig({
                      key: activeSortMenu.key,
                      direction: "desc",
                    });
                    setActiveSortMenu(null);
                  }}
                  className="text-left px-4 py-2.5 text-[11px] font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  Newest - Oldest
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSortConfig({
                      key: activeSortMenu.key,
                      direction: "asc",
                    });
                    setActiveSortMenu(null);
                  }}
                  className="text-left px-4 py-2.5 text-[11px] font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  Oldest - Newest
                </button>
              </>
            )}
            {HEADERS.find((h) => h.k === activeSortMenu.key)?.t ===
              "status" && (
              <>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSortConfig({
                      key: activeSortMenu.key,
                      direction: "asc",
                    });
                    setActiveSortMenu(null);
                  }}
                  className="text-left px-4 py-2.5 text-[11px] font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  Pending - Acknowledged
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSortConfig({
                      key: activeSortMenu.key,
                      direction: "desc",
                    });
                    setActiveSortMenu(null);
                  }}
                  className="text-left px-4 py-2.5 text-[11px] font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  Acknowledged - Pending
                </button>
              </>
            )}
          </div>
        </ClientPortal>
      )}

      <div className="flex gap-3 w-full flex-shrink-0 items-center">
        <div className="relative flex-1">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none">
            <Icons.Search />
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Feedback by name, email, or barangay"
            className="w-full pl-11 pr-4 py-3.5 text-sm border border-gray-100 dark:border-gray-700 rounded-2xl focus:outline-none focus:border-[#c83b4c] focus:ring-1 focus:ring-[#c83b4c] bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 shadow-sm transition-all"
          />
        </div>
        <button
          onClick={() =>
            fetchFeedbacks(
              currentPage,
              debouncedSearch,
              activeCard,
              activeType,
              sortConfig,
              false,
            )
          }
          className="p-3.5 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-700 rounded-2xl text-gray-500 hover:text-[#c83b4c] dark:text-gray-400 dark:hover:text-[#c83b4c] hover:border-[#c83b4c] shadow-sm transition-all flex-shrink-0 flex items-center justify-center"
          title="Reload Data"
        >
          <Icons.Refresh />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 flex-shrink-0">
        <button
          onClick={() => setActiveCard(0)}
          className={`text-left rounded-2xl border transition-all p-5 shadow-sm border-l-8 ${activeCard === 0 ? "bg-[#fdf2f2] dark:bg-red-950/30 border-l-[#c83b4c] border-gray-100 dark:border-gray-700" : "bg-white dark:bg-gray-900 border-l-[#c83b4c] border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"}`}
        >
          <div className="text-[#c83b4c] mb-2">
            <Icons.Menu />
          </div>
          <h2 className="text-2xl font-bold text-[#c83b4c]">
            {isLoading ? (
              <div className="h-6 w-12 bg-[#c83b4c]/30 rounded animate-pulse"></div>
            ) : (
              summaryCounts.total
            )}
          </h2>
          <p
            className={`text-sm font-semibold mt-1 ${activeCard === 0 ? "text-[#c83b4c]" : "text-gray-500 dark:text-gray-400"}`}
          >
            Total Feedback
          </p>
        </button>
        <button
          onClick={() => setActiveCard(1)}
          className={`text-left rounded-2xl border transition-all p-5 shadow-sm border-l-8 ${activeCard === 1 ? "bg-[#fffbeb] dark:bg-yellow-950/30 border-l-[#f59e0b] border-gray-100 dark:border-gray-700" : "bg-white dark:bg-gray-900 border-l-[#f59e0b] border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"}`}
        >
          <div className="text-[#f59e0b] mb-2">
            <Icons.Hourglass />
          </div>
          <h2 className="text-2xl font-bold text-[#f59e0b]">
            {isLoading ? (
              <div className="h-6 w-12 bg-[#f59e0b]/30 rounded animate-pulse"></div>
            ) : (
              summaryCounts.pending
            )}
          </h2>
          <p
            className={`text-sm font-semibold mt-1 ${activeCard === 1 ? "text-[#f59e0b]" : "text-gray-500 dark:text-gray-400"}`}
          >
            Pending Review
          </p>
        </button>
        <button
          onClick={() => setActiveCard(2)}
          className={`text-left rounded-2xl border transition-all p-5 shadow-sm border-l-8 ${activeCard === 2 ? "bg-[#f0fdf4] dark:bg-green-950/30 border-l-[#22c55e] border-gray-100 dark:border-gray-700" : "bg-white dark:bg-gray-900 border-l-[#22c55e] border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"}`}
        >
          <div className="text-[#22c55e] mb-2">
            <Icons.CheckCircle />
          </div>
          <h2 className="text-2xl font-bold text-[#22c55e]">
            {isLoading ? (
              <div className="h-6 w-12 bg-[#22c55e]/30 rounded animate-pulse"></div>
            ) : (
              summaryCounts.acknowledged
            )}
          </h2>
          <p
            className={`text-sm font-semibold mt-1 ${activeCard === 2 ? "text-[#22c55e]" : "text-gray-500 dark:text-gray-400"}`}
          >
            Acknowledged
          </p>
        </button>
        <button
          onClick={() => setActiveCard(3)}
          className={`text-left rounded-2xl border transition-all p-5 shadow-sm border-l-8 ${activeCard === 3 ? "bg-gray-100 dark:bg-gray-800/80 border-l-gray-500 border-gray-200 dark:border-gray-600" : "bg-white dark:bg-gray-900 border-l-gray-400 border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"}`}
        >
          <div className="text-gray-500 dark:text-gray-400 mb-2">
            <Icons.Archive />
          </div>
          <h2 className="text-2xl font-bold text-gray-600 dark:text-gray-300">
            {isLoading ? (
              <div className="h-6 w-12 bg-gray-400/30 rounded animate-pulse"></div>
            ) : (
              summaryCounts.archived
            )}
          </h2>
          <p
            className={`text-sm font-semibold mt-1 ${activeCard === 3 ? "text-gray-600 dark:text-gray-300" : "text-gray-500 dark:text-gray-400"}`}
          >
            Archived
          </p>
        </button>
      </div>

      <div className="flex flex-col flex-1 overflow-visible min-h-[400px]">
        <div className="flex items-center gap-2 mb-4 flex-shrink-0 flex-wrap">
          <span className="text-xs font-bold text-gray-500 dark:text-gray-400 mr-2 uppercase tracking-wider">
            Filter Type:
          </span>
          {filterTypes.map((type, i) => (
            <button
              key={i}
              onClick={() => setActiveType(type)}
              className={`px-4 py-1.5 rounded-full text-[11px] font-bold transition-colors ${activeType === type ? "bg-[#c83b4c] text-white border border-[#c83b4c] shadow-sm" : "bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-gray-700 hover:border-[#c83b4c] hover:bg-gray-50 dark:hover:bg-gray-700"}`}
            >
              {type}
            </button>
          ))}
        </div>

        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col w-full overflow-hidden">
          <div className="overflow-x-auto w-full custom-scrollbar table-scrollbar">
            <table className="w-full text-left border-collapse min-w-[1000px]">
              <thead className="bg-[#f8c8cb] dark:bg-red-950/60">
                <tr>{HEADERS.map((h) => renderHeaderCell(h.l, h.k, h.t))}</tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <tr
                        key={i}
                        className={`border-b border-gray-100 dark:border-gray-700/50 animate-pulse ${i % 2 === 0 ? evenRow : oddRow}`}
                      >
                        <td className={tdClass}>
                          <div className="h-3 w-32 bg-gray-200 dark:bg-gray-800 rounded"></div>
                        </td>
                        <td className={tdClass}>
                          <div className="h-3 w-24 bg-gray-200 dark:bg-gray-800 rounded"></div>
                        </td>
                        <td className={tdClass}>
                          <div className="h-3 w-28 bg-gray-200 dark:bg-gray-800 rounded"></div>
                        </td>
                        <td className={tdClass}>
                          <div className="h-4 w-20 bg-gray-200 dark:bg-gray-800 rounded-md"></div>
                        </td>
                        <td className={tdClass}>
                          <div className="h-3 w-20 bg-gray-200 dark:bg-gray-800 rounded"></div>
                        </td>
                        <td className={tdClass}>
                          <div className="h-4 w-24 bg-gray-200 dark:bg-gray-800 rounded-full"></div>
                        </td>
                        <td className={tdClass}>
                          <div className="flex justify-center gap-2">
                            <div className="h-6 w-12 bg-gray-200 dark:bg-gray-800 rounded-full"></div>
                            <div className="h-6 w-12 bg-gray-200 dark:bg-gray-800 rounded-full"></div>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </>
                ) : displayFeedbacks.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-6 py-12 text-center text-sm font-medium text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800"
                    >
                      No feedback record found
                    </td>
                  </tr>
                ) : (
                  displayFeedbacks.map((row, idx) => (
                    <tr
                      key={row.id}
                      className={`border-b border-gray-100 dark:border-gray-700/50 transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/60 ${idx % 2 === 0 ? evenRow : oddRow}`}
                    >
                      <td className={tdClass}>{row.email}</td>
                      <td className={tdClass}>{row.name}</td>
                      <td className={tdClass}>{row.barangay}</td>
                      <td className="px-5 py-4 text-[11px] font-bold text-gray-600 dark:text-gray-300">
                        <span className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded-md border border-gray-200 dark:border-gray-600">
                          {row.type || "Other"}
                        </span>
                      </td>
                      <td className={tdClass}>{row.date}</td>

                      <td className="px-5 py-4 whitespace-nowrap text-center">
                        <div className="flex flex-col items-center justify-center gap-1">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider border ${
                              row.status === "Acknowledged"
                                ? "bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-700/50"
                                : row.status === "Archived"
                                  ? "bg-gray-100 text-gray-600 border-gray-300 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-600"
                                  : "bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400 dark:border-yellow-700/50"
                            }`}
                          >
                            {row.status}
                          </span>
                          {/* ✅ Now displays both days and hours conditionally */}
                          {row.status === "Acknowledged" && (
                            <span className="text-[10px] font-semibold text-gray-500 dark:text-gray-400">
                              Archives in {getTimeUntilArchive(row.updatedAt)}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-5 py-4 text-center">
                        <div className="flex justify-center gap-2">
                          <button
                            onClick={() =>
                              setViewModal({ isOpen: true, feedback: row })
                            }
                            className="px-4 py-1.5 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 font-bold rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 text-[10px] transition-colors"
                          >
                            View
                          </button>
                          {row.status === "Pending" && (
                            <button
                              onClick={() =>
                                setReplyModal({ isOpen: true, feedback: row })
                              }
                              className="px-4 py-1.5 border border-[#c83b4c] bg-[#c83b4c] text-white font-bold rounded-full hover:bg-red-700 text-[10px] transition-colors shadow-sm"
                            >
                              Reply
                            </button>
                          )}
                          {row.status === "Acknowledged" && (
                            <button
                              onClick={() =>
                                setArchiveModal({ isOpen: true, feedback: row })
                              }
                              className="px-4 py-1.5 border border-gray-400 text-gray-500 font-bold rounded-full hover:bg-gray-50 dark:hover:bg-gray-800 text-[10px] transition-colors"
                            >
                              Archive
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {!isLoading && totalPages > 0 && (
            <div className="flex items-center justify-center gap-2 px-6 py-4 flex-shrink-0 border-t border-gray-50 dark:border-gray-700/50 bg-white dark:bg-gray-900 rounded-b-2xl mt-auto">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="text-[11px] font-bold text-[#c83b4c] disabled:opacity-40 transition-opacity"
              >
                &larr; Previous
              </button>
              <div className="flex gap-1 mx-2">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (p) => {
                    if (
                      totalPages > 5 &&
                      p > 2 &&
                      p < totalPages - 1 &&
                      Math.abs(p - currentPage) > 1
                    ) {
                      if (p === 3 || p === totalPages - 2)
                        return (
                          <span key={p} className="text-gray-400 text-xs">
                            ...
                          </span>
                        );
                      return null;
                    }
                    return (
                      <button
                        key={p}
                        onClick={() => setCurrentPage(p)}
                        className={pageNumBtn(p === currentPage)}
                      >
                        {p}
                      </button>
                    );
                  },
                )}
              </div>
              <button
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={currentPage === totalPages}
                className="text-[11px] font-bold text-[#c83b4c] disabled:opacity-40 transition-opacity"
              >
                Next &rarr;
              </button>
              {(sortConfig.key !== "date" ||
                sortConfig.direction !== "desc") && (
                <button
                  onClick={() =>
                    setSortConfig({ key: "date", direction: "desc" })
                  }
                  className="text-[11px] font-bold text-[#c83b4c] ml-4 hover:underline"
                >
                  Restore Default
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function UserFeedbackPageWrapper() {
  return (
    <AdminSessionGuard>
      <Suspense
        fallback={
          <div className="p-8 text-center text-gray-500 dark:text-gray-400 text-sm font-bold">
            Loading...
          </div>
        }
      >
        <FeedbackContent />
      </Suspense>
    </AdminSessionGuard>
  );
}
