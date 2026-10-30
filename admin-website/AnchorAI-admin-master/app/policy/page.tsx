"use client";

import { useState, useEffect, useRef } from "react";
import DeletePolicyWarning from "../../components/DeletePolicyWarning";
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
  PencilEdit: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-4 h-4"
    >
      <path d="M12 20h9"></path>
      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
    </svg>
  ),
  ReturnCurve: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-5 h-5 text-gray-600 hover:text-black cursor-pointer"
    >
      <path d="M9 14L4 9l5-5" />
      <path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5v.5" />
    </svg>
  ),
  ChevronRight: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-4 h-4 text-gray-400"
    >
      <polyline points="9 18 15 12 9 6"></polyline>
    </svg>
  ),
  ChevronDown: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-4 h-4"
    >
      <polyline points="6 9 12 15 18 9"></polyline>
    </svg>
  ),
  PolicyDoc: () => (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className="w-12 h-12 text-gray-400"
    >
      <path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z" />
    </svg>
  ),
  Plus: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-4 h-4"
    >
      <line x1="12" y1="5" x2="12" y2="19"></line>
      <line x1="5" y1="12" x2="19" y2="12"></line>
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
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2v2"></path>
    </svg>
  ),
  Check: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-4 h-4"
    >
      <polyline points="20 6 9 17 4 12"></polyline>
    </svg>
  ),
  XIcon: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-4 h-4"
    >
      <line x1="18" y1="6" x2="6" y2="18"></line>
      <line x1="6" y1="6" x2="18" y2="18"></line>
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

  return (
    <div className="flex flex-col border border-gray-200 dark:border-gray-700 rounded overflow-hidden w-full bg-white dark:bg-gray-900 focus-within:border-[#c83b4c] dark:focus-within:border-red-500 transition-colors">
      <div className="flex flex-wrap items-center gap-1 p-1 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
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
        <select
          onChange={(e) => execCmd("fontSize", e.target.value)}
          className="bg-transparent text-gray-700 dark:text-gray-300 text-xs p-1 focus:outline-none cursor-pointer"
        >
          <option value="3">Normal Text</option>
          <option value="4">Large Text</option>
          <option value="5">Huge Text</option>
        </select>
      </div>
      <div
        ref={editorRef}
        contentEditable
        onInput={(e) => onChange(e.currentTarget.innerHTML)}
        className="rich-text-content p-2 min-h-[120px] text-xs sm:text-sm text-gray-700 dark:text-gray-300 bg-transparent focus:outline-none custom-scrollbar overflow-y-auto w-full leading-relaxed"
        data-placeholder={placeholder}
      />
    </div>
  );
};

// ── Types ─────────────────────────────────────────────────────────────────
type PolicyType = "Privacy Policy" | "Terms of Service";

interface PolicySection {
  title: string;
  content: string;
}

interface PolicyHistoryRecord {
  effectivityDate: string;
  archivedDate: string;
  updatedBy: string;
  sections: PolicySection[];
}

interface PolicyItem {
  id: string; // "privacy" or "terms"
  type: PolicyType | string;
  sections: PolicySection[];
  history: PolicyHistoryRecord[];
}

// ── Helper: Number to Roman Numeral ───────────────────────────────────────────
const toRoman = (num: number): string => {
  const romanMatrix: [number, string][] = [
    [100, "C"],
    [90, "XC"],
    [50, "L"],
    [40, "XL"],
    [10, "X"],
    [9, "IX"],
    [5, "V"],
    [4, "IV"],
    [1, "I"],
  ];
  let roman = "";
  let temp = num;
  for (const [val, char] of romanMatrix) {
    while (temp >= val) {
      roman += char;
      temp -= val;
    }
  }
  return roman;
};

