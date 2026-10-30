"use client";

import { useState, useEffect, useRef } from "react";
import DeleteFAQ from "../../components/DeleteFAQ";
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
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
      <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" />
    </svg>
  ),
  Trash: () => (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
      <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" />
    </svg>
  ),
  Plus: () => (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
      <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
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
};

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
    <div className="flex flex-col border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden w-full bg-white dark:bg-gray-900 focus-within:border-[#c83b4c] dark:focus-within:border-red-500 transition-colors">
      <div className="flex flex-wrap items-center gap-1 p-1.5 sm:p-2 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <button
          type="button"
          onClick={() => execCmd("bold")}
          className="w-7 h-7 flex items-center justify-center hover:bg-gray-200 dark:hover:bg-gray-700 rounded text-gray-700 dark:text-gray-300 font-bold"
        >
          B
        </button>
        <button
          type="button"
          onClick={() => execCmd("italic")}
          className="w-7 h-7 flex items-center justify-center hover:bg-gray-200 dark:hover:bg-gray-700 rounded text-gray-700 dark:text-gray-300 italic font-serif"
        >
          I
        </button>
        <button
          type="button"
          onClick={() => execCmd("underline")}
          className="w-7 h-7 flex items-center justify-center hover:bg-gray-200 dark:hover:bg-gray-700 rounded text-gray-700 dark:text-gray-300 underline"
        >
          U
        </button>
        <button
          type="button"
          onClick={() => execCmd("strikeThrough")}
          className="w-7 h-7 flex items-center justify-center hover:bg-gray-200 dark:hover:bg-gray-700 rounded text-gray-700 dark:text-gray-300 line-through"
        >
          S
        </button>
        <div className="w-px h-4 bg-gray-300 dark:bg-gray-600 mx-1"></div>
        <button
          type="button"
          onClick={() => execCmd("insertUnorderedList")}
          className="px-2 h-7 flex items-center justify-center hover:bg-gray-200 dark:hover:bg-gray-700 rounded text-gray-700 dark:text-gray-300 text-xs font-medium"
        >
          • List
        </button>
      </div>
      <div
        ref={editorRef}
        contentEditable
        onInput={(e) => onChange(e.currentTarget.innerHTML)}
        className="rich-text-content p-3 sm:p-4 min-h-[120px] sm:min-h-[150px] text-xs sm:text-sm text-gray-700 dark:text-gray-300 bg-transparent focus:outline-none custom-scrollbar overflow-y-auto w-full leading-relaxed"
        data-placeholder={placeholder}
      />
    </div>
  );
};

const faqCategories = [
  "All",
  "Main FAQs",
  "Hazard Scanner",
  "Evacuation Map",
  "To-Go Bag",
  "Community",
  "The App",
];

interface FAQData {
  _id?: string;
  category: string;
  question: string;
  answer: string;
  tags: string[];
  createdAt?: string;
}

