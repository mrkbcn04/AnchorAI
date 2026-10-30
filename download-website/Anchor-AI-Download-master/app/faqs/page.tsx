"use client";

import React, { useEffect, useState } from "react";
// Ensure this path matches where your ThemeContext is located relative to this file
import { useTheme } from "../../context/ThemeContext";

// --- DYNAMIC ENVIRONMENT VARIABLES ---
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
const HF_API_TOKEN = process.env.NEXT_PUBLIC_HF_API_TOKEN;

interface FAQData {
  _id: string;
  category: string;
  question: string;
  answer: string;
  tags?: string[];
  createdAt?: string;
}

export default function FaqsPage() {
  // Use global context instead of local state!
  const { isDarkMode, toggleTheme } = useTheme();

  const [faqs, setFaqs] = useState<FAQData[]>([]);
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showStickyScroll, setShowStickyScroll] = useState(false);

  useEffect(() => {
    const fetchFaqs = async () => {
      setLoading(true);
      try {
        const response = await fetch(`${API_BASE_URL}/api/faqs`, {
          headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
        });
        if (response.ok) {
          const data = await response.json();
          if (data.success && data.data) {
            setFaqs(data.data.reverse());
          }
        }
      } catch (error) {
        console.error("Failed to fetch FAQs", error);
      } finally {
        setLoading(false);
      }
    };
    fetchFaqs();
  }, []);

  // Scroll listener for sticky button
  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      const windowHeight = window.innerHeight;
      const documentHeight = document.documentElement.scrollHeight;

      // Show when the top back button is roughly out of view
      const isPastTop = scrollY > 150;
      // Hide when approaching the bottom where the static button lives
      const isNearBottom = windowHeight + scrollY >= documentHeight - 200;

      setShowStickyScroll(isPastTop && !isNearBottom);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll(); // Initialize on mount
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const toggleFaq = (id: string) => {
    setOpenFaqId(openFaqId === id ? null : id);
  };

  const categoriesOrder = [
    "Main FAQs",
    "Hazard Scanner",
    "Evacuation Map",
    "To-Go Bag",
    "Community",
    "The App",
  ];

  const groupedFaqs = faqs.reduce(
    (acc, faq) => {
      const cat = faq.category || "Other";
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(faq);
      return acc;
    },
    {} as Record<string, FAQData[]>,
  );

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
            Frequently Asked Questions
          </h1>
          <p className="text-slate-500 dark:text-neutral-400 font-medium mb-12 pb-8 border-b border-slate-100 dark:border-neutral-800">
            Find answers to common questions about AnchorAI's features,
            capabilities, and settings.
          </p>

          {loading ? (
            /* --- FAQ SKELETON LOADING --- */
            <div className="space-y-12 animate-pulse">
              {[1, 2].map((categoryIndex) => (
                <section key={categoryIndex}>
                  <div className="h-8 bg-slate-200 dark:bg-neutral-800 rounded-lg w-1/4 mb-6 ml-4"></div>
                  <div className="space-y-4">
                    {[1, 2, 3].map((faqIndex) => (
                      <div
                        key={faqIndex}
                        className="h-16 bg-slate-200 dark:bg-neutral-800 rounded-2xl w-full"
                      ></div>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <div className="space-y-12">
              {/* Render ordered standard categories */}
              {categoriesOrder.map((category) => {
                const categoryFaqs = groupedFaqs[category] || [];
                if (categoryFaqs.length === 0) return null;

                return (
                  <section key={category}>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6 border-l-4 border-rose-500 pl-4">
                      {category}
                    </h2>
                    <div className="space-y-4">
                      {categoryFaqs.map((faq: FAQData, index: number) => (
                        <div
                          key={faq._id || index}
                          className="border border-slate-200 dark:border-neutral-800 rounded-2xl overflow-hidden bg-slate-50 dark:bg-neutral-900/50"
                        >
                          <button
                            onClick={() => toggleFaq(faq._id)}
                            className="w-full flex items-center justify-between p-4 sm:p-6 text-left hover:bg-slate-100 dark:hover:bg-neutral-800/80 transition-colors"
                          >
                            <span className="text-base sm:text-lg font-bold text-slate-800 dark:text-neutral-200 pr-4">
                              {faq.question}
                            </span>
                            <i
                              className={`fa-solid fa-chevron-down text-slate-400 transition-transform duration-300 ${
                                openFaqId === faq._id ? "rotate-180" : ""
                              }`}
                            ></i>
                          </button>
                          <div
                            className={`transition-all duration-300 ease-in-out overflow-hidden ${
                              openFaqId === faq._id
                                ? "max-h-[1000px] border-t border-slate-200 dark:border-neutral-800"
                                : "max-h-0"
                            }`}
                          >
                            <div
                              className="p-4 sm:p-6 text-slate-600 dark:text-neutral-400 leading-relaxed text-sm sm:text-base rendered-rich-text"
                              dangerouslySetInnerHTML={{ __html: faq.answer }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                );
              })}

              {/* Render any extra/custom categories */}
              {Object.keys(groupedFaqs)
                .filter((cat) => !categoriesOrder.includes(cat))
                .map((category) => (
                  <section key={category}>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6 border-l-4 border-rose-500 pl-4">
                      {category}
                    </h2>
                    <div className="space-y-4">
                      {groupedFaqs[category].map(
                        (faq: FAQData, index: number) => (
                          <div
                            key={faq._id || index}
                            className="border border-slate-200 dark:border-neutral-800 rounded-2xl overflow-hidden bg-slate-50 dark:bg-neutral-900/50"
                          >
                            <button
                              onClick={() => toggleFaq(faq._id)}
                              className="w-full flex items-center justify-between p-4 sm:p-6 text-left hover:bg-slate-100 dark:hover:bg-neutral-800/80 transition-colors"
                            >
                              <span className="text-base sm:text-lg font-bold text-slate-800 dark:text-neutral-200 pr-4">
                                {faq.question}
                              </span>
                              <i
                                className={`fa-solid fa-chevron-down text-slate-400 transition-transform duration-300 ${
                                  openFaqId === faq._id ? "rotate-180" : ""
                                }`}
                              ></i>
                            </button>
                            <div
                              className={`transition-all duration-300 ease-in-out overflow-hidden ${
                                openFaqId === faq._id
                                  ? "max-h-[1000px] border-t border-slate-200 dark:border-neutral-800"
                                  : "max-h-0"
                              }`}
                            >
                              <div
                                className="p-4 sm:p-6 text-slate-600 dark:text-neutral-400 leading-relaxed text-sm sm:text-base rendered-rich-text"
                                dangerouslySetInnerHTML={{ __html: faq.answer }}
                              />
                            </div>
                          </div>
                        ),
                      )}
                    </div>
                  </section>
                ))}
            </div>
          )}

          {/* Scroll to Top Button */}
          {!loading && faqs.length > 0 && (
            <div className="mt-12 pt-8 border-t border-slate-100 dark:border-neutral-800 flex justify-center">
              <button
                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                className="flex items-center gap-2 px-6 py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-full font-semibold transition-colors shadow-md"
              >
                <i className="fa-solid fa-arrow-up"></i>
                Scroll to Top
              </button>
            </div>
          )}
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
    </div>
  );
}
