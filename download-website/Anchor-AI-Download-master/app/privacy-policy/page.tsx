"use client";

import React, { useEffect, useState } from "react";
// Ensure this path matches where your ThemeContext is located relative to this file
import { useTheme } from "../../context/ThemeContext";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
const HF_API_TOKEN = process.env.NEXT_PUBLIC_HF_API_TOKEN;

interface PolicySection {
  _id?: string;
  title: string;
  content: string;
}

interface PolicyHistoryRecord {
  effectivityDate: string;
  archivedDate: string;
  updatedBy: string;
  sections: PolicySection[];
}

// --- HISTORY MODAL COMPONENT ---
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
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 sm:p-6 transition-opacity">
      <div className="bg-white dark:bg-neutral-900 w-full max-w-3xl max-h-[85vh] rounded-[2rem] shadow-2xl flex flex-col overflow-hidden border border-slate-200 dark:border-neutral-800 anim-fade-up">
        <div className="flex items-center justify-between p-6 border-b border-slate-100 dark:border-neutral-800 bg-slate-50 dark:bg-neutral-900/50">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <i className="fa-solid fa-clock-rotate-left text-rose-500"></i>{" "}
              {policyName} Archive
            </h2>
            <p className="text-sm text-slate-500 dark:text-neutral-400 mt-1">
              Review previous versions of our policies.
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 flex items-center justify-center hover:bg-slate-200 dark:hover:bg-neutral-800 rounded-full transition-colors text-slate-500"
          >
            <i className="fa-solid fa-xmark text-lg"></i>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 bg-white dark:bg-neutral-950 custom-scrollbar">
          {history.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400 text-center">
              <i className="fa-solid fa-folder-open text-4xl mb-4 opacity-50"></i>
              <p className="text-sm font-medium">
                No previous versions available.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {history.map((record, index) => (
                <div
                  key={index}
                  className="border border-slate-200 dark:border-neutral-800 rounded-2xl overflow-hidden transition-all bg-slate-50 dark:bg-neutral-900/30"
                >
                  <button
                    onClick={() =>
                      setExpandedIndex(expandedIndex === index ? null : index)
                    }
                    className="w-full flex items-center justify-between p-5 hover:bg-slate-100 dark:hover:bg-neutral-800 transition-colors text-left"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        Effective:{" "}
                        {new Date(record.effectivityDate).toLocaleDateString(
                          "en-US",
                          { year: "numeric", month: "long", day: "numeric" },
                        )}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-neutral-500 mt-1">
                        Archived on{" "}
                        {new Date(record.archivedDate).toLocaleDateString(
                          "en-US",
                          { year: "numeric", month: "long", day: "numeric" },
                        )}
                      </p>
                    </div>
                    <div
                      className={`transform transition-transform duration-300 ${expandedIndex === index ? "rotate-180" : ""} text-slate-400`}
                    >
                      <i className="fa-solid fa-chevron-down"></i>
                    </div>
                  </button>

                  {expandedIndex === index && (
                    <div className="p-6 bg-white dark:bg-neutral-950 border-t border-slate-200 dark:border-neutral-800 flex flex-col gap-8">
                      {record.sections.map((sec, secIdx) => (
                        <div key={secIdx} className="flex flex-col">
                          <h4 className="text-lg font-bold text-slate-900 dark:text-white mb-3">
                            {sec.title}
                          </h4>
                          <div
                            className="rendered-rich-text text-slate-700 dark:text-neutral-300 leading-relaxed text-sm sm:text-base opacity-90"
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

export default function PrivacyPolicyPage() {
  const { isDarkMode, toggleTheme } = useTheme();

  const [sections, setSections] = useState<PolicySection[]>([]);
  const [history, setHistory] = useState<PolicyHistoryRecord[]>([]);
  const [lastUpdated, setLastUpdated] = useState<string>("");
  const [loading, setLoading] = useState(true);

  const [showStickyScroll, setShowStickyScroll] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/policies/privacy`, {
      headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data) {
          setSections(data.data.sections || []);
          setHistory(data.data.history || []); // Set history from backend
          if (data.data.lastUpdated) {
            setLastUpdated(
              new Date(data.data.lastUpdated).toLocaleDateString("en-US", {
                year: "numeric",
                month: "long",
                day: "numeric",
              }),
            );
          }
        }
      })
      .catch((err) => console.error("Failed to load privacy policy", err))
      .finally(() => setLoading(false));
  }, []);

  // Scroll listener for sticky button
  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      const windowHeight = window.innerHeight;
      const documentHeight = document.documentElement.scrollHeight;
      const isPastTop = scrollY > 150;
      const isNearBottom = windowHeight + scrollY >= documentHeight - 200;
      setShowStickyScroll(isPastTop && !isNearBottom);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Prevent background scrolling when modal is open
  useEffect(() => {
    if (isHistoryModalOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isHistoryModalOpen]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-neutral-950 text-slate-900 dark:text-neutral-100 antialiased transition-colors duration-500 py-16 px-6 relative overflow-x-hidden selection:bg-rose-600 selection:text-white">
      <style
        dangerouslySetInnerHTML={{
          __html: `
        .rendered-rich-text ul { list-style-type: disc !important; padding-left: 1.5rem !important; margin-bottom: 0.5rem; }
        .rendered-rich-text ol { list-style-type: decimal !important; padding-left: 1.5rem !important; margin-bottom: 0.5rem; }
        .rendered-rich-text li { margin-bottom: 0.25rem; }
        .rendered-rich-text b, .rendered-rich-text strong { font-weight: 700 !important; }
        .rendered-rich-text i, .rendered-rich-text em { font-style: italic !important; }
        .rendered-rich-text p { margin-bottom: 0.5rem; }
      `,
        }}
      />

      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(225,29,72,0.05),transparent_50%)] dark:bg-[radial-gradient(circle_at_50%_0%,rgba(225,29,72,0.1),transparent_50%)] pointer-events-none" />

      <div className="max-w-4xl mx-auto relative z-10">
        <div className="flex items-center justify-between mb-10">
          <a
            href="/"
            className="inline-flex items-center gap-2 text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 font-bold transition-colors"
          >
            <i className="fa-solid fa-arrow-left"></i>
            Back to Home
          </a>
          <button
            onClick={toggleTheme}
            className="flex items-center justify-center h-10 w-10 rounded-full bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 shadow-sm hover:bg-slate-100 dark:hover:bg-neutral-800 transition-all duration-300"
          >
            {isDarkMode ? (
              <i className="fa-solid fa-sun text-rose-400"></i>
            ) : (
              <i className="fa-solid fa-moon text-rose-600"></i>
            )}
          </button>
        </div>

        <div className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-[2rem] p-8 sm:p-12 shadow-xl dark:shadow-2xl">
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-slate-900 dark:text-white mb-4">
            Privacy Policy
          </h1>

          {/* Dynamic Effective Date & History Trigger */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-12 pb-8 border-b border-slate-100 dark:border-neutral-800">
            <p className="text-slate-500 dark:text-neutral-400 font-medium">
              Effective Date:{" "}
              {loading ? (
                <span className="inline-block w-24 h-4 bg-slate-200 dark:bg-neutral-800 rounded animate-pulse align-middle"></span>
              ) : (
                lastUpdated || "Not specified"
              )}
            </p>
            {!loading && history.length > 0 && (
              <button
                onClick={() => setIsHistoryModalOpen(true)}
                className="inline-flex items-center gap-2 text-sm font-bold text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 transition-colors"
              >
                <i className="fa-solid fa-clock-rotate-left"></i> View Previous
                Versions
              </button>
            )}
          </div>

          <div className="space-y-12 text-slate-700 dark:text-neutral-300 leading-relaxed text-base sm:text-lg">
            {loading ? (
              <div className="space-y-12 animate-pulse">
                {[1, 2, 3].map((i) => (
                  <section key={i}>
                    <div className="h-8 bg-slate-200 dark:bg-neutral-800 rounded-lg w-1/3 mb-4"></div>
                    <div className="space-y-3">
                      <div className="h-4 bg-slate-200 dark:bg-neutral-800 rounded w-full"></div>
                      <div className="h-4 bg-slate-200 dark:bg-neutral-800 rounded w-5/6"></div>
                      <div className="h-4 bg-slate-200 dark:bg-neutral-800 rounded w-4/6"></div>
                    </div>
                  </section>
                ))}
              </div>
            ) : sections.length > 0 ? (
              sections.map((sec, index) => (
                <section key={sec._id || index}>
                  {sec.title && (
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">
                      {sec.title}
                    </h2>
                  )}
                  <div
                    className="whitespace-pre-wrap rendered-rich-text"
                    dangerouslySetInnerHTML={{ __html: sec.content }}
                  />
                </section>
              ))
            ) : (
              <p className="text-center italic">
                No privacy policy content available at this time.
              </p>
            )}

            {!loading && (
              <section className="bg-slate-50 dark:bg-neutral-800/50 p-6 rounded-2xl mt-8">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-3">
                  Contact Us
                </h2>
                <p className="mb-2">
                  If you have questions, concerns, or requests regarding this
                  Privacy Policy or the handling of your personal information,
                  you may contact us at:
                </p>
                <p className="font-bold text-rose-600 dark:text-rose-400">
                  Email: support@anchorai.site
                </p>
              </section>
            )}

            {/* Bottom Archive Banner */}
            {!loading && history.length > 0 && (
              <section className="bg-slate-50 dark:bg-neutral-800/50 p-6 rounded-2xl mt-12 flex flex-col sm:flex-row items-center justify-between gap-4 border border-slate-100 dark:border-neutral-800">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    Policy Archive
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-neutral-400 mt-1">
                    Review older versions of this privacy policy.
                  </p>
                </div>
                <button
                  onClick={() => setIsHistoryModalOpen(true)}
                  className="px-5 py-2.5 bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-700 rounded-xl text-sm font-bold text-slate-700 dark:text-neutral-300 hover:bg-slate-50 dark:hover:bg-neutral-800 transition-colors shadow-sm whitespace-nowrap"
                >
                  <i className="fa-solid fa-folder-open mr-2"></i> Browse
                  History
                </button>
              </section>
            )}

            {/* Scroll to Top Button */}
            {!loading && sections.length > 0 && (
              <div className="mt-8 pt-8 border-t border-slate-100 dark:border-neutral-800 flex justify-center">
                <button
                  onClick={() =>
                    window.scrollTo({ top: 0, behavior: "smooth" })
                  }
                  className="flex items-center gap-2 px-6 py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-full font-semibold transition-colors shadow-md"
                >
                  <i className="fa-solid fa-arrow-up"></i>
                  Scroll to Top
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sticky Scroll to Top Button */}
      <button
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        className={`fixed bottom-8 right-8 z-50 flex items-center justify-center w-14 h-14 bg-rose-600 hover:bg-rose-700 text-white rounded-full shadow-[0_10px_20px_rgba(225,29,72,0.3)] transition-all duration-300 transform ${
          showStickyScroll
            ? "opacity-100 translate-y-0 pointer-events-auto"
            : "opacity-0 translate-y-10 pointer-events-none"
        }`}
        aria-label="Scroll to top"
      >
        <i className="fa-solid fa-arrow-up text-xl"></i>
      </button>

      {/* History Modal Portal */}
      <HistoryModal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        policyName="Privacy Policy"
        history={history}
      />
    </div>
  );
}
