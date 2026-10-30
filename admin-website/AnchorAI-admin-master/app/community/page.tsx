"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import AdminSessionGuard from "@/components/AdminSessionGuard";
import { io } from "socket.io-client";
import { createPortal } from "react-dom";

const API_URL = "https://mrkbcn04-anchorai-backend.hf.space/api";
const SOCKET_URL = "https://mrkbcn04-anchorai-backend.hf.space";
const HF_API_TOKEN = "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";

const ITEMS_PER_PAGE = 10;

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

// ── Icons ─────────────────────────────────────────────────────────────────
const Icons = {
  Search: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-5 h-5 text-gray-400"
    >
      <circle cx="11" cy="11" r="8"></circle>
      <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
    </svg>
  ),
  CheckCircle: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-4 h-4"
    >
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
      <polyline points="22 4 12 14.01 9 11.01"></polyline>
    </svg>
  ),
  XCircle: () => (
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
      <line x1="15" y1="9" x2="9" y2="15"></line>
      <line x1="9" y1="9" x2="15" y2="15"></line>
    </svg>
  ),
  Trash: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-4 h-4"
    >
      <polyline points="3 6 5 6 21 6"></polyline>
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
    </svg>
  ),
  MapPin: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-4 h-4"
    >
      <path d="M21 10c0 7-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
      <circle cx="12" cy="10" r="3"></circle>
    </svg>
  ),
  Shield: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-4 h-4"
    >
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
    </svg>
  ),
  Clock: () => (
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
      <polyline points="12 6 12 12 16 14"></polyline>
    </svg>
  ),
  Images: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-4 h-4"
    >
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
      <circle cx="8.5" cy="8.5" r="1.5"></circle>
      <polyline points="21 15 16 10 5 21"></polyline>
    </svg>
  ),
  Refresh: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-4 h-4"
    >
      <polyline points="23 4 23 10 17 10"></polyline>
      <polyline points="1 20 1 14 7 14"></polyline>
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
    </svg>
  ),
  MessageCircle: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-4 h-4"
    >
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
    </svg>
  ),
  ZoomIn: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-6 h-6"
    >
      <circle cx="11" cy="11" r="8"></circle>
      <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
      <line x1="11" y1="8" x2="11" y2="14"></line>
      <line x1="8" y1="11" x2="14" y2="11"></line>
    </svg>
  ),
  Close: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-6 h-6"
    >
      <line x1="18" y1="6" x2="6" y2="18"></line>
      <line x1="6" y1="6" x2="18" y2="18"></line>
    </svg>
  ),
};

// ── Types ─────────────────────────────────────────────────────────────────
type PostStatus = "Pending" | "Approved" | "Denied";

interface Post {
  id: string;
  accountId: string;
  author: string;
  authorEmail: string;
  barangay: string;
  title: string;
  description: string;
  timeLabel: string;
  status: PostStatus;
  images: string[];
  likes: string[];
  comments: any[];
}

interface ReportDetail {
  reportId: string;
  reportedBy: string;
  reportReason: string;
  timeLabel: string;
}

interface ReportedCommentGroup {
  commentId: string;
  postId: string;
  postTitle: string;
  author: string;
  authorEmail: string;
  text: string;
  attachedImage: string | null;
  timeLabel: string;
  reports: ReportDetail[];
}

// ── Helpers ────────────────────────────────────────────────────────────────
function normalizeStatus(apiStatus: string): PostStatus {
  const s = (apiStatus || "").toLowerCase().trim();
  if (s === "approved") return "Approved";
  if (s === "rejected" || s === "denied") return "Denied";
  return "Pending";
}

function statusToApi(uiStatus: "Approved" | "Denied"): string {
  return uiStatus === "Approved" ? "approved" : "rejected";
}

