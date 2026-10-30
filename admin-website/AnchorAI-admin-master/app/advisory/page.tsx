"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import SaveAsDraftNotice from "../../components/SaveAsDraftNotice";
import SendAdvisoryNotice from "../../components/SendAdvisoryNotice";
import AppMaintainanceWarning from "../../components/AppMaintainanceWarning";
import SystemAdvisoryConfirm from "../../components/SystemAdvisoryConfirm";
import AppMaintainanceDone from "../../components/AppMaintainanceDone";
import AdvisoryDeleteWarning from "../../components/AdvisoryDeleteWarning";
import AdminSessionGuard from "@/components/AdminSessionGuard";
import HyperlinkModal from "../../components/HyperlinkModal";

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
  PencilEdit: () => (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
      <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" />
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
  Flag: () => (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className="w-12 h-12 text-gray-300"
    >
      <path d="M14.4 6L14 4H5v17h2v-7h5.6l.4 2h7V6z" />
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
  ChevronLeft: () => (
    <svg
      viewBox="0 0 20 20"
      fill="currentColor"
      className="w-6 h-6 text-gray-600 hover:text-black"
    >
      <path
        fillRule="evenodd"
        d="M12.707 5.293a1 1 0 0 1 0 1.414L9.414 10l3.293 3.293a1 1 0 0 1-1.414 1.414l-4-4a1 1 0 0 1 0-1.414l4-4a1 1 0 0 1 1.414 0z"
        clipRule="evenodd"
      />
    </svg>
  ),
  Archive: () => (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
      <path d="M20.54 5.23l-1.39-1.68C18.88 3.21 18.47 3 18 3H6c-.47 0-.88.21-1.16.55L3.46 5.23C3.17 5.57 3 6.02 3 6.5V19c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V6.5c0-.48-.17-.93-.46-1.27zM6.24 5h11.52l.83 1H5.42l.82-1zM5 19V8h14v11H5zm6-5.5l-2.88-2.88 1.41-1.42L11 10.59V6h2v4.59l1.46-1.47 1.41 1.42L13 13.5z" />
    </svg>
  ),
  Restore: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-4 h-4"
    >
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  ),
  SaveDisk: () => (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
      <path d="M17 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2V7l-4-4zm-5 16c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3zm3-10H5V5h10v4z" />
    </svg>
  ),
  SendPlane: () => (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
      <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
    </svg>
  ),
  Spinner: () => (
    <svg
      className="animate-spin w-4 h-4 text-gray-400"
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
  Activity: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-4 h-4"
    >
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
    </svg>
  ),
  Globe: () => (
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
      <line x1="2" y1="12" x2="22" y2="12"></line>
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
    </svg>
  ),
  Link: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-4 h-4"
    >
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
    </svg>
  ),
};

// ── Reusable Rich Text Editor Component ────────────────────────────────────────
const RichTextEditor = ({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
}) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);
  const [savedRange, setSavedRange] = useState<Range | null>(null);

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value || "";
    }
  }, []);

  const execCmd = (cmd: string, arg: string | undefined = undefined) => {
    document.execCommand(cmd, false, arg);
    editorRef.current?.focus();
    if (editorRef.current) onChange(editorRef.current.innerHTML);
  };

  const handleAddLinkClick = () => {
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      setSavedRange(selection.getRangeAt(0));
    } else {
      setSavedRange(null);
    }
    setIsLinkModalOpen(true);
  };

  const handleConfirmLink = (url: string) => {
    setIsLinkModalOpen(false);
    if (url && url !== "https://" && url.trim() !== "") {
      const selection = window.getSelection();
      if (selection && savedRange) {
        selection.removeAllRanges();
        selection.addRange(savedRange);
      }
      execCmd("createLink", url);
    }
  };

  return (
    <div className="flex flex-col border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden w-full bg-white dark:bg-gray-900 focus-within:border-[#c83b4c] dark:focus-within:border-red-500 transition-colors">
      <HyperlinkModal
        isOpen={isLinkModalOpen}
        onClose={() => setIsLinkModalOpen(false)}
        onConfirm={handleConfirmLink}
      />
      <div className="flex flex-wrap items-center gap-1 p-1.5 sm:p-2 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <button
          type="button"
          onClick={() => execCmd("bold")}
          className="w-7 h-7 flex items-center justify-center hover:bg-gray-200 dark:hover:bg-gray-700 rounded text-gray-700 dark:text-gray-300 font-bold"
          title="Bold"
        >
          B
        </button>
        <button
          type="button"
          onClick={() => execCmd("italic")}
          className="w-7 h-7 flex items-center justify-center hover:bg-gray-200 dark:hover:bg-gray-700 rounded text-gray-700 dark:text-gray-300 italic font-serif"
          title="Italic"
        >
          I
        </button>
        <button
          type="button"
          onClick={() => execCmd("underline")}
          className="w-7 h-7 flex items-center justify-center hover:bg-gray-200 dark:hover:bg-gray-700 rounded text-gray-700 dark:text-gray-300 underline"
          title="Underline"
        >
          U
        </button>
        <button
          type="button"
          onClick={() => execCmd("strikeThrough")}
          className="w-7 h-7 flex items-center justify-center hover:bg-gray-200 dark:hover:bg-gray-700 rounded text-gray-700 dark:text-gray-300 line-through"
          title="Strikethrough"
        >
          S
        </button>
        <div className="w-px h-4 bg-gray-300 dark:bg-gray-600 mx-1"></div>
        <button
          type="button"
          onClick={() => execCmd("insertUnorderedList")}
          className="px-2 h-7 flex items-center justify-center hover:bg-gray-200 dark:hover:bg-gray-700 rounded text-gray-700 dark:text-gray-300 text-xs font-medium"
          title="Bullet List"
        >
          • List
        </button>
        <div className="w-px h-4 bg-gray-300 dark:bg-gray-600 mx-1"></div>
        <button
          type="button"
          onClick={handleAddLinkClick}
          className="px-2 h-7 flex items-center gap-1 justify-center hover:bg-gray-200 dark:hover:bg-gray-700 rounded text-[#c83b4c] dark:text-red-400 text-xs font-medium"
          title="Insert Hyperlink"
        >
          <Icons.Link /> Link
        </button>
      </div>
      <div
        ref={editorRef}
        contentEditable
        onInput={(e) => onChange(e.currentTarget.innerHTML)}
        className="rich-text-content p-3 sm:p-4 min-h-[150px] text-xs sm:text-sm text-gray-700 dark:text-gray-300 bg-transparent focus:outline-none custom-scrollbar overflow-y-auto w-full leading-relaxed"
        data-placeholder={placeholder}
      />
    </div>
  );
};