export default function FAQPage() {
  const [faqs, setFaqs] = useState<FAQData[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isComposing, setIsComposing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isScrolling, setIsScrolling] = useState(true);

  const [formCategory, setFormCategory] = useState("Main FAQs");
  const [formQuestion, setFormQuestion] = useState("");
  const [formAnswer, setFormAnswer] = useState("");
  const [formTags, setFormTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");

  const fetchFaqs = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/faqs`, {
        headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
      });
      const data = await response.json();
      if (data.success) setFaqs(data.data);
    } catch (error) {
      console.error("Error fetching FAQs:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchFaqs();
  }, []);

  const selectedItem = faqs.find((f) => f._id === selectedId);
  const showMobileList = !selectedItem && !isComposing;

  const filteredFaqs = faqs.filter((f) => {
    const sq = searchQuery.toLowerCase();
    const matchesSearch =
      f.question.toLowerCase().includes(sq) ||
      f.category.toLowerCase().includes(sq) ||
      f.tags.some((t) => t.toLowerCase().includes(sq));
    const matchesFilter =
      activeCategory === "All" || f.category === activeCategory;
    return matchesSearch && matchesFilter;
  });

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

  const stripHtml = (html: string) => html.replace(/<[^>]*>?/gm, " ");

  const handleCompose = () => {
    setSelectedId(null);
    setEditingId(null);
    setFormCategory("Main FAQs");
    setFormQuestion("");
    setFormAnswer("");
    setFormTags([]);
    setTagInput("");
    setIsComposing(true);
  };

  const handleEdit = () => {
    if (selectedItem) {
      setFormCategory(selectedItem.category);
      setFormQuestion(selectedItem.question);
      setFormAnswer(selectedItem.answer);
      setFormTags(selectedItem.tags);
      setTagInput("");
      setEditingId(selectedItem._id || null);
      setIsComposing(true);
    }
  };

  const handleDeleteClick = () => setIsDeleteModalOpen(true);

  const confirmDelete = async () => {
    if (!selectedId) return;
    setIsDeleteModalOpen(false);
    setIsDeleting(true);

    const adminSessionStr = sessionStorage.getItem("adminData");
    const adminData = adminSessionStr ? JSON.parse(adminSessionStr) : {};

    try {
      await fetch(`${API_URL}/api/faqs/${selectedId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${HF_API_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          adminAccountId: adminData.accountId,
          adminUserName: adminData.userName,
          adminPosition: adminData.position,
        }),
      });
      await fetchFaqs();
      setSelectedId(null);
    } catch (error) {
      console.error("Error deleting FAQ", error);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleBack = () => {
    setIsComposing(false);
    setSelectedId(null);
    setEditingId(null);
  };

  const handleAddTag = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = tagInput.trim().toLowerCase();
    if (trimmed && !formTags.includes(trimmed))
      setFormTags([...formTags, trimmed]);
    setTagInput("");
  };

  const handleRemoveTag = (tagToRemove: string) =>
    setFormTags(formTags.filter((t) => t !== tagToRemove));

  const handlePublish = async () => {
    if (!formQuestion.trim() || !formAnswer.trim()) return;
    setIsSaving(true);

    const adminSessionStr = sessionStorage.getItem("adminData");
    const adminData = adminSessionStr ? JSON.parse(adminSessionStr) : {};

    const payload = {
      category: formCategory,
      question: formQuestion,
      answer: formAnswer,
      tags: formTags,
      adminAccountId: adminData.accountId,
      adminUserName: adminData.userName,
      adminPosition: adminData.position,
    };

    try {
      const url = editingId
        ? `${API_URL}/api/faqs/${editingId}`
        : `${API_URL}/api/faqs`;
      const method = editingId ? "PUT" : "POST";
      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (data.success) {
        await fetchFaqs();
        setIsComposing(false);
        setSelectedId(data.data._id);
        setEditingId(null);
      }
    } catch (error) {
      console.error("Error saving FAQ:", error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AdminSessionGuard>
      <div className="flex-1 flex flex-col gap-4 sm:gap-6 w-full max-w-full">
        {/* Unified Loading Overlay Actions */}
        <ActionLoading
          isOpen={isSaving}
          message={editingId ? "Updating FAQ..." : "Publishing FAQ..."}
        />
        <ActionLoading isOpen={isDeleting} message="Deleting FAQ..." />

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

        <DeleteFAQ
          isOpen={isDeleteModalOpen}
          onClose={() => setIsDeleteModalOpen(false)}
          onConfirm={confirmDelete}
          faqQuestion={selectedItem?.question}
        />

        <div className="relative w-full flex-shrink-0">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400 dark:text-gray-500">
            <Icons.Search />
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search FAQ by category, question, or tags"
            className="w-full pl-10 sm:pl-11 pr-4 py-3 sm:py-3.5 text-xs sm:text-sm border border-gray-100 dark:border-gray-700 rounded-2xl focus:outline-none focus:border-[#c83b4c] dark:focus:border-red-500 focus:ring-1 focus:ring-[#c83b4c] bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 shadow-sm transition-all"
          />
        </div>

        <div className="flex flex-col xl:flex-row flex-1 gap-4 xl:gap-6 pb-2 w-full max-w-full items-start">
          <div
            className={`${showMobileList ? "flex" : "hidden xl:flex"} w-full xl:w-[380px] 2xl:w-[450px] max-w-full bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm flex-col flex-shrink-0 overflow-hidden h-fit`}
          >
            <div className="flex items-center justify-between p-4 sm:p-5 border-b border-gray-50 dark:border-gray-700/50 flex-shrink-0">
              <h2 className="text-lg sm:text-xl font-bold text-gray-800 dark:text-gray-100">
                FAQ Entries
              </h2>
              <button
                onClick={handleCompose}
                className="flex items-center gap-1 sm:gap-1.5 bg-[#c83b4c] text-white px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-[10px] sm:text-[11px] font-bold shadow-sm hover:bg-red-700 transition-colors whitespace-nowrap flex-shrink-0"
              >
                <Icons.Plus /> Add FAQ
              </button>
            </div>

            <div className="flex items-start justify-between gap-2 px-4 sm:px-5 py-3 sm:py-4 border-b border-gray-50 dark:border-gray-700/50 flex-shrink-0 min-w-0">
              <div className="flex flex-wrap items-center gap-2 flex-1 pb-1">
                {faqCategories.map((category) => (
                  <button
                    key={category}
                    onClick={() => setActiveCategory(category)}
                    className={`px-3 py-1.5 rounded-full text-[10px] sm:text-[11px] font-bold transition-colors whitespace-nowrap flex-shrink-0 ${activeCategory === category ? "bg-[#c83b4c] text-white shadow-sm border border-[#c83b4c]" : "bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-gray-700 hover:border-[#c83b4c] hover:bg-gray-50 dark:hover:bg-gray-700"}`}
                  >
                    {category}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 flex flex-col min-w-0 overflow-y-auto custom-scrollbar max-h-[700px]">
              {isLoading ? (
                <div className="flex flex-col gap-3 pr-2">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div
                      key={i}
                      className="p-4 sm:p-5 border-b border-gray-50 dark:border-gray-700/50 w-full animate-pulse bg-white dark:bg-gray-900 border-gray-100 dark:border-gray-800"
                    >
                      <div className="h-4 w-3/4 bg-gray-200 dark:bg-gray-800 rounded mb-2"></div>
                      <div className="h-3 w-full bg-gray-200 dark:bg-gray-800 rounded mb-1"></div>
                      <div className="h-3 w-5/6 bg-gray-200 dark:bg-gray-800 rounded mb-3"></div>
                      <div className="flex justify-between items-center w-full mt-auto">
                        <div className="h-4 w-16 bg-gray-200 dark:bg-gray-800 rounded-full"></div>
                        <div className="flex gap-1">
                          <div className="h-4 w-12 bg-gray-200 dark:bg-gray-800 rounded-full"></div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredFaqs.length === 0 ? (
                <div className="p-8 text-center text-xs font-bold text-gray-400 dark:text-gray-500">
                  No FAQs found.
                </div>
              ) : (
                filteredFaqs.map((faq) => {
                  const isActive = selectedId === faq._id;
                  return (
                    <button
                      key={faq._id}
                      onClick={() => {
                        setSelectedId(faq._id!);
                        setIsComposing(false);
                      }}
                      className={`flex flex-col text-left p-4 sm:p-5 border-b border-gray-50 dark:border-gray-700/50 transition-colors w-full min-w-0 ${isActive ? "bg-red-50/50 dark:bg-red-900/20 border-l-4 border-l-[#c83b4c]" : "bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800/50 border-l-4 border-l-transparent"}`}
                    >
                      <div className="flex items-start justify-between w-full mb-1 sm:mb-2 gap-2 min-w-0">
                        <h3 className="text-xs sm:text-sm font-bold text-gray-800 dark:text-gray-100 line-clamp-2 leading-snug break-words pr-2">
                          {faq.question}
                        </h3>
                      </div>
                      <p className="text-[10px] sm:text-[11px] text-gray-500 dark:text-gray-400 mb-3 line-clamp-2 leading-relaxed break-words pr-2 w-full">
                        {stripHtml(faq.answer)}
                      </p>
                      <div className="flex items-center justify-between w-full mt-auto gap-2 min-w-0">
                        <span className="px-2 py-0.5 rounded border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 text-[8px] sm:text-[9px] font-bold uppercase tracking-wider bg-gray-50 dark:bg-gray-800 flex-shrink-0">
                          {faq.category}
                        </span>
                        <div className="flex gap-1 overflow-hidden justify-end min-w-0 flex-1 flex-wrap">
                          {faq.tags.slice(0, 2).map((tag) => (
                            <span
                              key={tag}
                              className="text-[8px] sm:text-[9px] text-[#c83b4c] dark:text-red-400 font-bold bg-red-50 dark:bg-red-900/20 px-2 py-0.5 rounded-full whitespace-nowrap overflow-hidden text-ellipsis max-w-[80px]"
                            >
                              #{tag}
                            </span>
                          ))}
                          {faq.tags.length > 2 && (
                            <span className="text-[8px] sm:text-[9px] text-gray-400 dark:text-gray-500 font-bold px-1 py-0.5 whitespace-nowrap">
                              +{faq.tags.length - 2}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div
            className={`${!showMobileList ? "flex" : "hidden xl:flex"} flex-1 w-full max-w-full flex-col bg-transparent h-fit`}
          >
            {!isComposing && !selectedItem && (
              <div className="flex flex-col items-center justify-center h-[500px] text-center p-6 text-gray-400 dark:text-gray-500 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm w-full min-w-0">
                <Icons.Flag />
                <p className="mt-4 text-xs sm:text-sm font-medium px-4">
                  Select a FAQ entry to view details or click Add FAQ.
                </p>
              </div>
            )}

            {isComposing && (
              <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col h-fit animate-in fade-in slide-in-from-bottom-2 duration-300 w-full max-w-full min-w-0">
                <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-gray-100 dark:border-gray-700/50 flex items-center justify-between flex-shrink-0 bg-gray-50/50 dark:bg-gray-800/50 w-full">
                  <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                    <button
                      onClick={handleBack}
                      className="xl:hidden flex-shrink-0 text-gray-600 dark:text-gray-300"
                    >
                      <Icons.ChevronLeft />
                    </button>
                    <h2 className="text-lg sm:text-xl font-bold text-gray-800 dark:text-gray-100 truncate">
                      {editingId ? "Edit FAQ" : "Add New FAQ"}
                    </h2>
                  </div>
                </div>

                <div className="flex flex-col p-4 sm:p-6 gap-4 sm:gap-5 w-full">
                  <div className="flex flex-col gap-1.5 sm:gap-2 w-full flex-shrink-0">
                    <label className="text-[10px] sm:text-[11px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                      Category
                    </label>
                    <select
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value)}
                      className="px-3 sm:px-4 py-2.5 sm:py-3 border border-gray-200 dark:border-gray-700 rounded-xl text-xs sm:text-sm font-bold text-gray-700 dark:text-gray-200 focus:outline-none focus:border-[#c83b4c] dark:focus:border-red-500 bg-white dark:bg-gray-900 cursor-pointer w-full"
                    >
                      {faqCategories
                        .filter((c) => c !== "All")
                        .map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5 sm:gap-2 w-full flex-shrink-0">
                    <label className="text-[10px] sm:text-[11px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                      Question
                    </label>
                    <input
                      type="text"
                      value={formQuestion}
                      onChange={(e) => setFormQuestion(e.target.value)}
                      placeholder="E.g., How do I register an account?"
                      className="px-3 sm:px-4 py-2.5 sm:py-3 border border-gray-200 dark:border-gray-700 rounded-xl text-xs sm:text-sm text-gray-800 dark:text-gray-100 font-semibold focus:outline-none focus:border-[#c83b4c] dark:focus:border-red-500 bg-transparent transition-colors w-full"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5 sm:gap-2 w-full flex-shrink-0">
                    <label className="text-[10px] sm:text-[11px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                      Answer
                    </label>
                    <RichTextEditor
                      value={formAnswer}
                      onChange={setFormAnswer}
                      placeholder="Provide a detailed formatted answer here..."
                    />
                  </div>

                  <div className="flex flex-col gap-1.5 sm:gap-2 w-full flex-shrink-0">
                    <label className="text-[10px] sm:text-[11px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                      Tags
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2 w-full">
                      <input
                        type="text"
                        value={tagInput}
                        onChange={(e) => setTagInput(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleAddTag(e)}
                        placeholder="Add a tag and press enter or click add..."
                        className="flex-1 px-3 sm:px-4 py-2 sm:py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#c83b4c] dark:focus:border-red-500 bg-transparent text-gray-800 dark:text-gray-100 transition-colors w-full min-w-0"
                      />
                      <button
                        onClick={handleAddTag}
                        className="px-4 py-2 sm:py-2.5 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 font-bold rounded-xl hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors text-xs sm:text-sm flex-shrink-0"
                      >
                        Add
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2 mt-2 w-full">
                      {formTags.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-[10px] sm:text-[11px] border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 font-semibold break-all"
                        >
                          {tag}{" "}
                          <button
                            onClick={() => handleRemoveTag(tag)}
                            className="hover:text-[#c83b4c] dark:hover:text-red-400 flex-shrink-0"
                          >
                            <Icons.Trash />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 sm:gap-3 pt-4 mt-2 border-t border-gray-100 dark:border-gray-700/50 w-full flex-shrink-0">
                    <button
                      onClick={handleBack}
                      className="px-4 sm:px-6 py-2 sm:py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 text-xs sm:text-sm font-bold hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handlePublish}
                      disabled={
                        !formQuestion.trim() || !formAnswer.trim() || isSaving
                      }
                      className="px-4 sm:px-6 py-2 sm:py-2.5 rounded-xl bg-[#c83b4c] text-white text-xs sm:text-sm font-bold hover:bg-red-700 transition-colors shadow-sm disabled:opacity-50"
                    >
                      {editingId ? "Update FAQ" : "Publish FAQ"}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {!isComposing && selectedItem && (
              <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col h-fit animate-in fade-in slide-in-from-bottom-2 duration-300 w-full max-w-full min-w-0">
                <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-100 dark:border-gray-700/50 flex items-center justify-between flex-shrink-0 bg-gray-50/50 dark:bg-gray-800/50 min-w-0 gap-2 w-full">
                  <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                    <button
                      onClick={handleBack}
                      className="xl:hidden flex-shrink-0 text-gray-600 dark:text-gray-300"
                    >
                      <Icons.ChevronLeft />
                    </button>
                    <span className="px-2 sm:px-3 py-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 rounded text-[9px] sm:text-[10px] font-bold uppercase tracking-wider shadow-sm truncate">
                      {selectedItem.category}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
                    <button
                      onClick={handleEdit}
                      className="flex items-center justify-center sm:justify-start gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 bg-white dark:bg-gray-800 text-blue-500 border border-blue-200 dark:border-blue-900/50 text-[10px] sm:text-[11px] font-bold rounded-full shadow-sm hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors"
                    >
                      <Icons.PencilEdit />{" "}
                      <span className="hidden sm:inline">Edit</span>
                    </button>
                    <button
                      onClick={handleDeleteClick}
                      className="flex items-center justify-center sm:justify-start gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 bg-white dark:bg-gray-800 text-red-500 border border-red-200 dark:border-red-900/50 text-[10px] sm:text-[11px] font-bold rounded-full shadow-sm hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
                    >
                      <Icons.Trash />{" "}
                      <span className="hidden sm:inline">Delete</span>
                    </button>
                  </div>
                </div>

                <div className="flex flex-col p-4 sm:p-6 lg:p-8 gap-5 sm:gap-8 w-full">
                  <div className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden shadow-sm w-full flex flex-col flex-shrink-0">
                    <div className="bg-gray-100 dark:bg-gray-800/80 px-3 sm:px-4 py-2 text-gray-500 dark:text-gray-400 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider border-b border-gray-200 dark:border-gray-700 w-full">
                      Question
                    </div>
                    <div className="p-3 sm:p-4 text-sm sm:text-base font-bold text-gray-800 dark:text-gray-100 bg-white dark:bg-gray-900 break-words w-full whitespace-pre-wrap">
                      {selectedItem.question}
                    </div>
                  </div>

                  <div className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden shadow-sm w-full flex flex-col flex-shrink-0">
                    <div className="bg-[#c83b4c]/90 dark:bg-red-900/50 px-3 sm:px-4 py-2 text-white text-[10px] sm:text-[11px] font-bold uppercase tracking-wider w-full">
                      Answer
                    </div>
                    <div
                      className="rendered-rich-text p-3 sm:p-4 text-xs sm:text-sm text-gray-700 dark:text-gray-300 leading-relaxed bg-white dark:bg-gray-900 break-words whitespace-pre-wrap w-full"
                      dangerouslySetInnerHTML={{ __html: selectedItem.answer }}
                    />
                  </div>

                  <div className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden shadow-sm w-full flex flex-col flex-shrink-0 mb-4 sm:mb-0">
                    <div className="bg-gray-100 dark:bg-gray-800/80 px-3 sm:px-4 py-2 text-gray-500 dark:text-gray-400 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider border-b border-gray-200 dark:border-gray-700 w-full">
                      Tags
                    </div>
                    <div className="p-3 sm:p-4 bg-white dark:bg-gray-900 flex flex-wrap gap-2 items-start w-full">
                      {selectedItem.tags.length > 0 ? (
                        selectedItem.tags.map((tag) => (
                          <span
                            key={tag}
                            className="inline-flex items-center px-2.5 sm:px-3 py-1 rounded-full text-[10px] sm:text-[11px] border border-[#c83b4c] dark:border-red-500/50 text-[#c83b4c] dark:text-red-400 bg-red-50 dark:bg-red-900/20 font-semibold break-all"
                          >
                            #{tag}
                          </span>
                        ))
                      ) : (
                        <span className="text-[11px] sm:text-xs text-gray-400 dark:text-gray-500 italic">
                          No tags assigned
                        </span>
                      )}
                    </div>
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