function getCommentId(c: any): string {
  return String(c._id ?? c.id ?? "");
}
function getCommentAuthor(c: any): string {
  return c.authorName ?? c.author ?? c.userName ?? "Unknown";
}
function getCommentAuthorEmail(c: any): string {
  return c.authorEmail ?? c.email ?? c.userEmail ?? "No email provided";
}
function getCommentText(c: any): string {
  return c.text ?? c.content ?? c.comment ?? "";
}
function getCommentImage(c: any): string | null {
  return c.attachedImage || c.image || null;
}
function getCommentTimeLabel(c: any): string {
  const raw = c.createdAt ?? c.timestamp ?? c.date;
  if (!raw) return "";
  const d = new Date(raw);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getPostCommentCount(post: Post): number {
  if (!post.comments) return 0;
  return post.comments.reduce(
    (acc, c) => acc + 1 + (c.replies?.length || 0),
    0,
  );
}

function ClientPortal({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return createPortal(children, document.body);
}

// ── Component ─────────────────────────────────────────────────────────────
export default function CommunityAdminPage() {
  const [activeTab, setActiveTab] = useState<"Posts" | "Reports">("Posts");

  // ── Modal State ──
  const [maximizedImage, setMaximizedImage] = useState<string | null>(null);

  // ── Post State ──
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoadingPosts, setIsLoadingPosts] = useState(true);

  const [isUpdating, setIsUpdating] = useState<string | null>(null);

  // Pagination & Filtering States
  const [postFilter, setPostFilter] = useState<
    "All" | "Pending" | "Approved" | "Denied"
  >("Pending");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalRecords, setTotalRecords] = useState(0);

  // ── Global Counts State ──
  const [counts, setCounts] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    denied: 0,
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [confirmDeletePost, setConfirmDeletePost] = useState(false);
  const [isDeletingPost, setIsDeletingPost] = useState<string | null>(null);
  const [confirmDeleteCommentId, setConfirmDeleteCommentId] = useState<
    string | null
  >(null);
  const [isDeletingComment, setIsDeletingComment] = useState<string | null>(
    null,
  );

  // ── Report State ──
  const [reports, setReports] = useState<ReportedCommentGroup[]>([]);
  const [isLoadingReports, setIsLoadingReports] = useState(true);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [isDismissingReport, setIsDismissingReport] = useState<string | null>(
    null,
  );
  const [isDeletingReport, setIsDeletingReport] = useState<string | null>(null);

  // ── Refs for socket callbacks to avoid stale closures ──
  const currentPageRef = useRef(currentPage);
  const searchRef = useRef(debouncedSearch);
  const filterRef = useRef(postFilter);

  useEffect(() => {
    currentPageRef.current = currentPage;
  }, [currentPage]);
  useEffect(() => {
    searchRef.current = debouncedSearch;
  }, [debouncedSearch]);
  useEffect(() => {
    filterRef.current = postFilter;
  }, [postFilter]);

  // ── Debounce Search Input ──
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch((prev) => {
        if (prev !== searchQuery) {
          setCurrentPage(1); // Reset page to 1 on new search
        }
        return searchQuery;
      });
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // ── Reset Page & Selection on Filter Change ──
  useEffect(() => {
    setCurrentPage(1);
    setSelectedPostId(null);
  }, [postFilter, activeTab]);

  // ── Data Fetchers ──────────────────────────────────────────────────────
  const fetchPosts = useCallback(
    async (page: number, search: string, status: string, silent = false) => {
      if (!silent) setIsLoadingPosts(true);
      try {
        let url = `${API_URL}/community/admin/posts?page=${page}&limit=${ITEMS_PER_PAGE}`;
        if (search) url += `&search=${encodeURIComponent(search)}`;

        if (status !== "All") {
          let apiStatus = status.toLowerCase();
          if (apiStatus === "denied") apiStatus = "rejected";
          url += `&status=${apiStatus}`;
        }

        const res = await fetch(url, {
          headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
          cache: "no-store",
        });
        const rawText = await res.text();

        if (!res.ok || !rawText.trim().startsWith("{")) return;

        const data = JSON.parse(rawText);
        if (data.success) {
          // RACE CONDITION FIX
          if (status !== filterRef.current) return;

          const mapped: Post[] = data.data.map((p: any) => ({
            id: String(p._id),
            accountId: p.accountId,
            author: p.authorName,
            authorEmail:
              p.authorEmail || p.email || p.userEmail || "No email provided",
            barangay: p.barangay,
            title: p.title,
            description: p.description,
            timeLabel: new Date(p.createdAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            }),
            status: normalizeStatus(p.status),
            images: p.images || [],
            likes: p.likes || [],
            comments: p.comments || [],
          }));

          setPosts(mapped);
          setTotalPages(data.totalPages || 1);
          setTotalRecords(
            data.totalPosts || data.totalRecords || mapped.length || 0,
          );

          if (data.counts) {
            setCounts({
              total: data.counts.total || 0,
              pending: data.counts.pending || 0,
              approved: data.counts.approved || 0,
              denied: data.counts.denied || 0,
            });
          }
        }
      } catch (error) {
        console.error("Error fetching admin posts:", error);
      } finally {
        if (!silent) setIsLoadingPosts(false);
      }
    },
    [],
  );

  const fetchReports = useCallback(async (silent = false) => {
    if (!silent) setIsLoadingReports(true);
    try {
      const res = await fetch(`${API_URL}/community/admin/reports`, {
        headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
        cache: "no-store",
      });
      const rawText = await res.text();

      if (!res.ok || !rawText.trim().startsWith("{")) return;

      const data = JSON.parse(rawText);
      if (data.success) {
        const mappedReports: ReportedCommentGroup[] = [];
        data.data.forEach((p: any) => {
          if (p.comments && p.comments.length > 0) {
            p.comments.forEach((c: any) => {
              if (c.reports && c.reports.length > 0) {
                const pendingReports = c.reports.filter(
                  (r: any) => r.status !== "resolved",
                );

                if (pendingReports.length > 0) {
                  mappedReports.push({
                    commentId: String(c._id),
                    postId: String(p._id),
                    postTitle: p.title,
                    author: c.authorName || c.author || c.userName || "Unknown",
                    authorEmail:
                      c.authorEmail ||
                      c.email ||
                      c.userEmail ||
                      "No email provided",
                    text: c.text || c.content || c.comment || "",
                    attachedImage: c.attachedImage || c.image || null,
                    timeLabel: new Date(
                      c.createdAt || Date.now(),
                    ).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    }),
                    reports: pendingReports.map((r: any) => ({
                      reportId: String(r._id),
                      reportedBy: r.reportedByName || "Unknown",
                      reportReason: r.reason || "No reason specified",
                      timeLabel: new Date(r.createdAt).toLocaleDateString(
                        "en-US",
                        { month: "short", day: "numeric" },
                      ),
                    })),
                  });
                }
              }

              if (c.replies && c.replies.length > 0) {
                c.replies.forEach((reply: any) => {
                  if (reply.reports && reply.reports.length > 0) {
                    const pendingReports = reply.reports.filter(
                      (r: any) => r.status !== "resolved",
                    );

                    if (pendingReports.length > 0) {
                      mappedReports.push({
                        commentId: String(reply._id),
                        postId: String(p._id),
                        postTitle: p.title,
                        author:
                          reply.authorName ||
                          reply.author ||
                          reply.userName ||
                          "Unknown",
                        authorEmail:
                          reply.authorEmail ||
                          reply.email ||
                          reply.userEmail ||
                          "No email provided",
                        text:
                          reply.text || reply.content || reply.comment || "",
                        attachedImage:
                          reply.attachedImage || reply.image || null,
                        timeLabel: new Date(
                          reply.createdAt || Date.now(),
                        ).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        }),
                        reports: pendingReports.map((r: any) => ({
                          reportId: String(r._id),
                          reportedBy: r.reportedByName || "Unknown",
                          reportReason: r.reason || "No reason specified",
                          timeLabel: new Date(r.createdAt).toLocaleDateString(
                            "en-US",
                            { month: "short", day: "numeric" },
                          ),
                        })),
                      });
                    }
                  }
                });
              }
            });
          }
        });
        setReports(mappedReports);
      }
    } catch (error) {
      console.error("Error fetching admin reports:", error);
    } finally {
      if (!silent) setIsLoadingReports(false);
    }
  }, []);

  // ── Trigger fetch when page, search, or status changes ──
  useEffect(() => {
    if (activeTab === "Posts") {
      fetchPosts(currentPage, debouncedSearch, postFilter);
    } else {
      fetchReports();
    }
  }, [
    currentPage,
    debouncedSearch,
    postFilter,
    activeTab,
    fetchPosts,
    fetchReports,
  ]);

  // ── ⚡ Real-Time Socket Integration ⚡ ──
  useEffect(() => {
    const socket = io(SOCKET_URL, {
      auth: { token: HF_API_TOKEN },
      extraHeaders: { Authorization: `Bearer ${HF_API_TOKEN}` },
    });

    socket.on("connect", () => {
      console.log("⚡ [SOCKET - COMMUNITY] Connected. Joining admin_room…");
      socket.emit("join_admin_room");
    });

    socket.io.on("reconnect", () => {
      socket.emit("join_admin_room");
      fetchPosts(
        currentPageRef.current,
        searchRef.current,
        filterRef.current,
        true,
      );
      fetchReports(true);
    });

    if (socket.connected) {
      socket.emit("join_admin_room");
    }

    let debounceTimer: NodeJS.Timeout;
    const silentRefresh = () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        fetchPosts(
          currentPageRef.current,
          searchRef.current,
          filterRef.current,
          true,
        );
        fetchReports(true);
      }, 500);
    };

    socket.on("community_update", silentRefresh);
    socket.on("new_report", silentRefresh);
    socket.on("report_resolved", silentRefresh);

    return () => {
      clearTimeout(debounceTimer);
      socket.disconnect();
    };
  }, [fetchPosts, fetchReports]);

  useEffect(() => {
    setConfirmDeletePost(false);
    setConfirmDeleteCommentId(null);
  }, [selectedPostId]);

  // ── Handlers for Posts ─────────────────────────────────────────────────
  const handleUpdatePostStatus = async (
    postId: string,
    newStatus: "Approved" | "Denied",
  ) => {
    setIsUpdating(postId);
    const adminSessionStr = sessionStorage.getItem("adminData");
    const adminData = adminSessionStr ? JSON.parse(adminSessionStr) : {};

    try {
      const res = await fetch(`${API_URL}/community/${postId}/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({
          status: statusToApi(newStatus),
          adminAccountId: adminData.accountId,
          adminUserName: adminData.userName,
          adminPosition: adminData.position,
        }),
      });
      const rawText = await res.text();
      if (!rawText.trim().startsWith("{")) return;

      const data = JSON.parse(rawText);
      if (data.success) {
        fetchPosts(
          currentPageRef.current,
          searchRef.current,
          filterRef.current,
          true,
        );
        setSelectedPostId(null);
      }
    } catch (error) {
      console.error("Error updating post status:", error);
    } finally {
      setIsUpdating(null);
    }
  };

  const handleDeletePost = async (postId: string) => {
    setIsDeletingPost(postId);
    const postToDelete = posts.find((p) => p.id === postId);
    const adminSessionStr = sessionStorage.getItem("adminData");
    const adminData = adminSessionStr ? JSON.parse(adminSessionStr) : {};

    try {
      const res = await fetch(`${API_URL}/community/${postId}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({
          accountId: postToDelete?.accountId,
          adminAccountId: adminData.accountId,
          adminUserName: adminData.userName,
          adminPosition: adminData.position,
        }),
      });
      const rawText = await res.text();
      if (!rawText.trim().startsWith("{")) return;

      const data = JSON.parse(rawText);
      if (data.success) {
        fetchPosts(
          currentPageRef.current,
          searchRef.current,
          filterRef.current,
          true,
        );
        setSelectedPostId(null);
      }
    } catch (error) {
      console.error("Error deleting post:", error);
    } finally {
      setIsDeletingPost(null);
      setConfirmDeletePost(false);
    }
  };

  const handleDeleteComment = async (postId: string, commentId: string) => {
    setIsDeletingComment(commentId);
    const adminSessionStr = sessionStorage.getItem("adminData");
    const adminData = adminSessionStr ? JSON.parse(adminSessionStr) : {};

    try {
      const res = await fetch(
        `${API_URL}/community/${postId}/comments/${commentId}`,
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${HF_API_TOKEN}`,
          },
          body: JSON.stringify({
            adminAccountId: adminData.accountId,
            adminUserName: adminData.userName,
            adminPosition: adminData.position,
          }),
        },
      );
      const rawText = await res.text();
      if (!rawText.trim().startsWith("{")) return;

      const data = JSON.parse(rawText);
      if (data.success) {
        setPosts((prev) =>
          prev.map((p) =>
            p.id === postId
              ? {
                  ...p,
                  comments: p.comments.filter(
                    (c) => getCommentId(c) !== commentId,
                  ),
                }
              : p,
          ),
        );
      }
    } catch (error) {
      console.error("Error deleting comment:", error);
    } finally {
      setIsDeletingComment(null);
      setConfirmDeleteCommentId(null);
    }
  };

  const handleDeleteReply = async (
    postId: string,
    commentId: string,
    replyId: string,
  ) => {
    setIsDeletingComment(replyId);
    const adminSessionStr = sessionStorage.getItem("adminData");
    const adminData = adminSessionStr ? JSON.parse(adminSessionStr) : {};

    try {
      const res = await fetch(
        `${API_URL}/community/${postId}/comments/${commentId}/replies/${replyId}`,
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${HF_API_TOKEN}`,
          },
          body: JSON.stringify({
            adminAccountId: adminData.accountId,
            adminUserName: adminData.userName,
            adminPosition: adminData.position,
          }),
        },
      );
      const rawText = await res.text();
      if (!rawText.trim().startsWith("{")) return;

      const data = JSON.parse(rawText);
      if (data.success) {
        setPosts((prev) =>
          prev.map((p) => {
            if (p.id !== postId) return p;
            return {
              ...p,
              comments: p.comments.map((c) => {
                if (getCommentId(c) !== commentId) return c;
                return {
                  ...c,
                  replies: (c.replies || []).filter(
                    (r: any) => getCommentId(r) !== replyId,
                  ),
                };
              }),
            };
          }),
        );
      }
    } catch (error) {
      console.error("Error deleting reply:", error);
    } finally {
      setIsDeletingComment(null);
      setConfirmDeleteCommentId(null);
    }
  };

  const selectedPost = posts.find((p) => p.id === selectedPostId);

  // ── Handlers for Reports ───────────────────────────────────────────────

  const handleDismissAllReports = async (commentId: string) => {
    const reportGroup = reports.find((r) => r.commentId === commentId);
    if (!reportGroup) return;

    setIsDismissingReport(commentId);

    const adminSessionStr = sessionStorage.getItem("adminData");
    const adminData = adminSessionStr ? JSON.parse(adminSessionStr) : {};

    try {
      await Promise.all(
        reportGroup.reports.map((rep) =>
          fetch(`${API_URL}/community/report/${rep.reportId}/resolve`, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${HF_API_TOKEN}`,
            },
            body: JSON.stringify({
              action: "Keep",
              adminAccountId: adminData.accountId,
              adminUserName: adminData.userName,
              adminPosition: adminData.position,
            }),
          }),
        ),
      );

      setReports((prev) => prev.filter((r) => r.commentId !== commentId));
      setSelectedReportId(null);
    } catch (error) {
      console.error("Error dismissing reports:", error);
    } finally {
      setIsDismissingReport(null);
    }
  };

  const handleDeleteReportedComment = async (commentId: string) => {
    const reportGroup = reports.find((r) => r.commentId === commentId);
    if (!reportGroup || reportGroup.reports.length === 0) return;

    setIsDeletingReport(commentId);

    const adminSessionStr = sessionStorage.getItem("adminData");
    const adminData = adminSessionStr ? JSON.parse(adminSessionStr) : {};

    try {
      const reportId = reportGroup.reports[0].reportId;

      const res = await fetch(
        `${API_URL}/community/report/${reportId}/resolve`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${HF_API_TOKEN}`,
          },
          body: JSON.stringify({
            action: "Delete",
            adminAccountId: adminData.accountId,
            adminUserName: adminData.userName,
            adminPosition: adminData.position,
          }),
        },
      );

      const data = await res.json();
      if (data.success) {
        setReports((prev) => prev.filter((r) => r.commentId !== commentId));
        if (selectedReportId === commentId) setSelectedReportId(null);
      }
    } catch (error) {
      console.error("Error deleting reported comment:", error);
    } finally {
      setIsDeletingReport(null);
    }
  };

  const filteredReports = reports.filter(
    (r) =>
      r.text.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.author.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.reports.some((rep) =>
        rep.reportReason.toLowerCase().includes(searchQuery.toLowerCase()),
      ),
  );

  const selectedReport = reports.find((r) => r.commentId === selectedReportId);

  // ── UI Helpers ─────────────────────────────────────────────────────────
  const getStatusColor = (status: string) => {
    switch (status) {
      case "Approved":
        return "text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/30";
      case "Denied":
        return "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/30";
      default:
        return "text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-900/30";
    }
  };

  const pendingReportCount = reports.reduce(
    (acc, curr) => acc + curr.reports.length,
    0,
  );

  const paginationBtnClass =
    "text-[10px] lg:text-[11px] font-bold text-[#c83b4c] disabled:opacity-40 transition-opacity px-2";
  const pageNumClass = (active: boolean) =>
    `w-5 h-5 lg:w-6 lg:h-6 rounded text-[9px] lg:text-[11px] font-bold transition-colors flex items-center justify-center ${active ? "bg-[#c83b4c] text-white shadow-sm" : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"}`;

  // ── Defensive Local Filter ──
  const displayPosts = posts.filter((post) => {
    if (postFilter === "All") return true;
    return post.status === postFilter;
  });

  const getActiveCount = () => {
    if (searchQuery) return totalRecords;
    if (postFilter === "Pending") return counts.pending;
    if (postFilter === "Approved") return counts.approved;
    if (postFilter === "Denied") return counts.denied;
    return counts.total;
  };
  const activeLabel = postFilter === "All" ? "Posts" : `${postFilter} Posts`;

  // ── Render ─────────────────────────────────────────────────────────────
  return (
    <AdminSessionGuard>
      <div className="flex flex-col w-full min-h-screen bg-transparent p-4 md:p-6 font-sans">
        {/* Unified Loading Overlay Actions */}
        <ActionLoading
          isOpen={!!isUpdating}
          message="Updating Post Status..."
        />
        <ActionLoading isOpen={!!isDeletingPost} message="Deleting Post..." />
        <ActionLoading
          isOpen={!!isDeletingComment}
          message="Deleting Comment / Reply..."
        />
        <ActionLoading
          isOpen={!!isDismissingReport}
          message="Dismissing Reports..."
        />
        <ActionLoading
          isOpen={!!isDeletingReport}
          message="Deleting Reported Comment..."
        />

        {/* FULLSCREEN IMAGE MODAL */}
        {maximizedImage && (
          <ClientPortal>
            <div
              className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/90 backdrop-blur-sm p-4 animate-in fade-in duration-200"
              onClick={() => setMaximizedImage(null)}
            >
              <button
                onClick={() => setMaximizedImage(null)}
                className="absolute top-6 right-6 p-2 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors backdrop-blur-md"
              >
                <Icons.Close />
              </button>
              <img
                src={maximizedImage}
                alt="Maximized view"
                className="max-w-full max-h-full object-contain rounded-lg shadow-2xl scale-in-center animate-in zoom-in-95 duration-200"
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          </ClientPortal>
        )}

        {/* TOP BAR & FILTERS */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4 bg-white dark:bg-gray-900 p-4 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex bg-gray-50 dark:bg-gray-800 p-1 rounded-xl border border-gray-200 dark:border-gray-700 w-full md:w-auto">
            <button
              onClick={() => {
                setActiveTab("Posts");
                setSelectedPostId(null);
              }}
              className={`flex-1 md:flex-none px-6 py-2 rounded-lg text-sm font-semibold transition-all ${activeTab === "Posts" ? "bg-white dark:bg-gray-700 text-[#bc3243] dark:text-red-400 shadow-sm" : "text-gray-500 hover:text-gray-700 dark:text-gray-400"}`}
            >
              Posts
            </button>
            <button
              onClick={() => {
                setActiveTab("Reports");
                setSelectedReportId(null);
              }}
              className={`flex-1 md:flex-none px-6 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2 ${activeTab === "Reports" ? "bg-white dark:bg-gray-700 text-[#bc3243] dark:text-red-400 shadow-sm" : "text-gray-500 hover:text-gray-700 dark:text-gray-400"}`}
            >
              Reported Comments
              {pendingReportCount > 0 && (
                <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full leading-none">
                  {pendingReportCount}
                </span>
              )}
            </button>
          </div>

          <div className="flex flex-col md:flex-row items-center gap-3 w-full md:w-auto">
            {activeTab === "Posts" && (
              <div className="flex bg-gray-50 dark:bg-gray-800 p-1 rounded-xl border border-gray-200 dark:border-gray-700 overflow-x-auto hide-scrollbar w-full md:w-auto">
                {(["Pending", "Approved", "Denied", "All"] as const).map(
                  (filter) => {
                    let count = 0;
                    if (filter === "All") count = counts.total;
                    if (filter === "Pending") count = counts.pending;
                    if (filter === "Approved") count = counts.approved;
                    if (filter === "Denied") count = counts.denied;

                    return (
                      <button
                        key={filter}
                        onClick={() => setPostFilter(filter)}
                        className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${postFilter === filter ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm" : "text-gray-500 dark:text-gray-400 hover:text-gray-700"}`}
                      >
                        {filter}{" "}
                        <span className="ml-1 opacity-60">({count})</span>
                      </button>
                    );
                  },
                )}
              </div>
            )}
            <div className="relative w-full md:w-64">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Icons.Search />
              </div>
              <input
                type="text"
                className="pl-10 pr-4 py-2 w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#bc3243]/50 transition-all dark:text-white"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* MAIN CONTENT SPLIT */}
        <div className="flex flex-col xl:flex-row gap-6 h-[700px] xl:h-[calc(100vh-160px)] items-start w-full">
          {/* LEFT PANEL: LIST */}
          <div
            className={`w-full xl:w-[450px] flex-col h-full bg-transparent ${selectedPostId || selectedReportId ? "hidden xl:flex" : "flex"}`}
          >
            <div className="flex justify-between items-center px-2 mb-4 shrink-0">
              <div>
                <h2 className="text-lg font-bold text-gray-800 dark:text-white">
                  {activeTab === "Posts"
                    ? `Total ${activeLabel}: ${getActiveCount()}`
                    : `Reported Comments (${filteredReports.length})`}
                </h2>
              </div>
              <button
                onClick={() =>
                  activeTab === "Posts"
                    ? fetchPosts(
                        currentPage,
                        debouncedSearch,
                        postFilter,
                        false,
                      )
                    : fetchReports(false)
                }
                className="p-1.5 rounded-lg text-gray-400 hover:text-[#bc3243] hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                title="Refresh"
              >
                <Icons.Refresh />
              </button>
            </div>

            <div className="flex-1 flex flex-col min-h-0">
              <div className="flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar pb-2">
                {activeTab === "Posts" ? (
                  isLoadingPosts ? (
                    <div className="flex flex-col gap-3 pr-2">
                      {[1, 2, 3, 4].map((i) => (
                        <div
                          key={i}
                          className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-4 animate-pulse"
                        >
                          <div className="flex justify-between items-start mb-2">
                            <div className="h-4 w-16 bg-gray-200 dark:bg-gray-800 rounded-md"></div>
                            <div className="h-3 w-20 bg-gray-200 dark:bg-gray-800 rounded-md"></div>
                          </div>
                          <div className="h-5 w-3/4 bg-gray-200 dark:bg-gray-800 rounded-md mb-2"></div>
                          <div className="h-3 w-1/2 bg-gray-200 dark:bg-gray-800 rounded-md mb-4"></div>
                          <div className="flex justify-between items-center mt-3 pt-3 border-t border-gray-100 dark:border-gray-800">
                            <div className="h-3 w-24 bg-gray-200 dark:bg-gray-800 rounded-md"></div>
                            <div className="flex gap-2">
                              <div className="h-3 w-8 bg-gray-200 dark:bg-gray-800 rounded-md"></div>
                              <div className="h-3 w-8 bg-gray-200 dark:bg-gray-800 rounded-md"></div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : displayPosts.length === 0 ? (
                    <div className="text-center py-10">
                      <p className="text-gray-500 dark:text-gray-400 font-medium">
                        No posts found.
                      </p>
                    </div>
                  ) : (
                    displayPosts.map((post) => (
                      <div
                        key={post.id}
                        className={`bg-white dark:bg-gray-900 rounded-xl border p-4 transition-all duration-200 ${selectedPostId === post.id ? "border-[#bc3243] dark:border-red-500 shadow-md ring-1 ring-[#bc3243]/10" : "border-gray-200 dark:border-gray-800 hover:border-[#bc3243]/50 hover:shadow-sm cursor-pointer"}`}
                        onClick={() => setSelectedPostId(post.id)}
                      >
                        <div className="flex justify-between items-start mb-2">
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${getStatusColor(post.status)}`}
                          >
                            {post.status}
                          </span>
                          <span className="text-xs text-gray-400 flex items-center gap-1">
                            <Icons.Clock /> {post.timeLabel}
                          </span>
                        </div>
                        <h3 className="font-bold text-gray-900 dark:text-white leading-tight mb-1 line-clamp-2">
                          {post.title}
                        </h3>
                        <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1 mb-2">
                          <Icons.MapPin /> {post.barangay}
                        </p>
                        <div className="flex justify-between items-center mt-3 pt-3 border-t border-gray-100 dark:border-gray-800">
                          <span className="text-xs font-medium text-gray-600 dark:text-gray-300">
                            By {post.author}
                          </span>
                          <div className="flex items-center gap-3">
                            <span className="text-xs text-gray-400 flex items-center gap-1">
                              ❤️ {post.likes.length}
                            </span>
                            {post.images.length > 0 && (
                              <span className="text-xs text-[#bc3243] flex items-center gap-1">
                                <Icons.Images /> {post.images.length}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  )
                ) : isLoadingReports ? (
                  <div className="flex flex-col gap-3 pr-2">
                    {[1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-4 animate-pulse"
                      >
                        <div className="flex items-center gap-2 mb-2">
                          <div className="h-4 w-20 bg-gray-200 dark:bg-gray-800 rounded-md"></div>
                          <div className="h-3 w-16 bg-gray-200 dark:bg-gray-800 rounded-md"></div>
                        </div>
                        <div className="h-8 w-full bg-gray-200 dark:bg-gray-800 rounded-md mb-2"></div>
                        <div className="flex flex-col gap-1 mt-2">
                          <div className="h-3 w-3/4 bg-gray-200 dark:bg-gray-800 rounded-md"></div>
                          <div className="h-3 w-1/2 bg-gray-200 dark:bg-gray-800 rounded-md"></div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : filteredReports.length === 0 ? (
                  <div className="text-center py-10">
                    <p className="text-gray-500 dark:text-gray-400 font-medium">
                      No reported comments.
                    </p>
                  </div>
                ) : (
                  filteredReports.map((reportGroup) => (
                    <div
                      key={reportGroup.commentId}
                      className={`bg-white dark:bg-gray-900 rounded-xl border p-4 transition-all duration-200 ${selectedReportId === reportGroup.commentId ? "border-[#bc3243] dark:border-red-500 shadow-md ring-1 ring-[#bc3243]/10" : "border-gray-200 dark:border-gray-800 hover:border-[#bc3243]/50 cursor-pointer"}`}
                      onClick={() => setSelectedReportId(reportGroup.commentId)}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-[10px] font-bold uppercase text-red-600 bg-red-50 dark:bg-red-900/30 dark:text-red-400 px-2 py-0.5 rounded-md flex items-center gap-1">
                          <Icons.Shield /> {reportGroup.reports.length} Report
                          {reportGroup.reports.length > 1 ? "s" : ""}
                        </span>
                        <span className="text-xs text-gray-400">
                          {reportGroup.timeLabel}
                        </span>
                      </div>
                      <p className="text-sm italic text-gray-700 dark:text-gray-300 line-clamp-2 mb-2 border-l-2 border-gray-300 dark:border-gray-600 pl-2">
                        "{reportGroup.text}"
                      </p>
                      <div className="text-xs text-gray-500 mt-2 flex flex-col gap-1">
                        <span>
                          <strong className="text-gray-700 dark:text-gray-300">
                            Latest Reason:
                          </strong>{" "}
                          {reportGroup.reports[0].reportReason}
                        </span>
                        <span>
                          <strong className="text-gray-700 dark:text-gray-300">
                            Author:
                          </strong>{" "}
                          {reportGroup.author}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Pagination block */}
              {activeTab === "Posts" && !isLoadingPosts && totalPages > 0 && (
                <div className="flex flex-wrap items-center justify-center gap-2 py-3 mt-2 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm shrink-0">
                  <button
                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                    className={paginationBtnClass}
                  >
                    &larr; Prev
                  </button>

                  <div className="flex flex-wrap gap-1 mx-1">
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

          {/* RIGHT PANEL: PREVIEW & ACTIONS */}
          <div
            className={`flex-1 w-full h-full bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm relative overflow-hidden flex-col ${!selectedPostId && !selectedReportId ? "hidden xl:flex" : "flex"}`}
          >
            {activeTab === "Posts" ? (
              selectedPost ? (
                <div className="flex flex-col h-full animate-in fade-in slide-in-from-right-4">
                  <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-800 flex justify-between items-center shrink-0 bg-gray-50 dark:bg-gray-800/50">
                    <div>
                      <h2 className="font-bold text-gray-900 dark:text-white">
                        Post Review
                      </h2>
                      <p className="text-xs text-gray-500">
                        Review user submission before publishing.
                      </p>
                    </div>
                    <button
                      className="xl:hidden text-gray-500"
                      onClick={() => setSelectedPostId(null)}
                    >
                      Close
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center font-bold text-gray-600 dark:text-gray-300">
                          {selectedPost.author.charAt(0)}
                        </div>
                        <div className="flex flex-col">
                          <p className="font-semibold text-sm text-gray-900 dark:text-white leading-tight">
                            {selectedPost.author}
                          </p>
                          <p className="text-[10px] text-gray-500 font-medium break-all">
                            {selectedPost.authorEmail}
                          </p>
                          <p className="text-xs text-gray-400 mt-0.5">
                            {selectedPost.timeLabel}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`text-xs font-bold uppercase px-3 py-1 rounded-lg ${getStatusColor(selectedPost.status)}`}
                      >
                        {selectedPost.status}
                      </span>
                    </div>

                    <div className="mb-6">
                      <p className="text-xs text-[#bc3243] font-bold bg-red-50 dark:bg-red-900/20 inline-flex items-center gap-1 px-2 py-1 rounded-md mb-3">
                        <Icons.MapPin /> {selectedPost.barangay}
                      </p>
                      <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                        {selectedPost.title}
                      </h3>
                      <p className="text-gray-600 dark:text-gray-300 text-sm leading-relaxed whitespace-pre-wrap">
                        {selectedPost.description}
                      </p>
                    </div>

                    {selectedPost.images.length > 0 && (
                      <div>
                        <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3 border-t border-gray-100 dark:border-gray-800 pt-4">
                          Attached Photos ({selectedPost.images.length}/5)
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {selectedPost.images.map((img, idx) => (
                            <div
                              key={idx}
                              className="relative group cursor-pointer"
                              onClick={() => setMaximizedImage(img)}
                            >
                              <img
                                src={img}
                                alt={`Attachment ${idx + 1}`}
                                className="w-full h-48 object-cover rounded-xl border border-gray-200 dark:border-gray-700"
                              />
                              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl flex items-center justify-center">
                                <div className="text-white">
                                  <Icons.ZoomIn />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="mt-4 border-t border-gray-100 dark:border-gray-800 pt-4 flex gap-4">
                      <span className="text-xs text-gray-400">
                        ❤️ {selectedPost.likes.length} likes
                      </span>
                      <span className="text-xs text-gray-400">
                        💬 {getPostCommentCount(selectedPost)} comments
                      </span>
                    </div>

                    <div className="mt-4 border-t border-gray-100 dark:border-gray-800 pt-4">
                      <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                        <Icons.MessageCircle /> Comments (
                        {getPostCommentCount(selectedPost)})
                      </h4>
                      {selectedPost.comments.length === 0 ? (
                        <p className="text-xs text-gray-400 dark:text-gray-500 italic">
                          No comments on this post yet.
                        </p>
                      ) : (
                        <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar pr-1 -mr-1">
                          {selectedPost.comments.map((comment: any) => {
                            const commentId = getCommentId(comment);
                            const isConfirming =
                              confirmDeleteCommentId === commentId;
                            return (
                              <div key={commentId}>
                                {/* Top Level Comment */}
                                <div className="flex items-start gap-3 bg-gray-50 dark:bg-gray-800/50 rounded-xl p-3 border border-gray-100 dark:border-gray-800">
                                  <div className="w-7 h-7 shrink-0 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center font-bold text-gray-600 dark:text-gray-300 text-[11px]">
                                    {getCommentAuthor(comment)
                                      .charAt(0)
                                      .toUpperCase()}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-start justify-between gap-2">
                                      <div className="flex flex-col min-w-0">
                                        <p className="text-xs font-semibold text-gray-900 dark:text-white truncate">
                                          {getCommentAuthor(comment)}
                                        </p>
                                        <p className="text-[9px] text-gray-400 truncate">
                                          {getCommentAuthorEmail(comment)}
                                        </p>
                                      </div>
                                      <span className="text-[10px] text-gray-400 shrink-0 mt-0.5">
                                        {getCommentTimeLabel(comment)}
                                      </span>
                                    </div>
                                    <p className="text-xs text-gray-600 dark:text-gray-300 mt-1 whitespace-pre-wrap break-words">
                                      {getCommentText(comment)}
                                    </p>

                                    {getCommentImage(comment) && (
                                      <div
                                        className="mt-2 relative inline-block group cursor-pointer"
                                        onClick={() =>
                                          setMaximizedImage(
                                            getCommentImage(comment)!,
                                          )
                                        }
                                      >
                                        <img
                                          src={getCommentImage(comment)!}
                                          alt="Attached to comment"
                                          className="max-h-32 w-auto rounded-lg border border-gray-200 dark:border-gray-700 object-contain"
                                        />
                                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center">
                                          <div className="text-white">
                                            <Icons.ZoomIn />
                                          </div>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                  {isConfirming ? (
                                    <div className="flex items-center gap-1 shrink-0">
                                      <button
                                        onClick={() =>
                                          handleDeleteComment(
                                            selectedPost.id,
                                            commentId,
                                          )
                                        }
                                        title="Confirm delete"
                                        className="p-1.5 rounded-lg bg-red-600 text-white hover:bg-red-700 transition-colors"
                                      >
                                        <Icons.CheckCircle />
                                      </button>
                                      <button
                                        onClick={() =>
                                          setConfirmDeleteCommentId(null)
                                        }
                                        title="Cancel"
                                        className="p-1.5 rounded-lg bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
                                      >
                                        <Icons.XCircle />
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      onClick={() =>
                                        setConfirmDeleteCommentId(commentId)
                                      }
                                      title="Delete comment"
                                      className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 shrink-0 transition-colors"
                                    >
                                      <Icons.Trash />
                                    </button>
                                  )}
                                </div>

                                {/* Render Branch/Replies Array under the Top Level Comment */}
                                {comment.replies &&
                                  comment.replies.length > 0 && (
                                    <div className="mt-2 ml-10 space-y-2 border-l-2 border-gray-100 dark:border-gray-800 pl-4">
                                      {comment.replies.map((reply: any) => {
                                        const replyId = getCommentId(reply);
                                        const isReplyConfirming =
                                          confirmDeleteCommentId === replyId;

                                        return (
                                          <div
                                            key={replyId}
                                            className="flex items-start gap-3 bg-gray-50/50 dark:bg-gray-800/30 rounded-xl p-3 border border-gray-100 dark:border-gray-800"
                                          >
                                            <div className="w-6 h-6 shrink-0 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center font-bold text-gray-600 dark:text-gray-300 text-[10px]">
                                              {getCommentAuthor(reply)
                                                .charAt(0)
                                                .toUpperCase()}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                              <div className="flex items-start justify-between gap-2">
                                                <div className="flex flex-col min-w-0">
                                                  <p className="text-xs font-semibold text-gray-900 dark:text-white truncate">
                                                    {getCommentAuthor(reply)}
                                                  </p>
                                                  <p className="text-[9px] text-gray-400 truncate">
                                                    {getCommentAuthorEmail(
                                                      reply,
                                                    )}
                                                  </p>
                                                </div>
                                                <span className="text-[10px] text-gray-400 shrink-0 mt-0.5">
                                                  {getCommentTimeLabel(reply)}
                                                </span>
                                              </div>
                                              <p className="text-[11px] text-gray-600 dark:text-gray-300 mt-1 whitespace-pre-wrap break-words">
                                                {getCommentText(reply)}
                                              </p>

                                              {getCommentImage(reply) && (
                                                <div
                                                  className="mt-2 relative inline-block group cursor-pointer"
                                                  onClick={() =>
                                                    setMaximizedImage(
                                                      getCommentImage(reply)!,
                                                    )
                                                  }
                                                >
                                                  <img
                                                    src={
                                                      getCommentImage(reply)!
                                                    }
                                                    alt="Attached to reply"
                                                    className="max-h-24 w-auto rounded-lg border border-gray-200 dark:border-gray-700 object-contain"
                                                  />
                                                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center">
                                                    <div className="text-white">
                                                      <Icons.ZoomIn />
                                                    </div>
                                                  </div>
                                                </div>
                                              )}
                                            </div>
                                            {isReplyConfirming ? (
                                              <div className="flex items-center gap-1 shrink-0">
                                                <button
                                                  onClick={() =>
                                                    handleDeleteReply(
                                                      selectedPost.id,
                                                      commentId,
                                                      replyId,
                                                    )
                                                  }
                                                  title="Confirm delete reply"
                                                  className="p-1 rounded-lg bg-red-600 text-white hover:bg-red-700 transition-colors"
                                                >
                                                  <Icons.CheckCircle />
                                                </button>
                                                <button
                                                  onClick={() =>
                                                    setConfirmDeleteCommentId(
                                                      null,
                                                    )
                                                  }
                                                  title="Cancel"
                                                  className="p-1 rounded-lg bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
                                                >
                                                  <Icons.XCircle />
                                                </button>
                                              </div>
                                            ) : (
                                              <button
                                                onClick={() =>
                                                  setConfirmDeleteCommentId(
                                                    replyId,
                                                  )
                                                }
                                                title="Delete reply"
                                                className="p-1 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 shrink-0 transition-colors"
                                              >
                                                <Icons.Trash />
                                              </button>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="p-4 border-t border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 flex gap-3 shrink-0">
                    {confirmDeletePost ? (
                      <div className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/50 rounded-xl px-4 py-3">
                        <p className="text-xs text-red-700 dark:text-red-400 font-medium flex items-center">
                          Permanently delete this post? This can't be undone.
                        </p>
                        <div className="flex gap-2 shrink-0">
                          <button
                            onClick={() => setConfirmDeletePost(false)}
                            className="flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-white dark:hover:bg-gray-800 border border-gray-200 dark:border-gray-700 transition-colors"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={() => handleDeletePost(selectedPost.id)}
                            className="flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs font-semibold bg-red-600 text-white hover:bg-red-700 flex justify-center items-center gap-1.5 transition-colors"
                          >
                            <Icons.Trash /> Yes, Delete
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        {selectedPost.status === "Pending" ? (
                          <button
                            onClick={() =>
                              handleUpdatePostStatus(selectedPost.id, "Denied")
                            }
                            className={`flex-1 py-3 rounded-xl bg-white dark:bg-gray-800 border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 font-semibold text-sm flex justify-center items-center gap-2 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors`}
                          >
                            <Icons.XCircle /> Deny Post
                          </button>
                        ) : (
                          <button
                            onClick={() => setConfirmDeletePost(true)}
                            className="flex-1 py-3 rounded-xl bg-red-600 text-white font-semibold text-sm flex justify-center items-center gap-2 hover:bg-red-700 transition-colors shadow-sm"
                          >
                            <Icons.Trash /> Delete Post
                          </button>
                        )}
                        {selectedPost.status === "Approved" ? (
                          <button
                            onClick={() =>
                              handleUpdatePostStatus(selectedPost.id, "Denied")
                            }
                            className={`flex-1 py-3 rounded-xl bg-white dark:bg-gray-800 border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 font-semibold text-sm flex justify-center items-center gap-2 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors`}
                          >
                            <Icons.XCircle /> Deny Post
                          </button>
                        ) : (
                          <button
                            onClick={() =>
                              handleUpdatePostStatus(
                                selectedPost.id,
                                "Approved",
                              )
                            }
                            className={`flex-1 py-3 rounded-xl bg-[#bc3243] text-white font-semibold text-sm flex justify-center items-center gap-2 hover:bg-[#a32838] transition-colors shadow-sm`}
                          >
                            <Icons.CheckCircle /> Approve & Publish
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-gray-400 dark:text-gray-600 p-6 text-center">
                  <Icons.MapPin />
                  <p className="mt-2 font-medium">
                    Select a post from the left to review its details.
                  </p>
                </div>
              )
            ) : selectedReport ? (
              <div className="flex flex-col h-full animate-in fade-in slide-in-from-right-4">
                <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-800 flex justify-between items-center shrink-0 bg-red-50 dark:bg-red-900/10">
                  <div className="flex items-center gap-2">
                    <div className="text-red-500">
                      <Icons.Shield />
                    </div>
                    <div>
                      <h2 className="font-bold text-red-700 dark:text-red-400">
                        Review Reported Comment
                      </h2>
                      <p className="text-xs text-red-500/80 dark:text-red-400/80">
                        This comment has {selectedReport.reports.length} pending
                        report{selectedReport.reports.length > 1 ? "s" : ""}.
                      </p>
                    </div>
                  </div>
                  <button
                    className="xl:hidden text-gray-500"
                    onClick={() => setSelectedReportId(null)}
                  >
                    Close
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
                  <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 border border-gray-200 dark:border-gray-700 mb-6">
                    <p className="text-xs text-gray-500 uppercase font-bold tracking-wider mb-2">
                      Original Post Context
                    </p>
                    <p className="font-medium text-gray-700 dark:text-gray-300">
                      "{selectedReport.postTitle}"
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500 uppercase font-bold tracking-wider mb-2">
                      Reported Comment
                    </p>
                    <div className="border border-red-200 dark:border-red-900/50 rounded-xl p-5 bg-white dark:bg-gray-900 relative">
                      <div className="flex items-start gap-3 mb-3 border-b border-gray-100 dark:border-gray-800 pb-3">
                        <div className="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center font-bold text-gray-600 text-xs">
                          {selectedReport.author.charAt(0)}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <p className="font-bold text-sm text-gray-900 dark:text-white leading-tight">
                            {selectedReport.author}
                          </p>
                          <p className="text-[10px] text-gray-500 font-medium break-all">
                            {selectedReport.authorEmail}
                          </p>
                          <p className="text-xs text-gray-400 mt-0.5">
                            {selectedReport.timeLabel}
                          </p>
                        </div>
                      </div>
                      <p className="text-gray-800 dark:text-gray-200 text-base">
                        {selectedReport.text}
                      </p>

                      {selectedReport.attachedImage && (
                        <div
                          className="mt-3 relative inline-block group cursor-pointer"
                          onClick={() =>
                            setMaximizedImage(selectedReport.attachedImage!)
                          }
                        >
                          <img
                            src={selectedReport.attachedImage}
                            alt="Reported Attachment"
                            className="max-h-48 w-auto rounded-lg border border-gray-200 dark:border-gray-700 object-contain"
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center">
                            <div className="text-white">
                              <Icons.ZoomIn />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-6">
                    <p className="text-xs text-gray-500 uppercase font-bold tracking-wider mb-2">
                      User Reports ({selectedReport.reports.length})
                    </p>
                    <div className="space-y-3">
                      {selectedReport.reports.map((rep) => (
                        <div
                          key={rep.reportId}
                          className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-3 border border-gray-100 dark:border-gray-700"
                        >
                          <p className="font-semibold text-gray-900 dark:text-white text-sm mb-1">
                            {rep.reportReason}
                          </p>
                          <div className="flex justify-between items-center text-[11px] text-gray-500">
                            <span>
                              Reported by:{" "}
                              <span className="font-medium text-gray-700 dark:text-gray-300">
                                {rep.reportedBy}
                              </span>
                            </span>
                            <span>{rep.timeLabel}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="p-4 border-t border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 flex gap-3 shrink-0">
                  <button
                    onClick={() =>
                      handleDismissAllReports(selectedReport.commentId)
                    }
                    className="flex-1 py-3 rounded-xl bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 font-semibold text-sm flex justify-center items-center gap-2 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                  >
                    <Icons.CheckCircle /> Dismiss All (Keep Comment)
                  </button>
                  <button
                    onClick={() =>
                      handleDeleteReportedComment(selectedReport.commentId)
                    }
                    className="flex-1 py-3 rounded-xl bg-red-600 text-white font-semibold text-sm flex justify-center items-center gap-2 hover:bg-red-700 transition-colors shadow-sm"
                  >
                    <Icons.Trash /> Delete Comment
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-gray-400 dark:text-gray-600 p-6 text-center">
                <Icons.Shield />
                <p className="mt-2 font-medium">
                  Select a reported comment to review the violation.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminSessionGuard>
  );
}