// ── History Modal Component ───────────────────────────────────────────────────
const HistoryModal = ({
  isOpen,
  onClose,
  policyName,
  history,
}: {
  isOpen: boolean;
  onClose: () => void;
  policyName: string;
  history: PolicyHistoryRecord[];
}) => {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9990] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in p-4 sm:p-6">
      <div className="bg-white dark:bg-gray-900 w-full max-w-3xl max-h-[85vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-gray-100 dark:border-gray-800 scale-in-center">
        {/* Header */}
        <div className="flex items-center justify-between p-5 sm:p-6 border-b border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/50">
          <div>
            <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
              <Icons.Clock /> {policyName} History
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              View previous versions and effectivity dates
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-200 dark:hover:bg-gray-800 rounded-full transition-colors text-gray-500"
          >
            <Icons.XIcon />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-5 sm:p-6 bg-white dark:bg-gray-900">
          {history.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-gray-400 text-center">
              <Icons.Clock />
              <p className="mt-3 text-sm">
                No historical versions available for this policy yet.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {history.map((record, index) => (
                <div
                  key={index}
                  className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden transition-all"
                >
                  {/* Accordion Header */}
                  <button
                    onClick={() =>
                      setExpandedIndex(expandedIndex === index ? null : index)
                    }
                    className="w-full flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 dark:bg-gray-800/50 dark:hover:bg-gray-800 transition-colors text-left"
                  >
                    <div>
                      <p className="text-sm font-bold text-gray-800 dark:text-gray-200">
                        Effective:{" "}
                        {new Date(record.effectivityDate).toLocaleDateString(
                          "en-US",
                          { year: "numeric", month: "short", day: "numeric" },
                        )}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Archived on{" "}
                        {new Date(record.archivedDate).toLocaleDateString()} by{" "}
                        {record.updatedBy || "System Admin"}
                      </p>
                    </div>
                    <div
                      className={`transform transition-transform ${expandedIndex === index ? "rotate-180" : ""} text-gray-400`}
                    >
                      <Icons.ChevronDown />
                    </div>
                  </button>

                  {/* Accordion Body */}
                  {expandedIndex === index && (
                    <div className="p-4 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 flex flex-col gap-4">
                      {record.sections.map((sec, secIdx) => (
                        <div key={secIdx} className="flex flex-col">
                          <h4 className="text-sm font-bold text-[#c83b4c] dark:text-red-400 mb-2">
                            {sec.title}
                          </h4>
                          <div
                            className="rendered-rich-text text-sm text-gray-700 dark:text-gray-300 leading-relaxed opacity-80"
                            dangerouslySetInnerHTML={{ __html: sec.content }}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ── Main Page Component ───────────────────────────────────────────────────────
export default function PolicyPage() {
  const [policies, setPolicies] = useState<PolicyItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const [isDeleteWarningOpen, setIsDeleteWarningOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  // Loading States
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [sectionToDelete, setSectionToDelete] = useState<{
    policyId: string;
    index: number;
  } | null>(null);

  const [editingSection, setEditingSection] = useState<{
    policyId: string;
    index: number;
  } | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");

  const [isScrolling, setIsScrolling] = useState(true);

  const fetchPolicies = async () => {
    setIsLoading(true);
    try {
      const [privRes, termsRes] = await Promise.all([
        fetch(`${API_URL}/api/policies/privacy`, {
          headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
        }),
        fetch(`${API_URL}/api/policies/terms`, {
          headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
        }),
      ]);

      const privData = await privRes.json();
      const termsData = await termsRes.json();

      setPolicies([
        {
          id: "privacy",
          type: "Privacy Policy",
          sections: privData.data?.sections || [],
          history: privData.data?.history || [],
        },
        {
          id: "terms",
          type: "Terms of Service",
          sections: termsData.data?.sections || [],
          history: termsData.data?.history || [],
        },
      ]);
    } catch (error) {
      console.error("Failed to load policies", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPolicies();
  }, []);

  const filteredPolicies = policies.filter((p) => {
    const q = searchQuery.toLowerCase();
    const matchesType = p.type.toLowerCase().includes(q);
    const matchesSections = p.sections.some(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.content.toLowerCase().includes(q),
    );
    return matchesType || matchesSections;
  });

  const selectedItem = policies.find((p) => p.id === selectedId);

  const displaySections =
    selectedItem?.sections.filter((s) => {
      const q = searchQuery.toLowerCase();
      return (
        s.title.toLowerCase().includes(q) || s.content.toLowerCase().includes(q)
      );
    }) || [];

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

  const handleItemClick = (id: string) => setSelectedId(id);
  const handleBack = () => {
    setSelectedId(null);
    setEditingSection(null);
  };

  const handleAddSection = () => {
    if (!selectedId) return;
    const policy = policies.find((p) => p.id === selectedId);
    if (!policy) return;

    const nextIndex = policy.sections.length + 1;
    const generatedTitle = `Section ${toRoman(nextIndex)}`;

    const newSections = [
      ...policy.sections,
      { title: generatedTitle, content: "" },
    ];
    setPolicies((prev) =>
      prev.map((p) =>
        p.id === selectedId ? { ...p, sections: newSections } : p,
      ),
    );
    setEditingSection({ policyId: selectedId, index: newSections.length - 1 });
    setEditTitle(generatedTitle);
    setEditContent("");
  };

  const promptDeleteSection = (policyId: string, index: number) => {
    setSectionToDelete({ policyId, index });
    setIsDeleteWarningOpen(true);
  };

  const confirmDeleteSection = async () => {
    if (!sectionToDelete) return;
    setIsDeleteWarningOpen(false);
    setIsDeleting(true);

    const policy = policies.find((p) => p.id === sectionToDelete.policyId);
    if (!policy) return;

    const adminSessionStr = sessionStorage.getItem("adminData");
    const adminData = adminSessionStr ? JSON.parse(adminSessionStr) : {};

    const newSections = [...policy.sections];
    newSections.splice(sectionToDelete.index, 1);

    try {
      await fetch(`${API_URL}/api/policies/${policy.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({
          sections: newSections,
          adminAccountId: adminData.accountId,
          adminUserName: adminData.userName,
          adminPosition: adminData.position,
        }),
      });
      await fetchPolicies();
    } catch (error) {
      console.error("Failed to delete policy section", error);
    } finally {
      setIsDeleting(false);
      setSectionToDelete(null);
    }
  };

  const startEditing = (
    policyId: string,
    index: number,
    title: string,
    content: string,
  ) => {
    setEditingSection({ policyId, index });
    setEditTitle(title);
    setEditContent(content);
  };

  const cancelEdit = () => {
    setEditingSection(null);
    fetchPolicies();
  };

  const saveSection = async () => {
    if (!editingSection) return;
    setIsSaving(true);

    const policy = policies.find((p) => p.id === editingSection.policyId);
    if (!policy) return;

    const adminSessionStr = sessionStorage.getItem("adminData");
    const adminData = adminSessionStr ? JSON.parse(adminSessionStr) : {};

    const newSections = [...policy.sections];
    newSections[editingSection.index] = {
      title: editTitle,
      content: editContent,
    };

    try {
      await fetch(`${API_URL}/api/policies/${policy.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({
          sections: newSections,
          adminAccountId: adminData.accountId,
          adminUserName: adminData.userName,
          adminPosition: adminData.position,
        }),
      });
      await fetchPolicies();
      setEditingSection(null);
    } catch (error) {
      console.error("Failed to update policy section", error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AdminSessionGuard>
      <div className="flex-1 flex flex-col gap-6 h-full overflow-y-auto custom-scrollbar pb-8 pr-2 w-full max-w-full">
        {/* Unified Action Loaders */}
        <ActionLoading isOpen={isSaving} message="Saving Policy Changes..." />
        <ActionLoading
          isOpen={isDeleting}
          message="Deleting Policy Section..."
        />

        <DeletePolicyWarning
          isOpen={isDeleteWarningOpen}
          onClose={() => setIsDeleteWarningOpen(false)}
          onConfirm={confirmDeleteSection}
        />

        {selectedItem && (
          <HistoryModal
            isOpen={isHistoryModalOpen}
            onClose={() => setIsHistoryModalOpen(false)}
            policyName={selectedItem.type}
            history={selectedItem.history || []}
          />
        )}

        <style
          dangerouslySetInnerHTML={{
            __html: `
        ::-webkit-scrollbar, .custom-scrollbar::-webkit-scrollbar { width: 5px; height: 5px; }
        ::-webkit-scrollbar-track, .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb, .custom-scrollbar::-webkit-scrollbar-thumb { background-color: ${isScrolling ? "#d1d5db" : "transparent"}; border-radius: 10px; transition: background-color 0.3s ease; }
        .dark ::-webkit-scrollbar-thumb, .dark .custom-scrollbar::-webkit-scrollbar-thumb { background-color: ${isScrolling ? "#4b5563" : "transparent"}; }
        ::-webkit-scrollbar-button, .custom-scrollbar::-webkit-scrollbar-button { display: none; }
        .rich-text-content ul, .rendered-rich-text ul { list-style-type: disc; padding-left: 1.5rem; margin-top: 0.25rem; margin-bottom: 0.25rem; }
        .rich-text-content ol, .rendered-rich-text ol { list-style-type: decimal; padding-left: 1.5rem; margin-top: 0.25rem; margin-bottom: 0.25rem; }
        .rich-text-content b, .rich-text-content strong, .rendered-rich-text b, .rendered-rich-text strong { font-weight: bold; }
        .rich-text-content i, .rich-text-content em, .rendered-rich-text i, .rendered-rich-text em { font-style: italic; }
        .rich-text-content:empty:before { content: attr(data-placeholder); color: #9ca3af; pointer-events: none; display: block; }
      `,
          }}
        />

        {/* ── Top Search Bar ── */}
        <div className="relative w-full flex-shrink-0">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400 dark:text-gray-500">
            <Icons.Search />
          </span>
          <input
            type="text"
            placeholder="Search sections or related words..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-11 pr-4 py-3.5 text-sm border border-gray-100 dark:border-gray-700 rounded-2xl focus:outline-none focus:border-[#c83b4c] dark:focus:border-red-500 focus:ring-1 focus:ring-[#c83b4c] bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 shadow-sm transition-all"
          />
        </div>

        {/* ── Main Content Split View ── */}
        <div className="flex flex-col xl:flex-row gap-6 items-start w-full">
          {/* ── LEFT COLUMN: MASTER LIST ── */}
          <div
            className={`w-full xl:w-[320px] 2xl:w-[380px] bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm flex-col flex-shrink-0 h-fit ${selectedId ? "hidden xl:flex" : "flex"}`}
          >
            <div className="flex flex-col p-5 border-b border-gray-50 dark:border-gray-700/50 flex-shrink-0">
              <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">
                PPS Editor
              </h2>
              <span className="text-[11px] text-gray-400 dark:text-gray-500 font-medium mt-0.5">
                Privacy Policy & Service Section
              </span>
            </div>

            <div className="p-5 flex flex-col gap-3">
              {isLoading ? (
                <div className="flex flex-col gap-3">
                  {[1, 2].map((i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between w-full p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 animate-pulse"
                    >
                      <div className="h-4 w-32 bg-gray-200 dark:bg-gray-800 rounded"></div>
                      <div className="h-4 w-4 bg-gray-200 dark:bg-gray-800 rounded"></div>
                    </div>
                  ))}
                </div>
              ) : filteredPolicies.length === 0 ? (
                <p className="text-sm text-gray-400 dark:text-gray-500 text-center mt-4">
                  No policies match your search.
                </p>
              ) : (
                filteredPolicies.map((item) => {
                  const isSelected = selectedId === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleItemClick(item.id)}
                      className={`flex items-center justify-between w-full p-4 rounded-xl border transition-all ${isSelected ? "bg-red-50 dark:bg-red-900/20 border-[#c83b4c] dark:border-red-400" : "bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 hover:border-[#c83b4c] dark:hover:border-red-400 hover:shadow-sm"}`}
                    >
                      <span
                        className={`text-sm font-bold ${isSelected ? "text-[#c83b4c] dark:text-red-400" : "text-gray-800 dark:text-gray-100"}`}
                      >
                        {item.type}
                      </span>
                      <Icons.ChevronRight />
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* ── RIGHT COLUMN: DYNAMIC CONTENT ── */}
          <div
            className={`flex-1 flex-col bg-transparent w-full min-w-0 h-fit ${!selectedId ? "hidden xl:flex" : "flex"}`}
          >
            {!selectedItem && (
              <div className="flex flex-col items-center justify-center py-16 text-center px-6 text-gray-400 dark:text-gray-500 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm h-full">
                <Icons.PolicyDoc />
                <p className="mt-4 text-sm font-medium">
                  Select a policy to view, edit, or search its contents.
                </p>
              </div>
            )}

            {selectedItem && (
              <div className="flex flex-col h-fit animate-in fade-in slide-in-from-bottom-2 duration-300 w-full">
                <div className="flex items-center justify-between mb-3 px-1 flex-shrink-0 w-full">
                  <button
                    onClick={handleBack}
                    className="hover:text-black dark:hover:text-gray-200 text-gray-600 dark:text-gray-400 transition-colors flex items-center gap-2"
                  >
                    <Icons.ReturnCurve />{" "}
                    <span className="xl:hidden text-sm font-bold">Back</span>
                  </button>
                  <div className="flex gap-2 items-center">
                    <button
                      onClick={() => setIsHistoryModalOpen(true)}
                      className="flex items-center gap-1.5 px-4 py-1.5 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 text-[11px] font-bold rounded-full shadow-sm hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                    >
                      <Icons.Clock /> View History
                    </button>
                    <button
                      onClick={handleAddSection}
                      className="flex items-center gap-1.5 px-4 py-1.5 bg-[#c83b4c] text-white text-[11px] font-bold rounded-full shadow-sm hover:bg-red-700 transition-colors"
                    >
                      <Icons.Plus /> Add Section
                    </button>
                  </div>
                </div>

                <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col p-4 sm:p-6 gap-6 h-fit w-full">
                  <div className="bg-[#c83b4c] dark:bg-red-950/80 px-4 sm:px-6 py-5 rounded-xl shadow-sm text-white flex-shrink-0 w-full">
                    <h1 className="text-xl sm:text-2xl font-bold truncate">
                      {selectedItem.type}
                    </h1>
                  </div>

                  <div className="flex flex-col gap-4 w-full">
                    {isLoading ? (
                      <div className="flex flex-col gap-4 w-full">
                        {[1, 2, 3].map((i) => (
                          <div
                            key={i}
                            className="border border-gray-200 dark:border-gray-800 rounded-xl p-4 animate-pulse bg-white dark:bg-gray-900"
                          >
                            <div className="h-4 w-1/3 bg-gray-200 dark:bg-gray-800 rounded mb-3"></div>
                            <div className="h-3 w-full bg-gray-200 dark:bg-gray-800 rounded mb-2"></div>
                            <div className="h-3 w-4/5 bg-gray-200 dark:bg-gray-800 rounded"></div>
                          </div>
                        ))}
                      </div>
                    ) : displaySections.length === 0 && searchQuery ? (
                      <p className="text-sm text-gray-400 dark:text-gray-500 text-center py-8">
                        No sections match your search in this policy.
                      </p>
                    ) : (
                      displaySections.map((sec) => {
                        const originalIndex =
                          selectedItem.sections.indexOf(sec);
                        const isEditing =
                          editingSection?.policyId === selectedItem.id &&
                          editingSection?.index === originalIndex;
                        return (
                          <div
                            key={originalIndex}
                            className="border border-[#c83b4c] dark:border-red-900/50 rounded-xl overflow-hidden shadow-sm transition-all w-full"
                          >
                            {isEditing ? (
                              <>
                                <div className="bg-[#c83b4c]/90 dark:bg-red-900/80 px-4 py-2 text-white flex items-center justify-between gap-4 w-full">
                                  <input
                                    type="text"
                                    value={editTitle}
                                    onChange={(e) =>
                                      setEditTitle(e.target.value)
                                    }
                                    className="bg-transparent border-b border-white/40 focus:border-white focus:outline-none text-sm font-bold w-full placeholder-white/60 min-w-0"
                                    placeholder="Section Title"
                                    autoFocus
                                  />
                                  <div className="flex items-center gap-3 flex-shrink-0">
                                    <button
                                      onClick={saveSection}
                                      className="hover:text-green-300 dark:hover:text-green-400 transition-colors"
                                      title="Save"
                                    >
                                      <Icons.Check />
                                    </button>
                                    <button
                                      onClick={cancelEdit}
                                      className="hover:text-red-300 dark:hover:text-red-400 transition-colors"
                                      title="Cancel"
                                    >
                                      <Icons.XIcon />
                                    </button>
                                  </div>
                                </div>
                                <div className="p-4 bg-white dark:bg-gray-900 w-full">
                                  <RichTextEditor
                                    value={editContent}
                                    onChange={setEditContent}
                                    placeholder="Enter section content here..."
                                  />
                                </div>
                              </>
                            ) : (
                              <>
                                <div className="bg-[#c83b4c]/90 dark:bg-red-900/50 px-4 py-2 text-white flex items-center justify-between group w-full">
                                  <span className="text-sm font-bold truncate pr-4">
                                    {sec.title}
                                  </span>
                                  <div className="flex items-center gap-3 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity flex-shrink-0">
                                    <button
                                      onClick={() =>
                                        startEditing(
                                          selectedItem.id,
                                          originalIndex,
                                          sec.title,
                                          sec.content,
                                        )
                                      }
                                      className="hover:text-gray-200 transition-colors"
                                      title="Edit Section"
                                    >
                                      <Icons.PencilEdit />
                                    </button>
                                    <button
                                      onClick={() =>
                                        promptDeleteSection(
                                          selectedItem.id,
                                          originalIndex,
                                        )
                                      }
                                      className="hover:text-gray-200 transition-colors"
                                      title="Delete Section"
                                    >
                                      <Icons.Trash />
                                    </button>
                                  </div>
                                </div>
                                <div
                                  className="rendered-rich-text p-4 text-xs text-gray-700 dark:text-gray-300 leading-relaxed bg-white dark:bg-gray-900 min-h-[60px] whitespace-pre-wrap w-full break-words"
                                  dangerouslySetInnerHTML={{
                                    __html: sec.content,
                                  }}
                                />
                              </>
                            )}
                          </div>
                        );
                      })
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
