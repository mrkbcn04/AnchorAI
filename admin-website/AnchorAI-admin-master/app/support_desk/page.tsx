"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import AdminSessionGuard from "@/components/AdminSessionGuard";

const API_URL = "https://mrkbcn04-anchorai-backend.hf.space";
const HF_API_TOKEN = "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";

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
  FilterMenu: () => (
    <svg
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
      className="w-4 h-4"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4 6h16M4 12h10M4 18h6"
      />
    </svg>
  ),
  Archive: () => (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
      <path d="M20.25 3.75v1.5a.75.75 0 0 1-.75.75H4.5a.75.75 0 0 1-.75-.75v-1.5a.75.75 0 0 1 .75-.75h15a.75.75 0 0 1 .75.75ZM4.5 7.5h15v11.25a2.25 2.25 0 0 1-2.25 2.25H6.75A2.25 2.25 0 0 1 4.5 18.75V7.5Zm6 4.5a.75.75 0 0 0 0 1.5h3a.75.75 0 0 0 0-1.5h-3Z" />
    </svg>
  ),
  SendPlane: () => (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
      <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
    </svg>
  ),
  MailEmpty: () => (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className="w-12 h-12 text-gray-300 dark:text-gray-600"
    >
      <path d="M1.5 8.67v8.58a3 3 0 003 3h15a3 3 0 003-3V8.67l-8.928 5.493a3 3 0 01-3.144 0L1.5 8.67z" />
      <path d="M22.5 6.908V6.75a3 3 0 00-3-3h-15a3 3 0 00-3 3v.158l9.714 5.978a1.5 1.5 0 001.572 0L22.5 6.908z" />
    </svg>
  ),
  Mail: () => (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
      <path d="M1.5 8.67v8.58a3 3 0 003 3h15a3 3 0 003-3V8.67l-8.928 5.493a3 3 0 01-3.144 0L1.5 8.67z" />
      <path d="M22.5 6.908V6.75a3 3 0 00-3-3h-15a3 3 0 00-3 3v.158l9.714 5.978a1.5 1.5 0 001.572 0L22.5 6.908z" />
    </svg>
  ),
  PencilEdit: () => (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
      <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" />
    </svg>
  ),
  ChevronLeft: () => (
    <svg
      viewBox="0 0 20 20"
      fill="currentColor"
      className="w-6 h-6 text-gray-600 dark:text-gray-300 hover:text-black"
    >
      <path
        fillRule="evenodd"
        d="M12.707 5.293a1 1 0 0 1 0 1.414L9.414 10l3.293 3.293a1 1 0 0 1-1.414 1.414l-4-4a1 1 0 0 1 0-1.414l4-4a1 1 0 0 1 1.414 0z"
        clipRule="evenodd"
      />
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
  X: () => (
    <svg
      viewBox="0 0 20 20"
      fill="currentColor"
      className="w-5 h-5 text-gray-400 hover:text-gray-600 cursor-pointer"
    >
      <path
        fillRule="evenodd"
        d="M4.293 4.293a1 1 0 0 1 1.414 0L10 8.586l4.293-4.293a1 1 0 1 1 1.414 1.414L11.414 10l4.293 4.293a1 1 0 0 1-1.414-1.414L10 11.414l-4.293 4.293a1 1 0 0 1-1.414-1.414L8.586 10 4.293 5.707a1 1 0 0 1 0-1.414z"
        clipRule="evenodd"
      />
    </svg>
  ),
  Spinner: () => (
    <svg
      className="animate-spin w-4 h-4 text-white"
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
  Close: () => (
    <svg
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={2}
      stroke="currentColor"
      className="w-6 h-6"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M6 18L18 6M6 6l12 12"
      />
    </svg>
  ),
};

const formatManilaDate = (dateString: string | Date | null | undefined) => {
  if (!dateString) return "Unknown Date";
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return "Invalid Date";
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Manila",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(d);
};

export default function SupportDeskPage() {
  const [tickets, setTickets] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState("Pending");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");
  const [viewArchived, setViewArchived] = useState(false);

  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [replyMessage, setReplyMessage] = useState("");

  // Target Email States
  const [isEmailing, setIsEmailing] = useState(false);
  const [emailRecipient, setEmailRecipient] = useState("");
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [emailStatusMessage, setEmailStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Image Lightbox State
  const [enlargedImage, setEnlargedImage] = useState<string | null>(null);

  // Action Loading States
  const [isReplying, setIsReplying] = useState(false);
  const [isStatusChanging, setIsStatusChanging] = useState(false);

  // Live Timer State (updates every minute for the countdown)
  const [now, setNow] = useState(Date.now());

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  // Check if logged-in user is a Super Admin
  const isSuperAdmin = useCallback(() => {
    if (typeof window === "undefined") return false;
    try {
      const adminData = JSON.parse(sessionStorage.getItem("adminData") || "{}");
      const pos = String(adminData.position || "")
        .toLowerCase()
        .trim();
      return pos.includes("super") && pos.includes("admin");
    } catch {
      return false;
    }
  }, []);

  const fetchTickets = useCallback(async () => {
    try {
      const queryParams = new URLSearchParams();
      if (typeof window !== "undefined") {
        const adminDataStr = sessionStorage.getItem("adminData");
        if (adminDataStr) {
          try {
            const adminData = JSON.parse(adminDataStr);
            if (adminData.position) {
              queryParams.append("position", adminData.position);
            }
          } catch (e) {
            console.error(e);
          }
        }
      }

      queryParams.append("archived", viewArchived.toString());

      const res = await fetch(
        `${API_URL}/api/admin/support-tickets?${queryParams.toString()}`,
        {
          headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
        },
      );
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setTickets(data.tickets);
        }
      }
    } catch (e) {
      console.error("Failed to fetch support tickets", e);
    } finally {
      setIsLoading(false);
    }
  }, [viewArchived]);

  useEffect(() => {
    fetchTickets();
    const interval = setInterval(fetchTickets, 30000); // Poll every 30s
    return () => clearInterval(interval);
  }, [fetchTickets]);

  // Handle URL redirect query param for Email User
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const action = params.get("action");
      const emailParam = params.get("email");

      if (action === "email" && emailParam) {
        setIsEmailing(true);
        setSelectedTicketId(null);
        setEmailRecipient(decodeURIComponent(emailParam));
        window.history.replaceState(
          {},
          document.title,
          window.location.pathname,
        );
      }
    }
  }, []);

  const selectedTicket = tickets.find((t) => t._id === selectedTicketId);

  useEffect(() => {
    if (selectedTicket) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [selectedTicket?.messages?.length]);

  const filteredTickets = tickets
    .filter((t) => {
      // Hidden Filter: Hide "Admin Support Requested" tickets if logged in user is NOT a SUPER ADMIN
      if (!isSuperAdmin()) {
        const subjectMatch = (t.subject || "")
          .toLowerCase()
          .includes("admin support requested");
        const messageMatch = t.messages?.some((m: any) =>
          (m.body || "").toLowerCase().includes("admin support requested"),
        );
        if (subjectMatch || messageMatch) return false;
      }

      const latestMsg = t.messages?.[t.messages.length - 1];
      const firstMsg = t.messages?.[0];
      const lastActivityTime = new Date(
        t.lastUpdated ||
          latestMsg?.timestamp ||
          firstMsg?.timestamp ||
          t.createdAt,
      ).getTime();

      const isArchived =
        t.status === "Archived" ||
        (t.status === "Closed" && now - lastActivityTime > SEVEN_DAYS_MS);

      if (viewArchived) {
        if (!isArchived) return false;
      } else {
        if (isArchived) return false;
      }

      const sq = searchQuery.toLowerCase();
      const matchesSearch =
        (t.ticketId || "").toLowerCase().includes(sq) ||
        (t.subject || "").toLowerCase().includes(sq) ||
        (t.userEmail || "").toLowerCase().includes(sq);

      const matchesFilter = activeFilter === "All" || t.status === activeFilter;

      // If viewing archived, ignore the activeFilter to just show all matching the archive condition
      return matchesSearch && (viewArchived ? true : matchesFilter);
    })
    .sort((a, b) => {
      const dateA = new Date(
        a.lastUpdated ||
          a.messages?.[a.messages.length - 1]?.timestamp ||
          a.createdAt,
      ).getTime();
      const dateB = new Date(
        b.lastUpdated ||
          b.messages?.[b.messages.length - 1]?.timestamp ||
          b.createdAt,
      ).getTime();
      return sortOrder === "desc" ? dateB - dateA : dateA - dateB;
    });

  const handleStatusChange = async (newStatus: string) => {
    if (!selectedTicket) return;
    setIsStatusChanging(true);

    try {
      const adminData = JSON.parse(sessionStorage.getItem("adminData") || "{}");
      const res = await fetch(
        `${API_URL}/api/admin/support-tickets/${selectedTicket._id}/status`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${HF_API_TOKEN}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            status: newStatus,
            adminAccountId: adminData.accountId,
            adminUserName: adminData.userName,
            adminPosition: adminData.position,
          }),
        },
      );

      if (res.ok) fetchTickets();
    } catch (e) {
      console.error("Failed to change status", e);
    } finally {
      setIsStatusChanging(false);
    }
  };

  const handleSendReply = async () => {
    if (!replyMessage.trim() || !selectedTicket) return;
    setIsReplying(true);

    try {
      const adminData = JSON.parse(sessionStorage.getItem("adminData") || "{}");
      const res = await fetch(
        `${API_URL}/api/admin/support-tickets/${selectedTicket._id}/reply`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${HF_API_TOKEN}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            message: replyMessage,
            adminAccountId: adminData.accountId,
            adminUserName: adminData.userName,
            adminPosition: adminData.position,
          }),
        },
      );

      if (res.ok) {
        setReplyMessage("");
        fetchTickets();
      }
    } catch (e) {
      console.error("Failed to send reply", e);
    } finally {
      setIsReplying(false);
    }
  };

  const handleEmailUser = () => {
    setIsEmailing(true);
    setSelectedTicketId(null);
    setEmailRecipient("");
    setEmailSubject("");
    setEmailBody("");
    setEmailStatusMessage(null);
  };

  const handleBack = () => {
    setIsEmailing(false);
    setSelectedTicketId(null);
  };

  const handleSendCustomEmail = async () => {
    setIsSendingEmail(true);
    setEmailStatusMessage(null);

    try {
      const adminSessionStr = sessionStorage.getItem("adminData");
      const adminData = adminSessionStr ? JSON.parse(adminSessionStr) : {};

      const res = await fetch(`${API_URL}/api/admin/send-custom-email`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${HF_API_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          toEmail: emailRecipient,
          subject: emailSubject,
          message: emailBody,
          adminAccountId: adminData.accountId,
          adminUserName: adminData.userName,
          adminPosition: adminData.position,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setEmailStatusMessage({
          type: "success",
          text: "Email dispatched successfully and Ticket created!",
        });
        setEmailRecipient("");
        setEmailSubject("");
        setEmailBody("");
        fetchTickets();
      } else {
        setEmailStatusMessage({
          type: "error",
          text: data.error || "Failed to send email.",
        });
      }
    } catch (e) {
      console.error(e);
      setEmailStatusMessage({
        type: "error",
        text: "An error occurred while communicating with the server.",
      });
    } finally {
      setIsSendingEmail(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Pending":
        return "bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800";
      case "Processing":
        return "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800";
      case "Closed":
        return "bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  const formatRemainingTime = (ms: number) => {
    if (ms <= 0) return "Archived";
    const days = Math.floor(ms / (1000 * 60 * 60 * 24));
    const hours = Math.floor((ms % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    if (days > 0) return `${days}d ${hours}h`;
    const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  };

  const showMobileList = !selectedTicketId && !isEmailing;

  return (
    <AdminSessionGuard>
      <div className="flex-1 flex flex-col gap-4 sm:gap-6 w-full max-w-full relative pb-8">
        {/* Full-Screen Image Lightbox */}
        {enlargedImage && (
          <div
            className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/90 backdrop-blur-sm p-4 sm:p-8 animate-in fade-in duration-200"
            onClick={() => setEnlargedImage(null)}
          >
            <div className="relative max-w-5xl w-full h-full flex flex-col items-center justify-center">
              <button
                className="absolute top-4 right-4 sm:top-0 sm:right-0 p-2 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors backdrop-blur-md"
                onClick={() => setEnlargedImage(null)}
                title="Close Image"
              >
                <Icons.Close />
              </button>
              <img
                src={enlargedImage}
                alt="Enlarged Attachment"
                className="max-w-full max-h-[85vh] object-contain rounded-xl shadow-2xl scale-in-center"
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          </div>
        )}

        {/* Unified Action Loading Overlays */}
        <ActionLoading
          isOpen={isStatusChanging}
          message="Updating Ticket Status..."
        />
        <ActionLoading
          isOpen={isReplying}
          message="Sending Reply via Brevo..."
        />
        <ActionLoading
          isOpen={isSendingEmail}
          message="Sending Custom Email..."
        />

        <style
          dangerouslySetInnerHTML={{
            __html: `
          ::-webkit-scrollbar { width: 5px; height: 5px; }
          ::-webkit-scrollbar-track { background: transparent; }
          ::-webkit-scrollbar-thumb { background-color: #d1d5db; border-radius: 10px; }
          .dark ::-webkit-scrollbar-thumb { background-color: #4b5563; }
        `,
          }}
        />

        {/* ── Top Action Bar ── */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 w-full flex-shrink-0 pr-2 lg:pr-0">
          <div className="flex gap-3 w-full sm:flex-1 min-w-0">
            <div className="relative flex-1 w-full max-w-full min-w-0">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400 dark:text-gray-500">
                <Icons.Search />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Tickets by ID, Email, or Subject..."
                className="w-full pl-10 sm:pl-11 pr-4 py-3 sm:py-3.5 text-xs sm:text-sm border border-gray-100 dark:border-gray-700 rounded-2xl focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-100 placeholder-gray-400 shadow-sm transition-all"
              />
            </div>

            <button
              onClick={() => {
                setIsLoading(true);
                fetchTickets();
              }}
              className="p-3 sm:p-3.5 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-700 rounded-2xl text-gray-500 hover:text-blue-600 dark:text-gray-400 dark:hover:text-blue-500 hover:border-blue-500 shadow-sm transition-all flex-shrink-0 flex items-center justify-center"
              title="Reload Tickets"
            >
              <Icons.Refresh />
            </button>
          </div>
        </div>

        {/* ── Main Split View ── */}
        <div className="flex flex-col xl:flex-row items-start gap-4 xl:gap-6 w-full max-w-full h-[70vh]">
          {/* ── LEFT COLUMN: TICKET LIST ── */}
          <div
            className={`${
              showMobileList ? "flex" : "hidden lg:flex"
            } w-full xl:w-[400px] max-w-full h-full bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm flex-col flex-shrink-0 overflow-hidden`}
          >
            <div className="p-4 sm:p-5 border-b border-gray-50 dark:border-gray-700/50 flex-shrink-0">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-lg sm:text-xl font-bold text-gray-800 dark:text-gray-100">
                  {viewArchived ? "Archived Tickets" : "Support Desk"}
                </h2>
                <button
                  onClick={handleEmailUser}
                  className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-full text-[10px] sm:text-[11px] font-bold transition-all border whitespace-nowrap ${isEmailing ? "bg-blue-50 dark:bg-blue-950/50 border-blue-500 text-blue-600 dark:text-blue-400" : "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400"}`}
                >
                  <Icons.PencilEdit />{" "}
                  <span className="hidden sm:inline">New Email</span>
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 w-full">
                <div className="flex gap-2">
                  {!viewArchived ? (
                    ["Pending", "Processing", "Closed", "All"].map((f) => (
                      <button
                        key={f}
                        onClick={() => setActiveFilter(f)}
                        className={`px-3 py-1.5 rounded-full text-[10px] sm:text-[11px] font-bold transition-colors whitespace-nowrap ${
                          activeFilter === f
                            ? "bg-blue-600 text-white shadow-sm"
                            : "bg-gray-50 dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
                        }`}
                      >
                        {f}
                      </button>
                    ))
                  ) : (
                    <span className="px-3 py-1.5 rounded-full text-[10px] sm:text-[11px] font-bold bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 whitespace-nowrap">
                      Displaying History Only
                    </span>
                  )}
                </div>
                <button
                  onClick={() =>
                    setSortOrder((s) => (s === "desc" ? "asc" : "desc"))
                  }
                  className="text-gray-400 dark:text-gray-500 hover:text-blue-500 dark:hover:text-blue-400 flex items-center gap-1 transition-colors px-3 py-1.5 rounded-full hover:bg-blue-50 dark:hover:bg-gray-800 flex-shrink-0 border-l border-gray-100 dark:border-gray-700"
                >
                  <Icons.FilterMenu />
                  <span className="text-[9px] sm:text-[10px] font-bold whitespace-nowrap">
                    {sortOrder === "desc" ? "Newest" : "Oldest"}
                  </span>
                </button>
              </div>
            </div>

            <div className="flex flex-col min-w-0 overflow-y-auto flex-1 h-full">
              {isLoading ? (
                <div className="flex flex-col gap-3 p-4">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div
                      key={i}
                      className="flex flex-col w-full animate-pulse border-b border-gray-50 dark:border-gray-700/50 pb-4"
                    >
                      <div className="flex justify-between items-start w-full mb-2 gap-2">
                        <div className="h-3 w-16 bg-gray-200 dark:bg-gray-800 rounded"></div>
                        <div className="h-2 w-20 bg-gray-200 dark:bg-gray-800 rounded"></div>
                      </div>
                      <div className="h-4 w-3/4 bg-gray-200 dark:bg-gray-800 rounded mb-2"></div>
                      <div className="h-3 w-full bg-gray-200 dark:bg-gray-800 rounded mb-3"></div>
                      <div className="flex justify-between items-center w-full mt-auto">
                        <div className="h-3 w-1/2 bg-gray-200 dark:bg-gray-800 rounded"></div>
                        <div className="h-4 w-16 bg-gray-200 dark:bg-gray-800 rounded-full"></div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredTickets.length === 0 ? (
                <div className="p-8 text-center text-xs font-bold text-gray-400 dark:text-gray-500">
                  No support tickets found.
                </div>
              ) : (
                filteredTickets.map((ticket) => {
                  const isActive =
                    selectedTicketId === ticket._id && !isEmailing;
                  const latestMessage =
                    ticket.messages[ticket.messages.length - 1];
                  const displayDate =
                    ticket.lastUpdated ||
                    latestMessage?.timestamp ||
                    ticket.messages?.[0]?.timestamp ||
                    ticket.createdAt;

                  const lastActivityTime = new Date(displayDate).getTime();
                  const remainingMs = SEVEN_DAYS_MS - (now - lastActivityTime);

                  // Check if ticket is re-opened
                  const hasAdminReply = ticket.messages?.some(
                    (m: any) => m.sender === "Admin",
                  );
                  const isReopened =
                    ticket.status === "Pending" &&
                    hasAdminReply &&
                    latestMessage?.sender !== "Admin";

                  return (
                    <button
                      key={ticket._id}
                      onClick={() => {
                        setSelectedTicketId(ticket._id);
                        setIsEmailing(false);
                      }}
                      className={`flex flex-col text-left p-4 sm:p-5 border-b border-gray-50 dark:border-gray-700/50 transition-colors w-full min-w-0 ${
                        isActive
                          ? "bg-blue-50/50 dark:bg-blue-900/20 border-l-4 border-l-blue-600"
                          : "bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 border-l-4 border-l-transparent"
                      }`}
                    >
                      <div className="flex items-start justify-between w-full mb-1 gap-2 min-w-0">
                        <span className="text-[10px] font-bold text-gray-400 dark:text-gray-500">
                          #{ticket.ticketId}
                        </span>
                        <span className="text-[9px] text-gray-400 font-medium whitespace-nowrap">
                          {formatManilaDate(displayDate)}
                        </span>
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-gray-800 dark:text-gray-100 line-clamp-1 mb-1 pr-2 break-words">
                        {ticket.subject}
                      </h3>
                      <p className="text-[10px] sm:text-[11px] text-gray-500 dark:text-gray-400 mb-3 line-clamp-1 break-words">
                        {latestMessage?.sender === "Admin"
                          ? "You: "
                          : `${ticket.userName}: `}
                        {latestMessage?.body}
                        {latestMessage?.attachments?.length > 0 && " 📎"}
                      </p>
                      <div className="flex items-center justify-between w-full mt-auto gap-2">
                        <span className="text-[10px] text-gray-500 truncate pr-2 flex-1">
                          {ticket.userEmail}
                        </span>
                        <div className="flex flex-wrap items-center justify-end gap-1.5 flex-shrink-0">
                          {isReopened && (
                            <span className="px-2 py-0.5 border rounded-full text-[9px] uppercase tracking-wider font-bold bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-900/30 dark:text-orange-400 dark:border-orange-800">
                              RE-OPENED BY USER
                            </span>
                          )}
                          {ticket.status === "Closed" &&
                            remainingMs > 0 &&
                            !viewArchived && (
                              <span className="text-[9px] font-bold text-gray-400 flex items-center gap-1">
                                ⏱ {formatRemainingTime(remainingMs)}
                              </span>
                            )}
                          <span
                            className={`px-2 py-0.5 border rounded-full text-[9px] uppercase tracking-wider font-bold ${getStatusColor(
                              ticket.status,
                            )}`}
                          >
                            {ticket.status}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}

              {/* Minimal Hidden / Toggle Button for Archived Tickets */}
              {!isLoading && (
                <div className="flex justify-center p-4 mt-auto border-t border-transparent flex-shrink-0 transition-opacity opacity-60 hover:opacity-100">
                  <button
                    onClick={() => {
                      setViewArchived(!viewArchived);
                      setIsLoading(true);
                      setSelectedTicketId(null);
                    }}
                    className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest font-bold text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                  >
                    <Icons.Archive />
                    {viewArchived
                      ? "Return to Active Tickets"
                      : "View Archived"}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* ── RIGHT COLUMN: DYNAMIC CONTENT ── */}
          <div
            className={`${
              !showMobileList ? "flex" : "hidden lg:flex"
            } flex-1 w-full max-w-full flex-col h-full bg-transparent overflow-hidden`}
          >
            {/* STATE 0: PLACEHOLDER */}
            {!selectedTicket && !isEmailing ? (
              <div className="flex flex-col items-center justify-center h-full text-center p-6 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm">
                <Icons.MailEmpty />
                <p className="mt-4 text-xs sm:text-sm font-medium text-gray-400 px-4">
                  Select a support ticket from the list to view the conversation
                  and reply.
                </p>
              </div>
            ) : isEmailing ? (
              /* STATE 1: COMPOSE EMAIL */
              <div className="flex flex-col h-full animate-in fade-in slide-in-from-bottom-2 duration-300 w-full max-w-full min-w-0">
                <div className="flex items-center justify-between mb-3 px-1 flex-shrink-0 w-full gap-2">
                  <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                    <button
                      onClick={handleBack}
                      className="lg:hidden flex-shrink-0 text-gray-800 dark:text-gray-200"
                    >
                      <Icons.ChevronLeft />
                    </button>
                    <h2 className="text-lg sm:text-xl font-bold text-gray-800 dark:text-gray-100 truncate">
                      Direct Communication
                    </h2>
                  </div>
                  <button
                    onClick={handleBack}
                    className="hidden lg:flex text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                  >
                    <Icons.X />
                  </button>
                </div>

                <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col w-full min-w-0 overflow-hidden h-full">
                  <div className="bg-blue-600 dark:bg-blue-900/80 rounded-t-xl px-4 sm:px-6 py-3 sm:py-4 text-white flex-shrink-0 w-full flex items-center justify-between">
                    <div>
                      <h1 className="text-lg sm:text-xl font-bold truncate flex items-center gap-2">
                        <Icons.Mail /> Send an Email via Brevo
                      </h1>
                      <p className="text-[10px] sm:text-[11px] text-blue-100 font-medium mt-0.5">
                        This email will be officially sent from
                        noreply@anchorai.site to the targeted user and mapped to
                        a ticket.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col w-full flex-1 overflow-y-auto">
                    {emailStatusMessage && (
                      <div
                        className={`mx-4 sm:mx-6 mt-4 p-3 rounded-xl text-xs font-bold text-center ${emailStatusMessage.type === "success" ? "bg-green-100 text-green-700 border border-green-200" : "bg-red-100 text-red-700 border border-red-200"}`}
                      >
                        {emailStatusMessage.text}
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row sm:items-center px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-100 dark:border-gray-700/50 gap-1.5 sm:gap-4 w-full">
                      <span className="w-full sm:w-24 font-bold text-gray-400 dark:text-gray-500 text-[10px] sm:text-[11px] tracking-wider uppercase flex-shrink-0">
                        To (Email)
                      </span>
                      <input
                        type="email"
                        value={emailRecipient}
                        onChange={(e) => setEmailRecipient(e.target.value)}
                        placeholder="user@example.com"
                        className="flex-1 text-xs sm:text-sm font-bold text-gray-800 dark:text-gray-100 placeholder-gray-300 dark:placeholder-gray-600 bg-transparent focus:outline-none w-full"
                      />
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-100 dark:border-gray-700/50 gap-1.5 sm:gap-4 w-full">
                      <span className="w-full sm:w-24 font-bold text-gray-400 dark:text-gray-500 text-[10px] sm:text-[11px] tracking-wider uppercase flex-shrink-0">
                        Subject
                      </span>
                      <input
                        type="text"
                        value={emailSubject}
                        onChange={(e) => setEmailSubject(e.target.value)}
                        placeholder="Enter email subject"
                        className="flex-1 text-xs sm:text-sm font-bold text-gray-800 dark:text-gray-100 placeholder-gray-300 dark:placeholder-gray-600 bg-transparent focus:outline-none w-full"
                      />
                    </div>

                    <div className="flex flex-col flex-1 p-4 sm:p-6 w-full min-w-0">
                      <span className="font-bold text-gray-400 dark:text-gray-500 text-[10px] sm:text-[11px] tracking-wider uppercase mb-3 sm:mb-4 flex-shrink-0">
                        Message
                      </span>
                      <textarea
                        value={emailBody}
                        onChange={(e) => setEmailBody(e.target.value)}
                        placeholder="Write your email message here. The AnchorAI logo and official footer will be applied automatically."
                        className="flex-1 min-h-[150px] w-full text-xs sm:text-sm text-gray-800 dark:text-gray-200 placeholder-gray-300 dark:placeholder-gray-600 bg-transparent resize-none focus:outline-none custom-scrollbar leading-relaxed"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end p-4 sm:p-5 border-t border-gray-50 dark:border-gray-700/50 flex-shrink-0 bg-gray-50/50 dark:bg-gray-800/50 rounded-b-xl w-full">
                    <button
                      onClick={handleSendCustomEmail}
                      disabled={
                        !emailRecipient ||
                        !emailSubject ||
                        !emailBody ||
                        isSendingEmail
                      }
                      className="flex items-center justify-center gap-1.5 px-4 sm:px-5 py-2 sm:py-2.5 bg-blue-600 text-white text-[11px] font-bold rounded-full shadow-sm hover:bg-blue-700 disabled:opacity-50 transition-colors w-full sm:w-auto"
                    >
                      {isSendingEmail ? <Icons.Spinner /> : <Icons.SendPlane />}{" "}
                      Send Email
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* STATE 2: VIEW TICKET CONVERSATION */
              <div className="flex flex-col h-full bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-300">
                {/* Chat Header */}
                <div className="bg-gray-50 dark:bg-gray-800/80 px-4 sm:px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex flex-col sm:flex-row sm:items-center justify-between gap-4 flex-shrink-0">
                  <div className="flex items-start gap-3">
                    <button
                      onClick={() => setSelectedTicketId(null)}
                      className="lg:hidden mt-1"
                    >
                      <Icons.ChevronLeft />
                    </button>
                    <div>
                      <h1 className="text-lg font-bold text-gray-800 dark:text-gray-100 mb-1 leading-snug">
                        {selectedTicket.subject}
                      </h1>
                      <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                        <span className="font-bold">
                          #{selectedTicket.ticketId}
                        </span>
                        <span>•</span>
                        <span>
                          {selectedTicket.userName} ({selectedTicket.userEmail})
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Status Dropdown */}
                  <div className="flex items-center gap-2">
                    {selectedTicket.status === "Pending" &&
                      selectedTicket.messages?.some(
                        (m: any) => m.sender === "Admin",
                      ) &&
                      selectedTicket.messages?.[
                        selectedTicket.messages.length - 1
                      ]?.sender !== "Admin" && (
                        <span className="px-2 py-1 border rounded-full text-[10px] uppercase tracking-wider font-bold bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-900/30 dark:text-orange-400 dark:border-orange-800">
                          Re-Opened by User
                        </span>
                      )}
                    <select
                      value={selectedTicket.status}
                      onChange={(e) => handleStatusChange(e.target.value)}
                      disabled={
                        isStatusChanging ||
                        selectedTicket.status === "Closed" ||
                        selectedTicket.status === "Archived"
                      }
                      className={`text-xs font-bold px-3 py-1.5 rounded-full border outline-none disabled:cursor-not-allowed disabled:opacity-50 ${getStatusColor(
                        selectedTicket.status,
                      )} ${selectedTicket.status !== "Closed" && selectedTicket.status !== "Archived" ? "cursor-pointer" : ""}`}
                    >
                      <option value="Pending" className="text-black">
                        Mark as Pending
                      </option>
                      <option value="Processing" className="text-black">
                        Mark as Processing
                      </option>
                      <option value="Closed" className="text-black">
                        Mark as Closed
                      </option>
                      {selectedTicket.status === "Archived" && (
                        <option value="Archived" className="text-black">
                          Archived
                        </option>
                      )}
                    </select>
                  </div>
                </div>

                {/* Chat Thread */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-white dark:bg-gray-900 flex flex-col gap-6">
                  {selectedTicket.messages.map((msg: any, idx: number) => {
                    const isAdmin = msg.sender === "Admin";
                    return (
                      <div
                        key={idx}
                        className={`flex flex-col w-full max-w-[85%] ${
                          isAdmin
                            ? "self-end items-end"
                            : "self-start items-start"
                        }`}
                      >
                        <div
                          className={`flex items-baseline gap-2 mb-1 ${
                            isAdmin ? "flex-row-reverse" : "flex-row"
                          }`}
                        >
                          <span className="text-[11px] font-bold text-gray-700 dark:text-gray-300">
                            {msg.senderName}
                          </span>
                          <span className="text-[9px] text-gray-400">
                            {formatManilaDate(msg.timestamp)}
                          </span>
                        </div>
                        <div
                          className={`px-4 py-3 rounded-2xl text-[13px] leading-relaxed whitespace-pre-wrap shadow-sm ${
                            isAdmin
                              ? "bg-blue-600 text-white rounded-tr-sm"
                              : "bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100 border border-gray-200 dark:border-gray-700 rounded-tl-sm"
                          }`}
                        >
                          {msg.body}

                          {/* ── Attachment Previews ── */}
                          {msg.attachments && msg.attachments.length > 0 && (
                            <div
                              className={`flex flex-wrap gap-2 mt-3 ${isAdmin ? "justify-end" : "justify-start"}`}
                            >
                              {msg.attachments.map(
                                (url: string, imgIdx: number) => (
                                  <img
                                    key={imgIdx}
                                    src={url}
                                    alt={`Attachment ${imgIdx + 1}`}
                                    onClick={() => setEnlargedImage(url)}
                                    className="w-24 h-24 sm:w-32 sm:h-32 object-cover rounded-xl cursor-pointer hover:opacity-90 border border-black/10 dark:border-white/10 transition-opacity shadow-sm"
                                    title="Click to enlarge"
                                  />
                                ),
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>

                {/* Reply Box Logic */}
                {selectedTicket.status === "Closed" ||
                selectedTicket.status === "Archived" ? (
                  <div className="p-4 sm:p-5 bg-gray-50 dark:bg-gray-800/80 border-t border-gray-100 dark:border-gray-700 flex-shrink-0">
                    <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-4 shadow-sm text-center">
                      <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                        🔒 This ticket is marked as{" "}
                        <strong>{selectedTicket.status}</strong>. Admin replies
                        are disabled. If the user replies, the ticket will
                        automatically reopen to Pending.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 sm:p-5 bg-gray-50 dark:bg-gray-800/80 border-t border-gray-100 dark:border-gray-700 flex-shrink-0">
                    <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl flex items-end p-2 shadow-sm focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500 transition-all">
                      <textarea
                        value={replyMessage}
                        onChange={(e) => setReplyMessage(e.target.value)}
                        placeholder="Type your reply here... (Sends officially via Brevo)"
                        className="flex-1 max-h-[120px] min-h-[44px] text-sm text-gray-800 dark:text-gray-200 bg-transparent resize-none focus:outline-none custom-scrollbar p-2"
                      />
                      <button
                        onClick={handleSendReply}
                        disabled={!replyMessage.trim() || isReplying}
                        className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 transition-colors ml-2 mb-0.5"
                      >
                        <Icons.SendPlane />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminSessionGuard>
  );
}