const stripHtml = (html: string) => {
  return html
    ? html
        .replace(/<[^>]*>?/gm, " ")
        .replace(/\s+/g, " ")
        .trim()
    : "";
};

// ✅ Added Archived to filters
const filters = [
  "All",
  "Emergency Alert",
  "Update",
  "Maintenance",
  "General",
  "Drafts",
  "Archived",
];

const formatManilaDate = (dateString: string | Date) => {
  if (!dateString) return "Unknown Date";
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return "Invalid Date";
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Manila",
    month: "2-digit",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  })
    .format(d)
    .replace(", ", " - ")
    .replace(" AM", "AM")
    .replace(" PM", "PM");
};

export default function AdvisoryPage() {
  const [advisories, setAdvisories] = useState<any[]>([]);
  const [activeFilter, setActiveFilter] = useState("All");
  const [selectedAdvisoryId, setSelectedAdvisoryId] = useState<string | null>(
    null,
  );
  const [isDataLoading, setIsDataLoading] = useState(true);

  // Compose/Edit States
  const [isComposing, setIsComposing] = useState(false);
  const [editingAdvisoryId, setEditingAdvisoryId] = useState<string | null>(
    null,
  );

  // Earthquake Check States
  const [isCheckingEarthquakes, setIsCheckingEarthquakes] = useState(false);
  const [eqLoading, setEqLoading] = useState(false);
  const [eqResult, setEqResult] = useState<any | null>(null);
  const [eqCheckType, setEqType] = useState<"bulacan" | "latest" | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");

  // App Status State
  const [isAppActive, setIsAppActive] = useState(true);
  const [isStatusLoading, setIsStatusLoading] = useState(true);

  // Loading States
  const [isSendAdvisoryLoading, setIsSendAdvisoryLoading] = useState(false);
  const [isSystemLoadingOpen, setIsSystemLoadingOpen] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);

  // General Modals
  const [isDraftModalOpen, setIsDraftModalOpen] = useState(false);
  const [isSendModalOpen, setIsSendModalOpen] = useState(false);
  const [isArchiveWarningOpen, setIsArchiveWarningOpen] = useState(false);

  // Maintenance Workflow Modals
  const [isMaintenanceWarningOpen, setIsMaintenanceWarningOpen] =
    useState(false);
  const [isSystemConfirmOpen, setIsSystemConfirmOpen] = useState(false);
  const [isMaintenanceDoneOpen, setIsMaintenanceDoneOpen] = useState(false);

  // Compose Form Fields
  const [composeCategory, setComposeCategory] = useState("General");
  const [composeSubject, setComposeSubject] = useState("");
  const [composeBody, setComposeBody] = useState("");
  const [isScrolling, setIsScrolling] = useState(true);

  // ✅ Toggle endpoints based on filter
  const fetchAdvisories = useCallback(
    async (filterToFetch = activeFilter) => {
      setIsDataLoading(true);
      try {
        const endpoint =
          filterToFetch === "Archived"
            ? `${API_URL}/api/admin/advisories/archived`
            : `${API_URL}/api/admin/advisories`;

        const res = await fetch(endpoint, {
          headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
        });
        if (res.ok) {
          const data = await res.json();
          const formatted = data.advisories.map((a: any) => {
            const plainTextBody = stripHtml(a.body);
            return {
              id: a._id,
              title: a.subject,
              rawDate: a.createdAt,
              date: formatManilaDate(a.createdAt),
              category: a.category,
              snippet:
                plainTextBody.slice(0, 60) +
                (plainTextBody.length > 60 ? "..." : ""),
              body: a.body,
              status: a.status,
            };
          });
          setAdvisories(formatted);
        }
      } catch (e) {
        console.error("Failed to fetch advisories", e);
      } finally {
        setIsDataLoading(false);
      }
    },
    [activeFilter],
  );

  useEffect(() => {
    fetchAdvisories();
  }, []); // Run on mount

  useEffect(() => {
    const fetchAppStatus = async () => {
      try {
        const response = await fetch(`${API_URL}/api/admin/get-app-status`, {
          headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
        });
        if (response.ok) {
          const data = await response.json();
          setIsAppActive(data.status === "online");
        }
      } catch (error) {
        console.error("Error fetching app status:", error);
      } finally {
        setIsStatusLoading(false);
      }
    };
    fetchAppStatus();
  }, []);

  useEffect(() => {
    let scrollTimeout: NodeJS.Timeout;
    const handleScroll = () => {
      setIsScrolling(true);
      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => setIsScrolling(false), 3000);
    };
    window.addEventListener("scroll", handleScroll, true);
    scrollTimeout = setTimeout(() => setIsScrolling(false), 3000);
    return () => {
      window.removeEventListener("scroll", handleScroll, true);
      clearTimeout(scrollTimeout);
    };
  }, []);

  const selectedAdvisory = advisories.find((a) => a.id === selectedAdvisoryId);
  const showMobileList =
    !isComposing && !selectedAdvisory && !isCheckingEarthquakes;

  const filteredAdvisories = advisories
    .filter((a) => {
      const sq = searchQuery.toLowerCase();
      const matchesSearch =
        a.category.toLowerCase().includes(sq) ||
        a.title.toLowerCase().includes(sq);

      // ✅ Handle local filters (Archived and All handled via API split)
      const matchesFilter =
        activeFilter === "All" || activeFilter === "Archived"
          ? true
          : activeFilter === "Drafts"
            ? a.status === "Draft"
            : a.category === activeFilter;

      return matchesSearch && matchesFilter;
    })
    .sort((a, b) => {
      const dateA = new Date(a.rawDate).getTime();
      const dateB = new Date(b.rawDate).getTime();
      return sortOrder === "desc" ? dateB - dateA : dateA - dateB;
    });

  const handleCompose = () => {
    setIsComposing(true);
    setIsCheckingEarthquakes(false);
    setSelectedAdvisoryId(null);
    setEditingAdvisoryId(null);
    setComposeCategory("General");
    setComposeSubject("");
    setComposeBody("");
  };

  const handleOpenEarthquakes = () => {
    setIsCheckingEarthquakes(true);
    setIsComposing(false);
    setSelectedAdvisoryId(null);
    setEditingAdvisoryId(null);
    setEqResult(null);
  };

  const handleEdit = () => {
    if (!selectedAdvisory) return;
    setComposeCategory(selectedAdvisory.category);
    setComposeSubject(selectedAdvisory.title);
    setComposeBody(selectedAdvisory.body);
    setEditingAdvisoryId(selectedAdvisory.id);
    setIsComposing(true);
    setIsCheckingEarthquakes(false);
  };

  const handleSelect = (id: string) => {
    setSelectedAdvisoryId(id);
    setIsComposing(false);
    setIsCheckingEarthquakes(false);
  };

  const handleBack = () => {
    setIsComposing(false);
    setIsCheckingEarthquakes(false);
    setSelectedAdvisoryId(null);
    setEditingAdvisoryId(null);
  };

  const handleArchiveClick = () => {
    setIsArchiveWarningOpen(true);
  };

  // ─── MANUAL EARTHQUAKE CHECKERS ──────────────────────────────────────────
  const handleTriggerBulacanCheck = async () => {
    setEqLoading(true);
    setEqResult(null);
    setEqType("bulacan");
    try {
      const res = await fetch(`${API_URL}/api/admin/trigger-earthquake-check`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${HF_API_TOKEN}`,
          "Content-Type": "application/json",
        },
      });
      const data = await res.json();
      setEqResult(data);
      if (data.success) fetchAdvisories(activeFilter);
    } catch (err: any) {
      setEqResult({
        success: false,
        error: err.message || "Failed to trigger earthquake check.",
      });
    } finally {
      setEqLoading(false);
    }
  };

  const handleTriggerLatestRealCheck = async () => {
    setEqLoading(true);
    setEqResult(null);
    setEqType("latest");
    try {
      const res = await fetch(`${API_URL}/api/admin/test-real-earthquake`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${HF_API_TOKEN}`,
          "Content-Type": "application/json",
        },
      });
      const data = await res.json();
      setEqResult(data);
      if (data.success) fetchAdvisories(activeFilter);
    } catch (err: any) {
      setEqResult({
        success: false,
        error: err.message || "Failed to trigger test earthquake.",
      });
    } finally {
      setEqLoading(false);
    }
  };

  // ─── SAVE ADVISORY TO DB ──────────────────────────────────────────────────
  const saveToDatabase = async (status: "Draft" | "Sent") => {
    try {
      const adminSessionStr = sessionStorage.getItem("adminData");
      const adminData = adminSessionStr ? JSON.parse(adminSessionStr) : {};
      const adminId = adminData.accountId || "System";

      const payload = {
        id: editingAdvisoryId,
        createdBy: adminId,
        category: composeCategory,
        subject: composeSubject,
        body: composeBody,
        status: status,
        adminAccountId: adminData.accountId,
        adminUserName: adminData.userName,
        adminPosition: adminData.position,
      };

      await fetch(`${API_URL}/api/admin/advisories`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${HF_API_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      fetchAdvisories(activeFilter);
    } catch (e) {
      console.error("Failed to save advisory", e);
    }
  };

  const handleSaveDraft = async () => {
    if (!composeSubject) return;
    setIsSavingDraft(true);
    await saveToDatabase("Draft");
    setIsSavingDraft(false);
    setIsDraftModalOpen(true);
    handleBack();
  };

  const handleSendAdvisory = async () => {
    if (!composeSubject || !composeBody) return;
    setIsSendAdvisoryLoading(true);
    await saveToDatabase("Sent");
    setIsSendAdvisoryLoading(false);
    setIsSendModalOpen(true);
    handleBack();
  };

  // ─── ARCHIVE ADVISORY ──────────────────────────────────────────────────────
  const confirmArchive = async () => {
    if (selectedAdvisoryId) {
      setIsArchiving(true);
      const adminSessionStr = sessionStorage.getItem("adminData");
      const adminData = adminSessionStr ? JSON.parse(adminSessionStr) : {};

      try {
        await fetch(
          `${API_URL}/api/admin/advisories/${selectedAdvisoryId}/archive`,
          {
            method: "PUT",
            headers: {
              Authorization: `Bearer ${HF_API_TOKEN}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              adminAccountId: adminData.accountId,
              adminUserName: adminData.userName,
              adminPosition: adminData.position,
            }),
          },
        );

        setAdvisories(advisories.filter((a) => a.id !== selectedAdvisoryId));
        setSelectedAdvisoryId(null);
      } catch (e) {
        console.error("Archive failed", e);
      } finally {
        setIsArchiving(false);
      }
    }
    setIsArchiveWarningOpen(false);
  };

  // ─── RESTORE ADVISORY ──────────────────────────────────────────────────────
  const handleRestoreAdvisory = async () => {
    if (selectedAdvisoryId) {
      setIsRestoring(true);
      const adminSessionStr = sessionStorage.getItem("adminData");
      const adminData = adminSessionStr ? JSON.parse(adminSessionStr) : {};

      try {
        await fetch(
          `${API_URL}/api/admin/advisories/${selectedAdvisoryId}/restore`,
          {
            method: "PUT",
            headers: {
              Authorization: `Bearer ${HF_API_TOKEN}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              adminAccountId: adminData.accountId,
              adminUserName: adminData.userName,
              adminPosition: adminData.position,
            }),
          },
        );

        setAdvisories(advisories.filter((a) => a.id !== selectedAdvisoryId));
        setSelectedAdvisoryId(null);
      } catch (e) {
        console.error("Restore failed", e);
      } finally {
        setIsRestoring(false);
      }
    }
  };

  // ─── UPDATE APP STATUS (Maintenance Toggle) ──────────────────────────────
  const updateAppStatus = async (status: "online" | "maintenance") => {
    try {
      const adminSessionStr = sessionStorage.getItem("adminData");
      const adminData = adminSessionStr ? JSON.parse(adminSessionStr) : {};
      const payload = {
        status: status,
        adminAccountId: adminData.accountId,
        adminUserName: adminData.userName,
        adminPosition: adminData.position,
      };

      const res = await fetch(`${API_URL}/api/admin/set-app-status`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify(payload),
      });

      if (res.ok) setIsAppActive(status === "online");
    } catch (error) {
      console.error("Failed to update app status", error);
    }
  };

  const handleAppStatusToggle = () => {
    if (isStatusLoading) return;
    if (isAppActive) {
      setIsMaintenanceWarningOpen(true);
    } else {
      setIsMaintenanceDoneOpen(true);
    }
  };

  const handleMaintenanceConfirm = async () => {
    setIsMaintenanceWarningOpen(false);
    setIsSystemLoadingOpen(true);
    await updateAppStatus("maintenance");
    setIsSystemLoadingOpen(false);
    setIsSystemConfirmOpen(true);
  };

  const handleMaintenanceDoneConfirm = async () => {
    setIsMaintenanceDoneOpen(false);
    setIsSystemLoadingOpen(true);
    await updateAppStatus("online");
    setIsSystemLoadingOpen(false);
  };

  return (
    <AdminSessionGuard>
      <div className="flex-1 flex flex-col gap-4 sm:gap-6 w-full max-w-full relative pb-8">
        <style
          dangerouslySetInnerHTML={{
            __html: `
          ::-webkit-scrollbar, .custom-scrollbar::-webkit-scrollbar, .table-scrollbar::-webkit-scrollbar { width: 5px; height: 5px; }
          ::-webkit-scrollbar-track, .custom-scrollbar::-webkit-scrollbar-track, .table-scrollbar::-webkit-scrollbar-track { background: transparent; }
          ::-webkit-scrollbar-thumb, .custom-scrollbar::-webkit-scrollbar-thumb, .table-scrollbar::-webkit-scrollbar-thumb {
            background-color: ${isScrolling ? "#d1d5db" : "transparent"}; 
            border-radius: 10px; transition: background-color 0.3s ease;
          }
          .dark ::-webkit-scrollbar-thumb, .dark .custom-scrollbar::-webkit-scrollbar-thumb { background-color: ${isScrolling ? "#4b5563" : "transparent"}; }
          ::-webkit-scrollbar-button, .custom-scrollbar::-webkit-scrollbar-button, .table-scrollbar::-webkit-scrollbar-button { display: none; }
          
          /* Rich Text Display Styles */
          .rich-text-content ul, .rendered-rich-text ul { list-style-type: disc; padding-left: 1.5rem; margin-top: 0.25rem; margin-bottom: 0.25rem; }
          .rich-text-content ol, .rendered-rich-text ol { list-style-type: decimal; padding-left: 1.5rem; margin-top: 0.25rem; margin-bottom: 0.25rem; }
          .rich-text-content b, .rich-text-content strong, .rendered-rich-text b, .rendered-rich-text strong { font-weight: bold; }
          .rich-text-content i, .rich-text-content em, .rendered-rich-text i, .rendered-rich-text em { font-style: italic; }
          .rich-text-content a, .rendered-rich-text a { color: #3b82f6; text-decoration: underline; cursor: pointer; }
          .rich-text-content:empty:before { content: attr(data-placeholder); color: #9ca3af; pointer-events: none; display: block; }
        `,
          }}
        />

        {/* Action Loading States */}
        <ActionLoading
          isOpen={isSendAdvisoryLoading}
          message="Sending Advisory..."
        />
        <ActionLoading
          isOpen={isSystemLoadingOpen}
          message="Updating App Status..."
        />
        <ActionLoading isOpen={isArchiving} message="Archiving Advisory..." />
        <ActionLoading isOpen={isRestoring} message="Restoring to Drafts..." />
        <ActionLoading isOpen={isSavingDraft} message="Saving Draft..." />

        {/* General Modals */}
        <SaveAsDraftNotice
          isOpen={isDraftModalOpen}
          onClose={() => setIsDraftModalOpen(false)}
        />
        <SendAdvisoryNotice
          isOpen={isSendModalOpen}
          onClose={() => setIsSendModalOpen(false)}
        />
        <AdvisoryDeleteWarning
          isOpen={isArchiveWarningOpen}
          onClose={() => setIsArchiveWarningOpen(false)}
          onConfirm={confirmArchive}
          advisoryTitle={selectedAdvisory?.title}
        />

        {/* Maintenance Workflow Modals */}
        <AppMaintainanceWarning
          isOpen={isMaintenanceWarningOpen}
          onClose={() => setIsMaintenanceWarningOpen(false)}
          onConfirm={handleMaintenanceConfirm}
        />
        <SystemAdvisoryConfirm
          isOpen={isSystemConfirmOpen}
          onClose={() => setIsSystemConfirmOpen(false)}
        />
        <AppMaintainanceDone
          isOpen={isMaintenanceDoneOpen}
          onClose={() => setIsMaintenanceDoneOpen(false)}
          onConfirm={handleMaintenanceDoneConfirm}
        />

        {/* ── Top Action Bar ── */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 w-full flex-shrink-0 pr-2 lg:pr-0">
          <div className="relative flex-1 w-full max-w-full min-w-0">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400 dark:text-gray-500">
              <Icons.Search />
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Advisory by category or subject..."
              className="w-full pl-10 sm:pl-11 pr-4 py-3 sm:py-3.5 text-xs sm:text-sm border border-gray-100 dark:border-gray-700 rounded-2xl focus:outline-none focus:border-[#c83b4c] dark:focus:border-red-500 focus:ring-1 focus:ring-[#c83b4c] bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 shadow-sm transition-all"
            />
          </div>

          <div className="flex items-center gap-3 bg-white dark:bg-gray-900 px-4 sm:px-5 py-3 sm:py-3.5 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm w-full sm:w-auto justify-between sm:justify-start flex-shrink-0">
            <span className="text-xs sm:text-sm font-bold text-gray-700 dark:text-gray-200 whitespace-nowrap">
              App Status:
            </span>
            {isStatusLoading ? (
              <Icons.Spinner />
            ) : (
              <>
                <button
                  onClick={handleAppStatusToggle}
                  className={`relative inline-flex h-5 sm:h-6 w-9 sm:w-11 items-center rounded-full transition-colors focus:outline-none ${isAppActive ? "bg-green-500" : "bg-gray-300 dark:bg-gray-600"}`}
                >
                  <span
                    className={`inline-block h-3.5 sm:h-4 w-3.5 sm:w-4 transform rounded-full bg-white transition-transform ${isAppActive ? "translate-x-5 sm:translate-x-6" : "translate-x-1"}`}
                  />
                </button>
                <span
                  className={`text-[11px] sm:text-xs font-bold w-20 sm:w-24 text-right sm:text-left ${isAppActive ? "text-green-500 dark:text-green-400" : "text-gray-500 dark:text-gray-400"}`}
                >
                  {isAppActive ? "Active" : "Maintenance"}
                </span>
              </>
            )}
          </div>
        </div>

        {/* ── Main Content Split View ── */}
        <div className="flex flex-col xl:flex-row items-start gap-4 xl:gap-6 w-full max-w-full">
          {/* ── LEFT COLUMN: ADVISORY LIST ── */}
          <div
            className={`${showMobileList ? "flex" : "hidden lg:flex"} w-full xl:w-[450px] max-w-full bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm flex-col flex-shrink-0 overflow-hidden`}
          >
            <div className="flex items-center justify-between p-4 sm:p-5 border-b border-gray-50 dark:border-gray-700/50 flex-shrink-0 gap-2">
              <h2 className="text-lg sm:text-xl font-bold text-gray-800 dark:text-gray-100">
                Advisories
              </h2>
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  onClick={handleOpenEarthquakes}
                  className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-full text-[10px] sm:text-[11px] font-bold transition-all border whitespace-nowrap ${isCheckingEarthquakes ? "bg-red-50 dark:bg-red-950/50 border-[#c83b4c] text-[#c83b4c] dark:text-red-400" : "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:border-[#c83b4c] hover:text-[#c83b4c] dark:hover:text-red-400"}`}
                >
                  <Icons.Activity />{" "}
                  <span className="hidden sm:inline">Check</span>
                </button>
                <button
                  onClick={handleCompose}
                  className="flex items-center gap-1 sm:gap-1.5 bg-[#c83b4c] text-white px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-[10px] sm:text-[11px] font-bold shadow-sm hover:bg-red-700 transition-colors whitespace-nowrap"
                >
                  <Icons.PencilEdit /> Compose
                </button>
              </div>
            </div>

            <div className="flex items-start justify-between gap-2 px-4 sm:px-5 py-3 sm:py-4 border-b border-gray-50 dark:border-gray-700/50 flex-shrink-0 min-w-0">
              <div className="flex flex-wrap items-center gap-2 flex-1 pb-1">
                {filters.map((filter) => (
                  <button
                    key={filter}
                    onClick={() => {
                      setActiveFilter(filter);
                      fetchAdvisories(filter); // ✅ Fetch immediately on switch
                    }}
                    className={`px-3 py-1.5 rounded-full text-[10px] sm:text-[11px] font-bold transition-colors whitespace-nowrap flex-shrink-0 ${activeFilter === filter ? "bg-[#c83b4c] text-white shadow-sm border border-[#c83b4c]" : "bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-gray-700 hover:border-[#c83b4c] hover:bg-gray-50 dark:hover:bg-gray-700"}`}
                  >
                    {filter === "Emergency Alert" ? "Emergency" : filter}
                  </button>
                ))}
              </div>
              <button
                onClick={() =>
                  setSortOrder((s) => (s === "desc" ? "asc" : "desc"))
                }
                className="text-gray-400 dark:text-gray-500 hover:text-[#c83b4c] dark:hover:text-red-400 flex items-center gap-1 transition-colors px-3 py-1.5 rounded-full hover:bg-red-50 dark:hover:bg-gray-800 flex-shrink-0 border-l border-gray-100 dark:border-gray-700 mt-0.5"
              >
                <Icons.FilterMenu />
                <span className="text-[9px] sm:text-[10px] font-bold whitespace-nowrap">
                  {sortOrder === "desc" ? "Newest" : "Oldest"}
                </span>
              </button>
            </div>

            <div className="flex flex-col min-w-0 max-h-[600px] overflow-y-auto">
              {isDataLoading ? (
                <div className="flex flex-col min-w-0">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div
                      key={i}
                      className="flex flex-col p-4 sm:p-5 border-b border-gray-50 dark:border-gray-700/50 w-full animate-pulse"
                    >
                      <div className="flex items-start justify-between w-full mb-2 gap-2">
                        <div className="h-4 w-2/3 bg-gray-200 dark:bg-gray-800 rounded-md"></div>
                        <div className="h-3 w-16 bg-gray-200 dark:bg-gray-800 rounded-md"></div>
                      </div>
                      <div className="h-3 w-full bg-gray-200 dark:bg-gray-800 rounded-md mb-1"></div>
                      <div className="h-3 w-4/5 bg-gray-200 dark:bg-gray-800 rounded-md mb-4"></div>
                      <div className="flex items-center justify-between w-full mt-auto gap-2">
                        <div className="h-4 w-16 bg-gray-200 dark:bg-gray-800 rounded-full"></div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredAdvisories.length === 0 ? (
                <div className="p-8 text-center text-xs font-bold text-gray-400 dark:text-gray-500">
                  No advisories found.
                </div>
              ) : (
                filteredAdvisories.map((advisory) => {
                  const isActive = selectedAdvisoryId === advisory.id;
                  return (
                    <button
                      key={advisory.id}
                      onClick={() => handleSelect(advisory.id)}
                      className={`flex flex-col text-left p-4 sm:p-5 border-b border-gray-50 dark:border-gray-700/50 transition-colors w-full min-w-0 ${isActive ? "bg-red-50/50 dark:bg-red-900/20 border-l-4 border-l-[#c83b4c]" : "bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 border-l-4 border-l-transparent"}`}
                    >
                      <div className="flex items-start justify-between w-full mb-1 gap-2 min-w-0">
                        <h3 className="text-xs sm:text-sm font-bold text-gray-800 dark:text-gray-100 line-clamp-1 pr-2 break-words leading-snug">
                          {advisory.title}
                        </h3>
                        <span className="text-[9px] sm:text-[10px] text-gray-400 dark:text-gray-500 flex-shrink-0 font-medium whitespace-nowrap">
                          {advisory.date}
                        </span>
                      </div>
                      <p className="text-[10px] sm:text-[11px] text-gray-400 dark:text-gray-400/80 mb-3 line-clamp-2 leading-relaxed break-words w-full">
                        {advisory.snippet}
                      </p>

                      <div className="flex items-center justify-between w-full mt-auto gap-2 min-w-0">
                        <div className="flex gap-1.5 flex-wrap items-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[8px] sm:text-[9px] uppercase tracking-wider font-bold ${isActive ? "bg-[#c83b4c] text-white" : "bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400"}`}
                          >
                            {advisory.category}
                          </span>
                        </div>
                        {advisory.status === "Draft" && (
                          <span className="px-2.5 py-0.5 rounded-full text-[8px] sm:text-[9px] uppercase tracking-wider font-bold border border-yellow-400 dark:border-yellow-600/50 text-yellow-600 dark:text-yellow-500 bg-yellow-50 dark:bg-yellow-900/20 flex-shrink-0">
                            Draft
                          </span>
                        )}
                        {advisory.status === "Archived" && (
                          <span className="px-2.5 py-0.5 rounded-full text-[8px] sm:text-[9px] uppercase tracking-wider font-bold border border-gray-400 dark:border-gray-600 text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 flex-shrink-0">
                            Archived
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* ── RIGHT COLUMN: DYNAMIC CONTENT ── */}
          <div
            className={`${!showMobileList ? "flex" : "hidden lg:flex"} flex-1 w-full max-w-full flex-col bg-transparent`}
          >
            {/* STATE 0: PLACEHOLDER */}
            {!isComposing && !selectedAdvisory && !isCheckingEarthquakes && (
              <div className="flex flex-col items-center justify-center h-[500px] text-center p-6 text-gray-400 dark:text-gray-500 w-full min-w-0 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm">
                <Icons.Flag />
                <p className="mt-4 text-xs sm:text-sm font-medium px-4">
                  Select an advisory to view or click Compose to create one.
                </p>
              </div>
            )}

            {/* STATE 1: VIEW ADVISORY */}
            {!isComposing && !isCheckingEarthquakes && selectedAdvisory && (
              <div className="flex flex-col h-full animate-in fade-in slide-in-from-bottom-2 duration-300 w-full max-w-full min-w-0">
                <div className="flex items-center justify-between mb-3 px-1 flex-shrink-0 w-full gap-2">
                  <button
                    onClick={handleBack}
                    className="lg:hidden flex-shrink-0 text-gray-800 dark:text-gray-200"
                  >
                    <Icons.ChevronLeft />
                  </button>
                  <div className="flex gap-2 ml-auto">
                    {selectedAdvisory.status === "Draft" && (
                      <button
                        onClick={handleEdit}
                        className="flex items-center justify-center sm:justify-start gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 bg-white dark:bg-gray-800 text-blue-500 border border-blue-200 dark:border-blue-800 text-[10px] sm:text-[11px] font-bold rounded-full shadow-sm hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors"
                      >
                        <Icons.PencilEdit />{" "}
                        <span className="hidden sm:inline">Edit</span>
                      </button>
                    )}

                    {/* ✅ Display Restore if Archived, otherwise Archive */}
                    {selectedAdvisory.status === "Archived" ? (
                      <button
                        onClick={handleRestoreAdvisory}
                        className="flex items-center justify-center sm:justify-start gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 bg-white dark:bg-gray-800 text-green-600 border border-green-200 dark:border-green-800/50 text-[10px] sm:text-[11px] font-bold rounded-full shadow-sm hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors"
                      >
                        <Icons.Restore />{" "}
                        <span className="hidden sm:inline">
                          Restore to Drafts
                        </span>
                      </button>
                    ) : (
                      <button
                        onClick={handleArchiveClick}
                        className="flex items-center justify-center sm:justify-start gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 bg-white dark:bg-gray-800 text-gray-500 border border-gray-200 dark:border-gray-700 text-[10px] sm:text-[11px] font-bold rounded-full shadow-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                      >
                        <Icons.Archive />{" "}
                        <span className="hidden sm:inline">Archive</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col w-full min-w-0">
                  <div className="bg-[#c83b4c] dark:bg-red-950/80 rounded-t-xl px-4 sm:px-6 py-5 sm:py-6 text-white flex-shrink-0 w-full">
                    <h1 className="text-xl sm:text-2xl font-bold mb-3 sm:mb-4 leading-snug break-words">
                      {selectedAdvisory.title}
                    </h1>
                    <div className="flex items-center gap-2 flex-wrap w-full">
                      <span className="px-2.5 sm:px-3 py-1 bg-white dark:bg-gray-800 text-[#c83b4c] dark:text-red-400 rounded-full text-[10px] sm:text-[11px] font-bold shadow-sm flex-shrink-0">
                        {selectedAdvisory.category}
                      </span>
                      <span className="text-[10px] sm:text-[11px] text-red-100 font-medium ml-1">
                        {selectedAdvisory.date}
                      </span>
                      {selectedAdvisory.status === "Draft" && (
                        <span className="px-2.5 sm:px-3 py-1 bg-yellow-400 dark:bg-yellow-600/20 text-yellow-900 dark:text-yellow-500 rounded-full text-[10px] sm:text-[11px] font-bold shadow-sm ml-auto flex-shrink-0">
                          DRAFT
                        </span>
                      )}
                      {selectedAdvisory.status === "Archived" && (
                        <span className="px-2.5 sm:px-3 py-1 bg-gray-500 dark:bg-gray-700 text-white rounded-full text-[10px] sm:text-[11px] font-bold shadow-sm ml-auto flex-shrink-0">
                          ARCHIVED
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col p-4 sm:p-6 w-full">
                    <div className="flex flex-col flex-1 w-full min-w-0">
                      <span className="font-bold text-gray-400 dark:text-gray-500 text-[10px] sm:text-[11px] tracking-wider uppercase mb-3 sm:mb-4">
                        Body
                      </span>
                      <div
                        className="rendered-rich-text text-xs sm:text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap leading-relaxed break-words w-full"
                        dangerouslySetInnerHTML={{
                          __html: selectedAdvisory.body,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* STATE 2: COMPOSE / EDIT ADVISORY */}
            {isComposing && (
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
                      {editingAdvisoryId ? "Edit Draft" : "New Advisory"}
                    </h2>
                  </div>
                  <button
                    onClick={handleBack}
                    className="hidden lg:flex text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                  >
                    <Icons.X />
                  </button>
                </div>

                <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col w-full min-w-0">
                  <div className="bg-[#c83b4c] dark:bg-red-950/80 rounded-t-xl px-4 sm:px-6 py-3 sm:py-4 text-white flex-shrink-0 w-full">
                    <h1 className="text-lg sm:text-xl font-bold truncate">
                      {editingAdvisoryId ? "Edit Advisory" : "Compose Advisory"}
                    </h1>
                  </div>

                  <div className="flex flex-col w-full">
                    <div className="flex flex-col sm:flex-row sm:items-center px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-100 dark:border-gray-700/50 gap-1.5 sm:gap-4 w-full">
                      <span className="w-full sm:w-24 font-bold text-gray-400 dark:text-gray-500 text-[10px] sm:text-[11px] tracking-wider uppercase flex-shrink-0">
                        Category
                      </span>
                      <select
                        value={composeCategory}
                        onChange={(e) => setComposeCategory(e.target.value)}
                        className="flex-1 text-xs sm:text-sm font-bold text-gray-600 dark:text-gray-200 bg-transparent focus:outline-none cursor-pointer w-full [&>option]:bg-white [&>option]:dark:bg-gray-800"
                      >
                        <option value="General">General</option>
                        <option value="Update">Update</option>
                        <option value="Maintenance">Maintenance</option>
                        <option value="Emergency Alert">Emergency Alert</option>
                      </select>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-100 dark:border-gray-700/50 gap-1.5 sm:gap-4 w-full">
                      <span className="w-full sm:w-24 font-bold text-gray-400 dark:text-gray-500 text-[10px] sm:text-[11px] tracking-wider uppercase flex-shrink-0">
                        Subject
                      </span>
                      <input
                        type="text"
                        value={composeSubject}
                        onChange={(e) => setComposeSubject(e.target.value)}
                        placeholder="Enter advisory subject"
                        className="flex-1 text-xs sm:text-sm font-bold text-gray-800 dark:text-gray-100 placeholder-gray-300 dark:placeholder-gray-600 bg-transparent focus:outline-none w-full"
                      />
                    </div>

                    <div className="flex flex-col flex-1 p-4 sm:p-6 w-full min-w-0">
                      <span className="font-bold text-gray-400 dark:text-gray-500 text-[10px] sm:text-[11px] tracking-wider uppercase mb-3 sm:mb-4 flex-shrink-0">
                        Body
                      </span>
                      <RichTextEditor
                        value={composeBody}
                        onChange={setComposeBody}
                        placeholder="Write your advisory message here..."
                      />
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-3 p-4 sm:p-5 border-t border-gray-50 dark:border-gray-700/50 flex-shrink-0 bg-gray-50/50 dark:bg-gray-800/50 rounded-b-xl w-full">
                    <button
                      onClick={handleSaveDraft}
                      disabled={!composeSubject}
                      className="flex items-center justify-center gap-1.5 px-4 sm:px-5 py-2 sm:py-2.5 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 text-[11px] font-bold rounded-full shadow-sm hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 transition-colors w-full sm:w-auto"
                    >
                      <Icons.SaveDisk />{" "}
                      {editingAdvisoryId ? "Update Draft" : "Save as Draft"}
                    </button>
                    <button
                      onClick={handleSendAdvisory}
                      disabled={!composeSubject || !composeBody}
                      className="flex items-center justify-center gap-1.5 px-4 sm:px-5 py-2 sm:py-2.5 bg-[#c83b4c] text-white text-[11px] font-bold rounded-full shadow-sm hover:bg-red-700 disabled:opacity-50 transition-colors w-full sm:w-auto"
                    >
                      <Icons.SendPlane /> Send Advisory
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* STATE 3: CHECK EARTHQUAKES PANEL */}
            {isCheckingEarthquakes && (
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
                      Seismic Monitoring
                    </h2>
                  </div>
                  <button
                    onClick={handleBack}
                    className="hidden lg:flex text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                  >
                    <Icons.X />
                  </button>
                </div>

                <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col w-full min-w-0 overflow-hidden">
                  <div className="bg-[#c83b4c] dark:bg-red-950/80 rounded-t-xl px-4 sm:px-6 py-3 sm:py-4 text-white flex-shrink-0 w-full flex items-center justify-between">
                    <div>
                      <h1 className="text-lg sm:text-xl font-bold truncate flex items-center gap-2">
                        <Icons.Activity /> Check Seismic Data Feeds
                      </h1>
                      <p className="text-[10px] sm:text-[11px] text-red-100/90 font-medium mt-0.5">
                        Manually trigger live earthquake checks using AnchorAI
                        API endpoints.
                      </p>
                    </div>
                  </div>

                  <div className="p-4 sm:p-6 flex flex-col gap-4 w-full">
                    <div className="p-4 sm:p-5 rounded-2xl border border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all hover:border-[#c83b4c]/30">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="p-1.5 rounded-lg bg-red-100 dark:bg-red-900/30 text-[#c83b4c] dark:text-red-400">
                            <Icons.Activity />
                          </span>
                          <h3 className="text-xs sm:text-sm font-bold text-gray-800 dark:text-gray-100">
                            Check for Bulacan Earthquakes
                          </h3>
                        </div>
                        <p className="text-[10px] sm:text-[11px] text-gray-500 dark:text-gray-400 leading-relaxed">
                          Runs dual-source monitoring (PHIVOLCS primary, USGS
                          backup). Uses dynamic radius filter to trigger real
                          alerts.
                        </p>
                      </div>
                      <button
                        onClick={handleTriggerBulacanCheck}
                        disabled={eqLoading}
                        className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 bg-[#c83b4c] hover:bg-red-700 text-white rounded-full text-[11px] font-bold shadow-sm transition-all disabled:opacity-50 flex-shrink-0"
                      >
                        {eqLoading && eqCheckType === "bulacan" ? (
                          <Icons.Spinner />
                        ) : (
                          <Icons.Activity />
                        )}{" "}
                        Check Bulacan Quakes
                      </button>
                    </div>

                    <div className="p-4 sm:p-5 rounded-2xl border border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all hover:border-[#c83b4c]/30">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="p-1.5 rounded-lg bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
                            <Icons.Globe />
                          </span>
                          <h3 className="text-xs sm:text-sm font-bold text-gray-800 dark:text-gray-100">
                            Check for Latest Local Earthquake
                          </h3>
                        </div>
                        <p className="text-[10px] sm:text-[11px] text-gray-500 dark:text-gray-400 leading-relaxed">
                          Fetches the most recent real earthquake recorded on
                          PHIVOLCS anywhere in the Philippines and forces an
                          emergency advisory.
                        </p>
                      </div>
                      <button
                        onClick={handleTriggerLatestRealCheck}
                        disabled={eqLoading}
                        className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 bg-gray-800 hover:bg-gray-900 dark:bg-gray-700 dark:hover:bg-gray-600 text-white rounded-full text-[11px] font-bold shadow-sm transition-all disabled:opacity-50 flex-shrink-0"
                      >
                        {eqLoading && eqCheckType === "latest" ? (
                          <Icons.Spinner />
                        ) : (
                          <Icons.Globe />
                        )}{" "}
                        Trigger Latest Local Test
                      </button>
                    </div>

                    {eqLoading && (
                      <div className="p-6 rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 flex flex-col items-center justify-center text-center gap-2 my-2">
                        <Icons.Spinner />
                        <span className="text-xs font-bold text-gray-600 dark:text-gray-300">
                          Fetching live seismic data...
                        </span>
                      </div>
                    )}

                    {!eqLoading && eqResult && (
                      <div
                        className={`p-4 sm:p-5 rounded-2xl border ${eqResult.success ? "border-green-200 dark:border-green-800/60 bg-green-50/50 dark:bg-green-950/20" : "border-red-200 dark:border-red-800/60 bg-red-50/50 dark:bg-red-950/20"} flex flex-col gap-2`}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={`text-xs font-bold ${eqResult.success ? "text-green-700 dark:text-green-400" : "text-red-700 dark:text-red-400"}`}
                          >
                            {eqResult.success
                              ? "✅ Scan Execution Completed"
                              : "❌ Execution Failed"}
                          </span>
                          {eqResult.source && (
                            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300">
                              Source: {eqResult.source}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gray-800 dark:text-gray-200 font-medium">
                          {eqResult.message || eqResult.error}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminSessionGuard>
  );
}
