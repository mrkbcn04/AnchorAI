"use client";

import React, { useState, useEffect, useRef } from "react";
import { useTheme } from "../context/ThemeContext";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
const HF_API_TOKEN = process.env.NEXT_PUBLIC_HF_API_TOKEN;
const CAPTCHA_API_URL = "https://mrkbcn04-captcha.hf.space";

// --- INTERSECTION OBSERVER HOOK ---
function useInView(threshold = 0.15) {
  const ref = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold]);

  return { ref, inView };
}

const teamData = [
  {
    id: 1,
    name: "Angelie Nicole A. Avena",
    role: "Project Manager",
    email: "a.avena@anchorai.site",
    img: "https://res.cloudinary.com/bdcnbdww/image/upload/v1786338268/Avena_Angelie_hikfdq.jpg",
    bio: "Leads the vision behind AnchorAI and keeps the team focused on building something people genuinely trust and rely on.",
  },
  {
    id: 2,
    name: "Robert Khen D. Borromeo",
    role: "Programmer Specialist",
    email: "r.borromeo@anchorai.site",
    img: "https://res.cloudinary.com/bdcnbdww/image/upload/v1786338269/Borromeo_Robert_ya6ja6.png",
    bio: "Full-stack wizard with a passion for scalable architecture, clean code, and shipping features that actually hold up in production.",
  },
  {
    id: 3,
    name: "Mark Luis J. Bacuño",
    role: "System Analyst Specialist",
    email: "m.bacuno@anchorai.site",
    img: "https://res.cloudinary.com/bdcnbdww/image/upload/v1786338269/Bacu%C3%B1o_Mark_p7bfml.png",
    bio: "Specialist in API optimization, database management, and server security — the person who keeps everything running quietly in the background.",
  },
  {
    id: 4,
    name: "Leonardo R. Avena",
    role: "Quality Assurance Specialist",
    email: "l.avena@anchorai.site",
    img: "https://res.cloudinary.com/bdcnbdww/image/upload/v1786338269/Avena_Leonardo_eg9yad.png",
    bio: "Ensuring that the system and its development meet the quality standards",
  },
];

function DeveloperCard({ dev }: { dev: (typeof teamData)[0] }) {
  const [isFlipped, setIsFlipped] = useState(false);

  return (
    <div
      className="group relative w-full h-[380px] cursor-pointer"
      style={{ perspective: "1000px" }}
      onClick={() => setIsFlipped(!isFlipped)}
    >
      <div
        className="w-full h-full relative transition-transform duration-700 shadow-xl rounded-3xl"
        style={{
          transformStyle: "preserve-3d",
          transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)",
        }}
      >
        <div
          className="absolute inset-0 w-full h-full bg-white dark:bg-neutral-950 rounded-3xl p-6 border border-slate-200 dark:border-neutral-800 text-center flex flex-col items-center justify-center shadow-lg hover:shadow-rose-500/10 transition-all duration-300"
          style={{ backfaceVisibility: "hidden" }}
        >
          <div className="w-28 h-28 mx-auto rounded-full mb-5 overflow-hidden shadow-sm border-2 border-rose-100 dark:border-rose-900/30 bg-rose-50 dark:bg-neutral-800 transition-transform duration-500 group-hover:scale-105">
            <img
              src={dev.img}
              alt={dev.name}
              className="w-full h-full object-cover object-center"
            />
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
            {dev.name}
          </h3>
          <p className="text-rose-600 dark:text-rose-500 font-black text-[10px] uppercase tracking-[0.2em] mb-4">
            {dev.role}
          </p>
          <p className="text-[13px] font-medium text-slate-500 dark:text-neutral-400 flex items-center justify-center gap-2">
            <i className="fa-regular fa-envelope"></i>
            {dev.email}
          </p>
          <div className="absolute bottom-5 inset-x-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            <span className="text-[10px] font-bold text-rose-500/80 uppercase tracking-widest flex items-center justify-center gap-1.5">
              <i className="fa-solid fa-hand-pointer"></i> Click to view role
              specifics
            </span>
          </div>
        </div>

        <div
          className="absolute inset-0 w-full h-full bg-white dark:bg-neutral-950 rounded-3xl overflow-hidden border border-slate-200 dark:border-neutral-800 text-center flex flex-col shadow-lg"
          style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
        >
          <div className="relative w-full h-[180px] bg-rose-50 dark:bg-neutral-800 shrink-0">
            <img
              src={dev.img}
              alt={dev.name}
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute top-4 left-4 w-9 h-9 flex items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/60 transition-colors backdrop-blur-md">
              <i className="fa-solid fa-arrow-rotate-left text-sm"></i>
            </div>
            <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-white dark:from-neutral-950 to-transparent"></div>
          </div>
          <div className="relative z-10 flex flex-col items-center justify-start flex-1 px-6 pt-2 pb-6">
            <h3 className="text-lg font-black text-slate-900 dark:text-white mb-2 leading-tight">
              {dev.name}
            </h3>
            <p className="text-rose-600 dark:text-rose-500 font-black text-[10px] uppercase tracking-[0.2em] mb-4">
              {dev.role}
            </p>
            <p className="text-[13px] text-slate-500 dark:text-neutral-400 leading-[1.6] font-normal">
              {dev.bio}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AnchorAILanding() {
  const { isDarkMode, toggleTheme } = useTheme();

  const homeImages = [
    {
      src: "/Home1.png",
      title: "Be Updated to Your Community",
      desc: "Crowdsourced safety updates keep you informed about immediate neighborhood status.",
    },
    {
      src: "/Home2.png",
      title: "Your #1 Preparedness App",
      desc: "Your direct hub for structural risk detection and emergency asset tracking.",
    },
    {
      src: "/Home3.png",
      title: "Keep Posted for the Latest Updates",
      desc: "Get real-time announcements, emergency hotlines, and localized advisories instantly.",
    },
  ];

  const scanImages = [
    {
      src: "/singlescan.png",
      label: "Single Scan",
      title: "Instant Hazard Detection",
      desc: "Point your camera at a crack or exposed wire to identify structural and electrical risks instantly.",
    },
    {
      src: "/fullscan.png",
      label: "Full Assessment",
      title: "Complete Building Audits",
      desc: "Run systematic multi-floor, multi-room structural checks. Generates detailed safety summaries dynamically.",
    },
    {
      src: "/savescan.png",
      label: "Saved Assessments",
      title: "Historical Progress Tracking",
      desc: "Track historical assessments over time to watch for deteriorating property conditions.",
    },
  ];

  const [landingFaqs, setLandingFaqs] = useState<any[]>([]);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);
  const [showAllFaqs, setShowAllFaqs] = useState(false);

  const toggleFaq = (index: number) =>
    setOpenFaqIndex(openFaqIndex === index ? null : index);

  const heroSection = useInView(0.1);
  const featuresSection = useInView(0.1);
  const scannerSection = useInView(0.1);
  const togobagSection = useInView(0.1);
  const mapsSection = useInView(0.1);
  const faqSection = useInView(0.1);
  const aboutSection = useInView(0.1);
  const contactSection = useInView(0.1);

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => setShowScrollTop(window.scrollY > 500);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const marqueeRef = useRef<HTMLDivElement>(null);
  const [centeredMarqueeIndex, setCenteredMarqueeIndex] = useState<
    number | null
  >(null);
  const [isMarqueePaused, setIsMarqueePaused] = useState(false);
  const lastCenteredIndexRef = useRef<number | null>(null);

  useEffect(() => {
    let rAF: number;
    const checkCenter = () => {
      if (!isMarqueePaused && marqueeRef.current) {
        const children = Array.from(marqueeRef.current.children);
        const windowCenter = window.innerWidth / 2;
        for (let i = 0; i < children.length; i++) {
          const child = children[i] as HTMLElement;
          const rect = child.getBoundingClientRect();
          if (rect.right < 0 || rect.left > window.innerWidth) continue;
          const childCenter = rect.left + rect.width / 2;
          if (Math.abs(childCenter - windowCenter) < 15) {
            if (lastCenteredIndexRef.current !== i) {
              setIsMarqueePaused(true);
              setCenteredMarqueeIndex(i);
              lastCenteredIndexRef.current = i;
              setTimeout(() => {
                setCenteredMarqueeIndex(null);
                setIsMarqueePaused(false);
              }, 5000);
              break;
            }
          }
        }
      }
      rAF = requestAnimationFrame(checkCenter);
    };
    rAF = requestAnimationFrame(checkCenter);
    return () => cancelAnimationFrame(rAF);
  }, [isMarqueePaused]);

  const [activeScannerIndex, setActiveScannerIndexState] = useState(0);
  const activeScannerIndexRef = useRef(0);
  const scannerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const scannerTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const setActiveScannerIndex = (idx: number) => {
    setActiveScannerIndexState(idx);
    activeScannerIndexRef.current = idx;
  };

  const startScannerLoop = (startIndex = 0) => {
    setActiveScannerIndex(startIndex);
    if (scannerIntervalRef.current) clearInterval(scannerIntervalRef.current);
    scannerIntervalRef.current = setInterval(() => {
      setActiveScannerIndex((activeScannerIndexRef.current + 1) % 3);
    }, 5000);
  };

  useEffect(() => {
    if (scannerSection.inView) startScannerLoop(0);
    return () => {
      if (scannerIntervalRef.current) clearInterval(scannerIntervalRef.current);
      if (scannerTimeoutRef.current) clearTimeout(scannerTimeoutRef.current);
    };
  }, [scannerSection.inView]);

  const handleScannerMouseEnter = (index: number) => {
    if (scannerIntervalRef.current) clearInterval(scannerIntervalRef.current);
    if (scannerTimeoutRef.current) clearTimeout(scannerTimeoutRef.current);
    setActiveScannerIndex(index);
  };

  const handleScannerMouseLeave = () => {
    if (scannerTimeoutRef.current) clearTimeout(scannerTimeoutRef.current);
    scannerTimeoutRef.current = setTimeout(() => {
      const nextIndex = (activeScannerIndexRef.current + 1) % 3;
      startScannerLoop(nextIndex);
    }, 3000);
  };

  const scrollToSection = (
    e: React.MouseEvent<HTMLAnchorElement | HTMLButtonElement>,
    sectionId: string,
  ) => {
    e.preventDefault();
    setIsMobileMenuOpen(false);
    const element = document.getElementById(sectionId);
    if (element) {
      const headerOffset = 90;
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.scrollY - headerOffset;
      window.scrollTo({ top: offsetPosition, behavior: "smooth" });
    }
  };

  const [apkUrl, setApkUrl] = useState("");
  const [appVersion, setAppVersion] = useState("");
  const [totalDownloads, setTotalDownloads] = useState<number | null>(null);

  useEffect(() => {
    const fetchLatestApkUrl = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/download/apk`, {
          headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
        });
        if (response.ok) {
          const data = await response.json();
          if (data.success && data.downloadUrl) setApkUrl(data.downloadUrl);
        }
      } catch (error) {
        console.error("Failed to fetch latest APK URL", error);
      }
    };

    const fetchAppVersion = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/app-version`, {
          headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
        });
        if (response.ok) {
          const data = await response.json();
          if (data.latestVersion) setAppVersion(data.latestVersion);
        }
      } catch (error) {
        console.error("Failed to fetch latest app version", error);
      }
    };

    const fetchTotalDownloads = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/downloads/count`, {
          headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
        });
        if (response.ok) {
          const data = await response.json();
          if (data.success && data.totalDownloads !== undefined)
            setTotalDownloads(data.totalDownloads);
        }
      } catch (error) {
        console.error("Failed to fetch total downloads", error);
      }
    };

    const fetchLiveFaqs = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/faqs`, {
          headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
        });
        if (response.ok) {
          const data = await response.json();
          if (data.success && data.data) {
            const oldestFirstFaqs = data.data.reverse();
            const mainFaqsOnly = oldestFirstFaqs.filter(
              (faq: any) => faq.category === "Main FAQs",
            );
            setLandingFaqs(mainFaqsOnly);
          }
        }
      } catch (error) {
        console.error("Failed to fetch Live FAQs", error);
      }
    };

    fetchLatestApkUrl();
    fetchAppVersion();
    fetchTotalDownloads();
    fetchLiveFaqs();
  }, []);

  // --- SINGLE KINETIC SLIDER CAPTCHA LOGIC ---
  const [captchaData, setCaptchaData] = useState<{
    sessionId: string;
    bgImage: string;
    pieceImage: string;
  } | null>(null);

  const [sliderPosition, setSliderPosition] = useState(0);
  const [isCaptchaLoading, setIsCaptchaLoading] = useState(false);

  const fetchNewCaptcha = async () => {
    setIsCaptchaLoading(true);
    setSliderPosition(0);
    try {
      const response = await fetch(`${CAPTCHA_API_URL}/api/captcha/generate`, {
        headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
      });
      if (response.ok) {
        const data = await response.json();
        setCaptchaData({
          sessionId: data.session_id,
          bgImage: data.bg_image,
          pieceImage: data.piece_image,
        });
      }
    } catch (err) {
      console.error("Error fetching CAPTCHA", err);
    } finally {
      setIsCaptchaLoading(false);
    }
  };

  useEffect(() => {
    fetchNewCaptcha();
  }, []);

  const [contactForm, setContactForm] = useState({
    name: "",
    email: "",
    message: "",
  });
  const [formStatus, setFormStatus] = useState({
    loading: false,
    success: false,
    error: "",
  });

  const handleFormChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    setContactForm({ ...contactForm, [e.target.name]: e.target.value });
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const email = contactForm.email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setFormStatus({
        loading: false,
        success: false,
        error: "Please enter a valid email address format.",
      });
      return;
    }
    const domain = email.split("@")[1];
    const allowedDomains = [
      "gmail.com",
      "yahoo.com",
      "icloud.com",
      "outlook.com",
    ];
    if (!allowedDomains.includes(domain)) {
      setFormStatus({
        loading: false,
        success: false,
        error: "We only accept emails from Gmail, Yahoo, Outlook, and iCloud.",
      });
      return;
    }
    if (!captchaData) {
      setFormStatus({
        loading: false,
        success: false,
        error: "Security check is still loading. Please wait a moment.",
      });
      return;
    }

    // Ensure the slider has been interacted with
    if (sliderPosition === 0) {
      setFormStatus({
        loading: false,
        success: false,
        error: "Please solve the puzzle to verify you are human.",
      });
      return;
    }

    setFormStatus({ loading: true, success: false, error: "" });

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...contactForm,
          captcha_session_id: captchaData.sessionId,
          captcha_user_x: sliderPosition, // Only sending X position now
        }),
      });

      if (response.ok) {
        setFormStatus({ loading: false, success: true, error: "" });
        setContactForm({ name: "", email: "", message: "" });
        fetchNewCaptcha();
      } else {
        const data = await response.json();
        setFormStatus({
          loading: false,
          success: false,
          error:
            data.error || "Verification failed. Pattern or position incorrect.",
        });
        fetchNewCaptcha();
      }
    } catch (error) {
      setFormStatus({
        loading: false,
        success: false,
        error: "Network error. Please try again later.",
      });
      fetchNewCaptcha();
    }
  };

  const [isDownloadModalOpen, setIsDownloadModalOpen] = useState(false);
  const [isQrMinimized, setIsQrMinimized] = useState(false);

  useEffect(() => {
    document.body.style.overflow = isDownloadModalOpen ? "hidden" : "unset";
  }, [isDownloadModalOpen]);

  const handleDownloadClick = async () => {
    if (!apkUrl) return;
    setIsDownloadModalOpen(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/downloads/increment`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
      });
      if (response.ok) {
        const data = await response.json();
        if (data.success && data.totalDownloads !== undefined)
          setTotalDownloads(data.totalDownloads);
      }
    } catch (error) {
      console.error("Failed to increment download counter", error);
    }
    setTimeout(() => {
      const link = document.createElement("a");
      link.href = apkUrl;
      link.setAttribute("download", "anchor-ai.apk");
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }, 3500);
  };

  const schemaMarkup = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "AnchorAI",
    operatingSystem: "Android",
    applicationCategory: "UtilitiesApplication, SafetyApplication",
    description:
      "Smart disaster preparedness mobile application featuring local AI diagnostics scanner structural checks and real-time evacuation routing mapping for San Jose del Monte.",
    offers: { "@type": "Offer", price: "0", priceCurrency: "PHP" },
  };

  // Kinetic calculation: map slider width (260px) to 360 degrees
  const currentRotation = (sliderPosition / 260) * 360;

  return (
    <div className="min-h-screen bg-white text-slate-900 dark:bg-neutral-950 dark:text-neutral-100 antialiased transition-colors duration-500 selection:bg-rose-600 selection:text-white relative overflow-x-hidden">
      <style
        dangerouslySetInnerHTML={{
          __html: `
        .no-arrows::-webkit-inner-spin-button, .no-arrows::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
        .no-arrows { -moz-appearance: textfield; }
        .rendered-rich-text ul { list-style-type: disc !important; padding-left: 1.5rem !important; margin-bottom: 0.5rem; }
        .rendered-rich-text ol { list-style-type: decimal !important; padding-left: 1.5rem !important; margin-bottom: 0.5rem; }
        .rendered-rich-text li { margin-bottom: 0.25rem; }
        .rendered-rich-text b, .rendered-rich-text strong { font-weight: 700 !important; }
        .rendered-rich-text i, .rendered-rich-text em { font-style: italic !important; }
        .rendered-rich-text p { margin-bottom: 0.5rem; }
      `,
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaMarkup) }}
      />

      <div className="fixed top-6 inset-x-0 z-50 flex justify-center px-4 pointer-events-none">
        <header className="pointer-events-auto relative w-full max-w-6xl rounded-full border border-white/20 dark:border-neutral-800/80 bg-[#DF475A]/95 dark:bg-neutral-950/80 backdrop-blur-xl shadow-2xl transition-all duration-500">
          <div className="flex items-center justify-between px-6 py-3">
            <div
              className="flex items-center gap-2 cursor-pointer"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            >
              <img
                src="/logo.png"
                alt="AnchorAI Logo"
                className="h-8 w-auto transition-all duration-300"
              />
              <span className="text-xl font-black tracking-tight text-white bg-clip-text transition-all duration-300">
                AnchorAI
              </span>
            </div>

            <nav className="hidden md:flex items-center justify-center gap-6 lg:gap-8 text-sm font-bold text-white dark:text-neutral-300">
              <a
                href="#features"
                onClick={(e) => scrollToSection(e, "features")}
                className="hover:text-white/70 dark:hover:text-white transition-colors"
              >
                Features
              </a>
              <a
                href="#scanner"
                onClick={(e) => scrollToSection(e, "scanner")}
                className="hover:text-white/70 dark:hover:text-white transition-colors"
              >
                AI Scanner
              </a>
              <a
                href="#togobag"
                onClick={(e) => scrollToSection(e, "togobag")}
                className="hover:text-white/70 dark:hover:text-white transition-colors"
              >
                To-Go Bag
              </a>
              <a
                href="#maps"
                onClick={(e) => scrollToSection(e, "maps")}
                className="hover:text-white/70 dark:hover:text-white transition-colors"
              >
                Maps
              </a>
              <a
                href="#faqs"
                onClick={(e) => scrollToSection(e, "faqs")}
                className="hover:text-white/70 dark:hover:text-white transition-colors"
              >
                FAQs
              </a>
              <a
                href="#about"
                onClick={(e) => scrollToSection(e, "about")}
                className="hover:text-white/70 dark:hover:text-white transition-colors"
              >
                About Us
              </a>
              <a
                href="#contact"
                onClick={(e) => scrollToSection(e, "contact")}
                className="hover:text-white/70 dark:hover:text-white transition-colors"
              >
                Contact Us
              </a>
            </nav>

            <div className="flex items-center gap-3">
              <button
                onClick={toggleTheme}
                className="flex items-center justify-center h-10 w-10 rounded-full bg-white/10 dark:bg-white/5 text-white hover:bg-white/20 transition-all duration-300 hover:scale-110 active:scale-95"
              >
                {isDarkMode ? (
                  <i className="fa-solid fa-sun text-[17px]"></i>
                ) : (
                  <i className="fa-solid fa-moon text-[17px]"></i>
                )}
              </button>
              <button
                className="md:hidden flex items-center justify-center h-10 w-10 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  {isMobileMenuOpen ? (
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2.5}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  ) : (
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2.5}
                      d="M4 6h16M4 12h16M4 18h16"
                    />
                  )}
                </svg>
              </button>
            </div>
          </div>

          <div
            className={`absolute top-full left-0 right-0 mt-3 overflow-hidden rounded-3xl shadow-2xl transition-all duration-300 ease-in-out ${isMobileMenuOpen ? "max-h-[400px] border border-white/20 dark:border-neutral-800/80 opacity-100 pointer-events-auto" : "max-h-0 opacity-0 border-transparent pointer-events-none"}`}
          >
            <nav className="flex flex-col items-center justify-center gap-6 py-8 bg-[#DF475A]/95 dark:bg-neutral-950/95 backdrop-blur-xl text-sm font-bold text-white transition-colors duration-500">
              <a
                href="#features"
                onClick={(e) => scrollToSection(e, "features")}
                className="hover:text-white/70 transition-colors w-full text-center"
              >
                Features
              </a>
              <a
                href="#scanner"
                onClick={(e) => scrollToSection(e, "scanner")}
                className="hover:text-white/70 transition-colors w-full text-center"
              >
                AI Scanner
              </a>
              <a
                href="#togobag"
                onClick={(e) => scrollToSection(e, "togobag")}
                className="hover:text-white/70 transition-colors w-full text-center"
              >
                To-Go Bag
              </a>
              <a
                href="#maps"
                onClick={(e) => scrollToSection(e, "maps")}
                className="hover:text-white/70 transition-colors w-full text-center"
              >
                Evacuation Maps
              </a>
              <a
                href="#faqs"
                onClick={(e) => scrollToSection(e, "faqs")}
                className="hover:text-white/70 transition-colors w-full text-center"
              >
                FAQs
              </a>
              <a
                href="#about"
                onClick={(e) => scrollToSection(e, "about")}
                className="hover:text-white/70 transition-colors w-full text-center"
              >
                About Us
              </a>
              <a
                href="#contact"
                onClick={(e) => scrollToSection(e, "contact")}
                className="hover:text-white/70 transition-colors w-full text-center text-rose-300"
              >
                Contact Us
              </a>
            </nav>
          </div>
        </header>
      </div>

      <main>
        {/* HERO SECTION */}
        <section
          ref={heroSection.ref as React.RefObject<HTMLElement>}
          className="relative overflow-hidden pt-32 pb-20 lg:pt-40 lg:pb-28 border-b border-slate-200 dark:border-neutral-900 transition-colors duration-500"
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(225,29,72,0.08),transparent_50%)] dark:bg-[radial-gradient(circle_at_30%_30%,rgba(225,29,72,0.15),transparent_50%)] transition-all duration-500" />
          <div className="mx-auto max-w-7xl px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative z-10">
            <div className="lg:col-span-7 flex flex-col justify-center text-center lg:text-left">
              <h1
                className={`text-4xl sm:text-6xl font-black tracking-tight text-slate-900 dark:text-white leading-[1.1] mb-6 transition-colors duration-500 ${heroSection.inView ? "anim-fade-left" : "opacity-0"}`}
              >
                Smart Disaster Preparedness, <br />
                <span className="bg-gradient-to-r from-rose-500 to-rose-400 bg-clip-text text-transparent">
                  Anchored in Safety.
                </span>
              </h1>
              <p
                className={`max-w-xl mx-auto lg:mx-0 text-base sm:text-lg text-slate-600 dark:text-neutral-400 leading-relaxed mb-8 transition-colors duration-500 ${heroSection.inView ? "anim-fade-left delay-200" : "opacity-0"}`}
              >
                AnchorAI bridges structural safety assessments, localized
                real-time emergency updates, and preparedness asset management
                into a single unified mobile solution.
              </p>
              <div
                className={`flex flex-col items-center lg:items-start gap-3 w-full ${heroSection.inView ? "anim-fade-left delay-400" : "opacity-0"}`}
              >
                <button
                  onClick={handleDownloadClick}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-3 rounded-2xl bg-rose-600 px-8 py-4 text-base font-bold text-white transition-all duration-300 ease-[cubic-bezier(0.25,1,0.5,1)] hover:-translate-y-2 hover:bg-rose-500 hover:shadow-[0_20px_40px_rgba(225,29,72,0.4)] shadow-lg shadow-rose-600/20"
                >
                  <i className="fa-solid fa-download text-lg"></i>
                  <span>
                    Download AnchorAI App{" "}
                    {appVersion && (
                      <span className="opacity-90 font-medium ml-1">
                        {appVersion.toLowerCase().startsWith("v")
                          ? appVersion
                          : `v${appVersion}`}
                      </span>
                    )}
                  </span>
                </button>
                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-3 gap-y-2 text-sm font-medium text-slate-500 dark:text-neutral-400 mt-2 px-1">
                  <div className="flex items-center gap-1.5">
                    <i className="fa-brands fa-android text-emerald-500 text-base"></i>
                    <span>Application is for Android only</span>
                  </div>
                  {totalDownloads !== null && (
                    <>
                      <span className="text-slate-300 dark:text-neutral-700 hidden sm:inline">
                        &bull;
                      </span>
                      <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-neutral-800/80 px-2 py-1 rounded-md border border-slate-200 dark:border-neutral-700/50 shadow-sm">
                        <i className="fa-solid fa-chart-line text-rose-500 text-xs"></i>
                        <span className="font-bold text-slate-700 dark:text-neutral-300 text-xs">
                          {totalDownloads.toLocaleString()}
                        </span>
                        <span className="text-xs">Downloads</span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
            <div className="lg:col-span-5 flex justify-center gap-4 sm:gap-6 mt-12 lg:mt-0 relative">
              <div className="absolute inset-0 bg-rose-500/10 blur-[100px] rounded-full z-0 pointer-events-none" />
              <img
                src="/start.png"
                alt="AnchorAI Phone"
                className={`w-1/2 max-w-[240px] h-auto object-contain rounded-3xl drop-shadow-[0_20px_30px_rgba(0,0,0,0.15)] dark:drop-shadow-[0_20px_30px_rgba(0,0,0,0.5)] transition-all duration-500 z-10 ${heroSection.inView ? "anim-fade-down delay-300 phone-float" : "opacity-0"}`}
              />
              <img
                src="/login.png"
                alt="AnchorAI UI"
                className={`w-1/2 max-w-[240px] h-auto object-contain rounded-3xl drop-shadow-[0_20px_30px_rgba(0,0,0,0.15)] dark:drop-shadow-[0_20px_30px_rgba(0,0,0,0.5)] transition-all duration-500 z-10 hidden sm:block ${heroSection.inView ? "anim-fade-up delay-500 phone-float-alt" : "opacity-0"}`}
                style={{ marginTop: "2.5rem" }}
              />
            </div>
          </div>
        </section>

        {/* FEATURES SECTION */}
        <section
          ref={featuresSection.ref as React.RefObject<HTMLElement>}
          id="features"
          className="py-24 bg-slate-50/50 dark:bg-neutral-900/30 border-b border-slate-200 dark:border-neutral-900 overflow-hidden transition-colors duration-500"
        >
          <div className="mx-auto max-w-7xl px-6 mb-16">
            <div
              className={`text-center max-w-3xl mx-auto ${featuresSection.inView ? "anim-fade-up" : "opacity-0"}`}
            >
              <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-slate-900 dark:text-white mb-4 transition-colors duration-500">
                Your Universal Safety Ecosystem
              </h2>
              <p className="text-lg text-slate-600 dark:text-neutral-400 transition-colors duration-500">
                Flip through the central Core Hub modules available directly
                within the AnchorAI user interface.
              </p>
            </div>
          </div>
          <div
            className={`relative w-full flex py-8 ${featuresSection.inView ? "anim-fade-in delay-300" : "opacity-0"}`}
          >
            <div
              ref={marqueeRef}
              className="flex w-max animate-marquee gap-6 px-6"
              style={{
                animationPlayState: isMarqueePaused ? "paused" : undefined,
              }}
            >
              {[...homeImages, ...homeImages, ...homeImages, ...homeImages].map(
                (item, idx) => (
                  <div
                    key={idx}
                    data-active={centeredMarqueeIndex === idx}
                    className="group relative w-[320px] sm:w-[400px] h-[550px] rounded-[2.5rem] overflow-hidden flex-shrink-0 cursor-pointer shadow-xl dark:shadow-2xl transition-all duration-700 ease-[cubic-bezier(0.25,1,0.5,1)] data-[active=true]:-translate-y-8 data-[active=true]:scale-[1.02] data-[active=true]:shadow-[0_30px_60px_rgba(244,63,94,0.3)] data-[active=true]:z-10 bg-slate-100 dark:bg-neutral-900"
                  >
                    <img
                      src={item.src}
                      alt={item.title}
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110 group-data-[active=true]:scale-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/90 via-neutral-900/40 to-transparent opacity-0 group-hover:opacity-100 group-data-[active=true]:opacity-100 transition-opacity duration-500" />
                    <div className="absolute inset-0 flex flex-col items-center justify-end p-8 text-center translate-y-8 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 group-data-[active=true]:translate-y-0 group-data-[active=true]:opacity-100 transition-all duration-500">
                      <h3 className="text-2xl font-black text-white uppercase tracking-wide mb-3 drop-shadow-md">
                        {item.title}
                      </h3>
                      <p className="text-sm text-neutral-200 font-medium leading-relaxed drop-shadow-md">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                ),
              )}
            </div>
          </div>
        </section>

        {/* SCANNER SECTION */}
        <section
          ref={scannerSection.ref as React.RefObject<HTMLElement>}
          id="scanner"
          className="py-24 bg-white dark:bg-neutral-950 border-b border-slate-200 dark:border-neutral-900 relative transition-colors duration-500"
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_60%,rgba(244,63,94,0.05),transparent_40%)]" />
          <div className="mx-auto max-w-7xl px-6 relative z-10">
            <div
              className={`text-center max-w-3xl mx-auto mb-16 ${scannerSection.inView ? "anim-fade-up" : "opacity-0"}`}
            >
              <span className="text-xs font-bold uppercase tracking-widest text-rose-600 dark:text-rose-500">
                Computer Vision Systems
              </span>
              <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-slate-900 dark:text-white mt-2 mb-4 transition-colors duration-500">
                Local AI Scanner Diagnostics
              </h2>
              <p className="text-lg text-slate-600 dark:text-neutral-400 transition-colors duration-500">
                Complies with strict architectural baselines using an embedded
                ONNX inference engine for device edge computing.
              </p>
            </div>
            <div
              className={`grid grid-cols-1 lg:grid-cols-12 gap-6 ${scannerSection.inView ? "anim-fade-up delay-300" : "opacity-0"}`}
            >
              <div className="lg:col-span-7 flex flex-col gap-6">
                {[0, 1].map((idx) => (
                  <div
                    key={idx}
                    onMouseEnter={() => handleScannerMouseEnter(idx)}
                    onMouseLeave={handleScannerMouseLeave}
                    data-active={activeScannerIndex === idx}
                    className="group relative w-full rounded-[2rem] overflow-hidden cursor-pointer shadow-xl dark:shadow-2xl bg-slate-100 dark:bg-neutral-900 transition-all duration-700 ease-[cubic-bezier(0.25,1,0.5,1)] data-[active=true]:-translate-y-4 data-[active=true]:shadow-[0_20px_50px_rgba(244,63,94,0.25)] min-h-[320px] md:min-h-0 md:aspect-video"
                  >
                    <img
                      src={scanImages[idx].src}
                      alt={scanImages[idx].label}
                      className="absolute inset-0 w-full h-full object-contain transition-transform duration-700 ease-out group-hover:scale-105 group-data-[active=true]:scale-105"
                    />
                    <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-neutral-950/80 to-transparent pointer-events-none" />
                    <div className="absolute top-8 left-0 right-0 flex justify-center pointer-events-none z-10">
                      <h3 className="text-2xl font-black text-white uppercase tracking-wide drop-shadow-lg">
                        {scanImages[idx].label}
                      </h3>
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/90 via-neutral-900/50 to-transparent opacity-0 group-hover:opacity-100 group-data-[active=true]:opacity-100 transition-opacity duration-500" />
                    <div className="absolute inset-0 flex flex-col justify-end p-7 translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 group-data-[active=true]:translate-y-0 group-data-[active=true]:opacity-100 transition-all duration-500 z-20">
                      <h4 className="text-xl font-black text-white uppercase tracking-wide mb-2 drop-shadow-md">
                        {scanImages[idx].title}
                      </h4>
                      <p className="text-sm text-neutral-200 font-medium leading-relaxed drop-shadow-md">
                        {scanImages[idx].desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="lg:col-span-5">
                <div
                  onMouseEnter={() => handleScannerMouseEnter(2)}
                  onMouseLeave={handleScannerMouseLeave}
                  data-active={activeScannerIndex === 2}
                  className="group relative w-full h-full min-h-[520px] rounded-[2rem] overflow-hidden cursor-pointer shadow-xl dark:shadow-2xl bg-slate-100 dark:bg-neutral-900 transition-all duration-700 ease-[cubic-bezier(0.25,1,0.5,1)] data-[active=true]:-translate-y-4 data-[active=true]:shadow-[0_20px_50px_rgba(244,63,94,0.25)]"
                >
                  <img
                    src={scanImages[2].src}
                    alt={scanImages[2].label}
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 group-data-[active=true]:scale-105"
                  />
                  <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-neutral-950/80 to-transparent pointer-events-none" />
                  <div className="absolute top-10 left-0 right-0 flex justify-center pointer-events-none z-10">
                    <h3 className="text-2xl font-black text-white uppercase tracking-wide drop-shadow-lg">
                      {scanImages[2].label}
                    </h3>
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/95 via-neutral-900/60 to-transparent opacity-0 group-hover:opacity-100 group-data-[active=true]:opacity-100 transition-opacity duration-500" />
                  <div className="absolute inset-0 flex flex-col items-start justify-end p-8 translate-y-6 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 group-data-[active=true]:translate-y-0 group-data-[active=true]:opacity-100 transition-all duration-500 z-20">
                    <h4 className="text-2xl font-black text-white uppercase tracking-wide mb-3 drop-shadow-md">
                      {scanImages[2].title}
                    </h4>
                    <p className="text-sm text-neutral-200 font-medium leading-relaxed drop-shadow-md">
                      {scanImages[2].desc}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* TO-GO BAG SECTION */}
        <section
          ref={togobagSection.ref as React.RefObject<HTMLElement>}
          id="togobag"
          className="py-20 bg-slate-50 dark:bg-neutral-900/20 border-b border-slate-200 dark:border-neutral-900 transition-colors duration-500"
        >
          <div className="mx-auto max-w-7xl px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div
              className={`lg:col-span-6 order-2 lg:order-1 flex justify-center ${togobagSection.inView ? "anim-fade-left delay-200" : "opacity-0"}`}
            >
              <img
                src="/togobag.png"
                alt="AnchorAI To-Go Bag"
                className="w-full max-w-xs sm:max-w-sm lg:max-w-md h-auto object-contain rounded-3xl shadow-xl dark:shadow-2xl transition-shadow duration-500"
              />
            </div>
            <div
              className={`lg:col-span-6 order-1 lg:order-2 space-y-6 ${togobagSection.inView ? "anim-fade-right delay-100" : "opacity-0"}`}
            >
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white transition-colors duration-500">
                Personal Supply Audit & Expiry Reminders
              </h2>
              <p className="text-slate-600 dark:text-neutral-400 leading-relaxed transition-colors duration-500">
                Never second-guess your evacuation supply readiness. The
                automated To-Go Bag manager systematically catalogs emergency
                gear, medications, provisions, and legal documents.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
                <div className="p-4 rounded-xl bg-[#DF475A] dark:bg-neutral-900/40 border border-[#DF475A] dark:border-neutral-800 transition-colors duration-500 shadow-sm">
                  <h3 className="font-bold text-white mb-1 text-base">
                    Keep it Organized
                  </h3>
                  <p className="text-xs text-white/90 dark:text-neutral-400">
                    Organize your To-Go-Bag essentials and add up to 500
                    individual items directly inside the app interface tracker
                    catalog.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#DF475A] dark:bg-neutral-900/40 border border-[#DF475A] dark:border-neutral-800 transition-colors duration-500 shadow-sm">
                  <h3 className="font-bold text-white mb-1 text-base">
                    Expiry Notifications
                  </h3>
                  <p className="text-xs text-white/90 dark:text-neutral-400">
                    Pushes passive background indicators and alerts before
                    critical system parameters or medication assets decay.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* MAPS SECTION */}
        <section
          ref={mapsSection.ref as React.RefObject<HTMLElement>}
          id="maps"
          className="py-20 bg-white dark:bg-neutral-950 border-b border-slate-200 dark:border-neutral-900 relative transition-colors duration-500"
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_100%,rgba(244,63,94,0.03),transparent_50%)]" />
          <div className="mx-auto max-w-7xl px-6 relative z-10">
            <div
              className={`max-w-3xl mx-auto text-center mb-12 ${mapsSection.inView ? "anim-fade-up" : "opacity-0"}`}
            >
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white mt-1 transition-colors duration-500">
                San Jose del Monte Evacuation Hubs
              </h2>
              <p className="text-slate-600 dark:text-neutral-400 mt-3 transition-colors duration-500">
                The AnchorAI app includes an integrated evacuation map that
                allows users to identify and navigate to the nearest evacuation
                center in San Jose del Monte (SJDM) using their real-time
                location coordinates.
              </p>
            </div>
            <div
              className={`max-w-5xl mx-auto bg-slate-50 dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-3xl overflow-hidden shadow-xl dark:shadow-2xl relative transition-colors duration-500 ${mapsSection.inView ? "anim-fade-up delay-300" : "opacity-0"}`}
            >
              <div className="map-img-wrap">
                <img
                  src="/maps.png"
                  alt="San Jose del Monte SJDM Evacuation Maps"
                />
              </div>
            </div>
          </div>
        </section>

        {/* FAQS SECTION */}
        <section
          ref={faqSection.ref as React.RefObject<HTMLElement>}
          id="faqs"
          className="py-20 bg-slate-50 dark:bg-neutral-900/20 border-b border-slate-200 dark:border-neutral-900 transition-colors duration-500"
        >
          <div className="mx-auto max-w-4xl px-6">
            <div
              className={`text-center mb-10 ${faqSection.inView ? "anim-fade-up" : "opacity-0"}`}
            >
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
                Frequently asked questions
              </h2>
            </div>
            <div
              className={`space-y-4 ${faqSection.inView ? "anim-fade-up delay-200" : "opacity-0"}`}
            >
              {landingFaqs.length > 0 ? (
                landingFaqs
                  .slice(0, showAllFaqs ? landingFaqs.length : 3)
                  .map((faq, index) => (
                    <div
                      key={faq._id || index}
                      className="border-b border-slate-200 dark:border-neutral-800 pb-4"
                    >
                      <button
                        onClick={() => toggleFaq(index)}
                        className="w-full flex items-center gap-4 text-left py-2 text-lg font-medium text-slate-800 dark:text-neutral-200 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                      >
                        <i
                          className={`fa-solid fa-chevron-down text-sm transition-transform duration-300 ${openFaqIndex === index ? "rotate-180" : ""}`}
                        ></i>
                        <span>{faq.question}</span>
                      </button>
                      <div
                        className={`overflow-hidden transition-all duration-300 ease-in-out ${openFaqIndex === index ? "max-h-[1000px] opacity-100 mt-2" : "max-h-0 opacity-0"}`}
                      >
                        <div
                          className="rendered-rich-text text-slate-600 dark:text-neutral-400 pl-8 leading-relaxed"
                          dangerouslySetInnerHTML={{ __html: faq.answer }}
                        />
                      </div>
                    </div>
                  ))
              ) : (
                <p className="text-center text-slate-500 italic">
                  No FAQs available.
                </p>
              )}
            </div>
            {landingFaqs.length > 3 && !showAllFaqs && (
              <div
                className={`mt-8 text-center ${faqSection.inView ? "anim-fade-up delay-300" : "opacity-0"}`}
              >
                <button
                  onClick={() => setShowAllFaqs(true)}
                  className="inline-flex items-center gap-2 text-slate-600 dark:text-neutral-400 font-medium hover:text-rose-600 transition-colors"
                >
                  Show all {landingFaqs.length} frequently asked questions{" "}
                  <i className="fa-solid fa-chevron-down text-xs"></i>
                </button>
              </div>
            )}
            {showAllFaqs && (
              <div className="mt-8 text-center">
                <button
                  onClick={() => setShowAllFaqs(false)}
                  className="inline-flex items-center gap-2 text-slate-600 dark:text-neutral-400 font-medium hover:text-rose-600 transition-colors"
                >
                  Show fewer frequently asked questions{" "}
                  <i className="fa-solid fa-chevron-up text-xs"></i>
                </button>
              </div>
            )}
          </div>
        </section>

        {/* ABOUT US SECTION */}
        <section
          ref={aboutSection.ref as React.RefObject<HTMLElement>}
          id="about"
          className="py-20 bg-slate-50 dark:bg-neutral-900/20 border-b border-slate-200 dark:border-neutral-900 transition-colors duration-500"
        >
          <div className="mx-auto max-w-7xl px-6">
            <div
              className={`max-w-3xl mx-auto text-center mb-16 ${aboutSection.inView ? "anim-fade-up" : "opacity-0"}`}
            >
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
                Meet the Developers
              </h2>
              <p className="text-slate-600 dark:text-neutral-400 mt-3">
                The dedicated application development engineering team behind
                AnchorAI bringing smart hardware technology features and public
                utility safety systems together.
              </p>
            </div>
            <div
              className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 ${aboutSection.inView ? "anim-fade-up delay-300" : "opacity-0"}`}
            >
              {teamData.map((dev) => (
                <DeveloperCard key={dev.id} dev={dev} />
              ))}
            </div>
          </div>
        </section>

        {/* CONTACT US SECTION */}
        <section
          ref={contactSection.ref as React.RefObject<HTMLElement>}
          id="contact"
          className="py-24 bg-white dark:bg-neutral-950 border-b border-slate-200 dark:border-neutral-900 relative transition-colors duration-500"
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(244,63,94,0.03),transparent_50%)]" />
          <div className="mx-auto max-w-3xl px-6 relative z-10">
            <div
              className={`text-center mb-12 ${contactSection.inView ? "anim-fade-up" : "opacity-0"}`}
            >
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
                Contact Us
              </h2>
              <p className="text-slate-600 dark:text-neutral-400 mt-3">
                Have questions, feedback, or software performance concerns? Send
                us a message and our technical support team will assist you.
              </p>
            </div>

            <div
              className={`bg-slate-50 dark:bg-neutral-900/40 rounded-[2rem] p-8 sm:p-10 border border-slate-200 dark:border-neutral-800 shadow-xl dark:shadow-2xl transition-all duration-500 ${contactSection.inView ? "anim-fade-up delay-300" : "opacity-0"}`}
            >
              <form onSubmit={handleFormSubmit} className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label
                      htmlFor="name"
                      className="block text-sm font-bold text-slate-700 dark:text-neutral-300 mb-2"
                    >
                      Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      id="name"
                      name="name"
                      value={contactForm.name}
                      maxLength={255}
                      onChange={handleFormChange}
                      required
                      className="w-full px-5 py-4 rounded-xl bg-white dark:bg-neutral-950 border border-slate-300 dark:border-neutral-700 focus:ring-2 focus:ring-rose-500 outline-none transition-colors"
                      placeholder="Your Full Name"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="email"
                      className="block text-sm font-bold text-slate-700 dark:text-neutral-300 mb-2"
                    >
                      Email Address <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={contactForm.email}
                      maxLength={255}
                      onChange={handleFormChange}
                      required
                      className="w-full px-5 py-4 rounded-xl bg-white dark:bg-neutral-950 border border-slate-300 dark:border-neutral-700 focus:ring-2 focus:ring-rose-500 outline-none transition-colors"
                      placeholder="you@example.com"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="message"
                    className="block text-sm font-bold text-slate-700 dark:text-neutral-300 mb-2"
                  >
                    Message <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    id="message"
                    name="message"
                    value={contactForm.message}
                    maxLength={2000}
                    onChange={handleFormChange}
                    rows={5}
                    required
                    className="w-full px-5 py-4 rounded-xl bg-white dark:bg-neutral-950 border border-slate-300 dark:border-neutral-700 focus:ring-2 focus:ring-rose-500 outline-none transition-colors resize-none"
                    placeholder="How can we help?"
                  ></textarea>
                  <p className="text-xs text-right mt-1 text-slate-400 dark:text-neutral-500 font-medium">
                    {contactForm.message.length}/2000
                  </p>
                </div>

                {/* --- SINGLE KINETIC CAPTCHA UI --- */}
                <div className="bg-white dark:bg-neutral-950 p-5 rounded-2xl border border-slate-200 dark:border-neutral-800 flex flex-col items-center">
                  <div className="w-full flex items-center justify-between mb-4 px-1">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                      Security Verification
                    </span>
                    <button
                      type="button"
                      onClick={fetchNewCaptcha}
                      disabled={isCaptchaLoading}
                      className="text-xs font-bold text-rose-500 hover:text-rose-600 flex items-center gap-1 transition-colors"
                    >
                      <i
                        className={`fa-solid fa-arrows-rotate ${isCaptchaLoading ? "fa-spin" : ""}`}
                      ></i>{" "}
                      Refresh Puzzle
                    </button>
                  </div>

                  <div className="relative w-[300px] h-[150px] bg-slate-200 dark:bg-neutral-800 rounded-xl overflow-hidden shadow-inner flex items-center justify-center">
                    {captchaData ? (
                      <>
                        <img
                          src={captchaData.bgImage}
                          alt="Puzzle Background"
                          className="w-full h-full object-cover select-none pointer-events-none"
                        />
                        <img
                          src={captchaData.pieceImage}
                          alt="Puzzle Piece"
                          style={{
                            left: `${sliderPosition}px`,
                            top: "55px",
                            transform: `rotate(${currentRotation}deg)`,
                          }}
                          className="absolute w-[40px] h-[40px] select-none pointer-events-none z-10 drop-shadow-[0_4px_8px_rgba(0,0,0,0.6)] rounded-full border border-white/30"
                        />
                      </>
                    ) : (
                      <span className="text-xs text-slate-400 flex items-center gap-2">
                        <i className="fa-solid fa-circle-notch fa-spin"></i>{" "}
                        Loading security puzzle...
                      </span>
                    )}
                  </div>

                  <div className="w-[300px] mt-6">
                    <div className="flex justify-between text-[11px] text-slate-500 mb-2 font-bold uppercase tracking-wider">
                      <span>Drag to align pattern and slot</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="260"
                      value={sliderPosition}
                      onChange={(e) =>
                        setSliderPosition(Number(e.target.value))
                      }
                      className="w-full accent-rose-600 cursor-pointer h-2 bg-slate-200 dark:bg-neutral-800 rounded-lg appearance-none"
                    />
                  </div>
                </div>

                {formStatus.success && (
                  <div className="p-4 rounded-xl bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-600 dark:text-green-400 text-sm font-medium text-center">
                    Message sent successfully! We'll get back to you soon.
                  </div>
                )}
                {formStatus.error && (
                  <div className="p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-sm font-medium text-center">
                    {formStatus.error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={formStatus.loading}
                  className="w-full flex items-center justify-center gap-2 bg-rose-600 disabled:bg-rose-400 hover:bg-rose-500 text-white font-bold text-lg py-4 rounded-xl transition-all duration-300 shadow-lg"
                >
                  {formStatus.loading ? (
                    <>
                      <i className="fa-solid fa-circle-notch fa-spin"></i>
                      Verifying & Sending...
                    </>
                  ) : (
                    "Send Message"
                  )}
                </button>
              </form>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-slate-50 dark:bg-neutral-950 py-12 border-t border-slate-200 dark:border-neutral-900 transition-colors duration-500">
        <div className="mx-auto max-w-7xl px-6 flex flex-col md:flex-row items-center justify-between gap-6 text-sm text-slate-500 dark:text-neutral-500 transition-colors duration-500">
          <div className="flex flex-wrap justify-center sm:justify-start items-center gap-x-4 gap-y-2">
            <span className="font-bold tracking-tight text-slate-600 dark:text-neutral-400 flex items-center">
              AnchorAI{" "}
              {appVersion && (
                <span className="font-normal text-xs ml-1 opacity-70">
                  {appVersion}
                </span>
              )}
            </span>
            <span className="hidden sm:inline">&bull;</span>
            <span>&copy; 2026</span>
            <span className="hidden sm:inline">&bull;</span>
            <a
              href="/terms-of-service"
              className="hover:text-rose-600 transition-colors hover:underline"
            >
              Terms of Service
            </a>
            <span className="hidden sm:inline">&bull;</span>
            <a
              href="/privacy-policy"
              className="hover:text-rose-600 transition-colors hover:underline"
            >
              Privacy Policy
            </a>
            <span className="hidden sm:inline">&bull;</span>
            <a
              href="/faqs"
              className="hover:text-rose-600 transition-colors hover:underline"
            >
              FAQs
            </a>
          </div>
          <div className="text-center md:text-right">
            For any inquiries, feedback, or concerns, please contact us at:{" "}
            <a
              href="mailto:support@anchorai.site"
              className="text-rose-600 dark:text-rose-400 font-medium hover:underline"
            >
              support@anchorai.site
            </a>
          </div>
        </div>
      </footer>

      {isDownloadModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm transition-opacity">
          <div className="bg-white dark:bg-neutral-900 w-full max-w-md rounded-3xl shadow-2xl flex flex-col overflow-hidden anim-fade-up">
            <div className="p-6 border-b border-slate-200 dark:border-neutral-800 flex justify-between items-center bg-rose-50 dark:bg-rose-900/10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-rose-100 flex items-center justify-center text-rose-600">
                  <i className="fa-solid fa-download"></i>
                </div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  Downloading{" "}
                  {appVersion && (
                    <span className="font-normal opacity-90 text-lg ml-1">
                      {appVersion}
                    </span>
                  )}
                  ...
                </h2>
              </div>
              <button
                onClick={() => setIsDownloadModalOpen(false)}
                className="text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors"
              >
                <i className="fa-solid fa-xmark text-xl"></i>
              </button>
            </div>
            <div className="p-6 text-slate-600 dark:text-neutral-400 space-y-4 text-sm sm:text-base leading-relaxed">
              <p>Your download will start automatically in a few seconds.</p>
              <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 p-4 rounded-xl">
                <p className="text-amber-800 dark:text-amber-400 text-sm font-medium">
                  <i className="fa-solid fa-shield-halved mr-2"></i>
                  <strong>Android Security Notice:</strong>
                </p>
                <p className="text-amber-700 dark:text-amber-500 text-xs mt-2 leading-relaxed">
                  Your browser may warn you that this file{" "}
                  <strong>"might be harmful."</strong> This is a standard
                  automated warning for any app downloaded outside the Google
                  Play Store. It is completely safe to click{" "}
                  <strong>Download Anyway</strong>.
                </p>
              </div>
              <p className="text-xs text-center mt-4">
                If the download doesn't start,{" "}
                <a
                  href={apkUrl}
                  download="anchor-ai.apk"
                  className="text-rose-600 dark:text-rose-500 font-bold hover:underline"
                >
                  click here
                </a>
                .
              </p>
            </div>
            <div className="p-4 border-t border-slate-200 dark:border-neutral-800 flex justify-end">
              <button
                onClick={() => setIsDownloadModalOpen(false)}
                className="px-6 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl w-full sm:w-auto shadow-lg"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="fixed bottom-6 right-0 z-50 hidden lg:flex flex-col items-end">
        {isQrMinimized ? (
          <button
            onClick={() => setIsQrMinimized(false)}
            className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 border-r-0 rounded-l-xl shadow-xl py-3 pl-3 pr-2 flex items-center gap-2 hover:bg-slate-50 transition-all text-slate-600 group"
          >
            <i className="fa-solid fa-chevron-left text-[10px] opacity-50 group-hover:opacity-100 transition-opacity"></i>
            <i className="fa-solid fa-qrcode text-lg group-hover:text-rose-600 transition-colors"></i>
          </button>
        ) : (
          <div className="mr-6 flex flex-col items-center gap-3 p-4 bg-white dark:bg-neutral-900 border border-slate-200 rounded-2xl shadow-2xl w-48 relative">
            <button
              onClick={() => setIsQrMinimized(true)}
              className="absolute top-3 right-3 text-[11px] font-bold text-slate-400 hover:text-rose-600 bg-slate-100 px-2 py-1 rounded-md transition-colors"
            >
              Hide
            </button>
            <div className="flex items-center justify-center w-10 h-10 bg-rose-100 rounded-full mt-2">
              <i className="fa-solid fa-mobile-screen-button text-rose-600 text-lg"></i>
            </div>
            <p className="text-center text-xs font-bold text-slate-700 leading-tight">
              Scan here to download in your android phone
            </p>
            <div className="relative bg-white p-2 rounded-xl shadow-sm border border-slate-100">
              <img
                src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=https://app.anchorai.site"
                alt="QR Code"
                className="w-28 h-28 object-contain"
                loading="lazy"
              />
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="bg-white p-1 rounded-md shadow-sm w-8 h-8">
                  <img
                    src="/favicon.ico"
                    alt="AnchorAI Logo"
                    className="w-full h-full object-contain"
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
