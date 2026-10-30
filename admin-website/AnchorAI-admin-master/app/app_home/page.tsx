"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import DeleteAppHomeContent from "../../components/DeleteAppHomeContent";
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

// --- CLOUDINARY OPTIMIZER ---
const optimizeCloudinaryUrl = (
  url: string | null | undefined,
  width: number = 800,
): string | undefined => {
  if (!url) return undefined;
  if (!url.includes("res.cloudinary.com")) return url;
  if (url.includes(`/upload/f_auto,q_auto,w_${width}/`)) return url;
  return url.replace("/upload/", `/upload/f_auto,q_auto,w_${width}/`);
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
  PencilEdit: () => (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
      <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" />
    </svg>
  ),
  HomeOutline: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-12 h-12 text-gray-400"
    >
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
      <polyline points="9 22 9 12 15 12 15 22"></polyline>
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
      className="w-5 h-5 text-gray-600 cursor-pointer"
    >
      <path d="M9 14L4 9l5-5" />
      <path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5v.5" />
    </svg>
  ),
  Trash: () => (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
      <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" />
    </svg>
  ),
  Plus: () => (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
      <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
    </svg>
  ),
  SaveDisk: () => (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
      <path d="M17 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2V7l-4-4zm-5 16c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3zm3-10H5V5h10v4z" />
    </svg>
  ),
  ChevronRight: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-4 h-4 text-gray-400"
    >
      <polyline points="9 18 15 12 9 6"></polyline>
    </svg>
  ),
  Close: () => (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-3 h-3">
      <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
    </svg>
  ),
  Camera: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-6 h-6 text-gray-400 mb-1"
    >
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
      <circle cx="12" cy="13" r="4"></circle>
    </svg>
  ),
  Spinner: () => (
    <svg
      className="animate-spin w-6 h-6 text-[#c83b4c]"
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
  IconMedical: () => (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
      <path d="M19 3H5c-1.1 0-1.99.9-1.99 2L3 19c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-1 11h-4v4h-4v-4H6v-4h4V6h4v4h4v4z" />
    </svg>
  ),
  IconPolice: () => (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
      <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z" />
    </svg>
  ),
  IconFire: () => (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
      <path d="M19.48 13.03A11.77 11.77 0 0 0 12 2a11.75 11.75 0 0 0-7.48 11.03c0 2.92 1.54 5.56 3.93 7.02.66.4 1.46-.08 1.41-.85-.05-.85.34-1.68 1.05-2.2 1.4-1.03 2.1-2.88 1.83-4.63-.09-.59.7-1.02 1.11-.53 1.93 2.34 2.19 5.67.66 8.27-.3.51.13 1.15.7 1.03a8.9 8.9 0 0 0 6.64-6.85 9.05 9.05 0 0 0-2.37-11.26z" />
    </svg>
  ),
  IconAlert: () => (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
      <path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z" />
    </svg>
  ),
  IconHome: () => (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
      <path d="M12 3L2 12h3v8h6v-6h2v6h6v-8h3L12 3z" />
    </svg>
  ),
  IconLightning: () => (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
      <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
    </svg>
  ),
  IconWater: () => (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
      <path d="M12 2.69l5.66 7.07a8 8 0 1 1-11.31 0z" />
    </svg>
  ),
  IconEarthquake: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-6 h-6"
    >
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
    </svg>
  ),
  IconStorm: () => (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
      <path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04A5.994 5.994 0 0 0 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96z" />
    </svg>
  ),
  IconRun: () => (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
      <path d="M13.5 5.5c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zM9.8 8.9L7 23h2.1l1.8-8 2.1 2v6h2v-7.5l-2.1-2 .6-3C14.8 12 16.8 13 19 13v-2c-1.9 0-3.5-1-4.3-2.4l-1-1.6c-.4-.6-1-1-1.7-1-.3 0-.5.1-.8.1L6 8.3V13h2V9.6l1.8-.7" />
    </svg>
  ),
  IconShield: () => (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
      <path d="M12 1L3 5v11.09c0 5.05 3.84 9.82 9 10.91 5.16-1.09 9-5.86 9-10.91V5l-9-4zm0 13l-4-4h2.5v-3h3v3H16l-4 4z" />
    </svg>
  ),
  IconClock: () => (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
      <path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z" />
    </svg>
  ),
  IconFirstAid: () => (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
      <path d="M20 6h-4V4c0-1.1-.9-2-2-2h-4c-1.1 0-2 .9-2 2v2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zM10 4h4v2h-4V4zm6 11h-3v3h-2v-3H8v-2h3v-3h2v3h3v2z" />
    </svg>
  ),
};

type Category = "Hazards" | "Safety Guide" | "Emergency Hotlines";
const CATEGORIES: Category[] = [
  "Emergency Hotlines",
  "Hazards",
  "Safety Guide",
];

interface SectionItem {
  id: string;
  category: Category;
  title: string;
  subtitle: string;
  icon: string;
  description?: string;
  commonTypes?: string[];
  causes?: string[];
  warningSigns?: string[];
  tips?: { title: string; desc: string }[];
  hotline?: string;
  address?: string;
  photo?: string;
  photos?: string[];
  isDefault?: boolean;
}

const EMPTY_FORM: SectionItem = {
  id: "",
  category: "Emergency Hotlines",
  title: "",
  subtitle: "",
  icon: "IconAlert",
  description: "",
  commonTypes: [],
  causes: [],
  warningSigns: [],
  tips: [],
  hotline: "",
  address: "",
  photo: "",
  photos: [],
};

function getIconForCategory(category: string): string {
  const c = (category || "").toLowerCase();
  if (c.includes("police") || c.includes("law")) return "IconPolice";
  if (c.includes("fire")) return "IconFire";
  if (c.includes("medical") || c.includes("health")) return "IconMedical";
  if (c.includes("hazard")) return "IconHome";
  if (c.includes("safety") || c.includes("guide")) return "IconRun";
  return "IconAlert";
}

function mapApiToSection(item: any): SectionItem {
  let parsedPhotos: string[] = [];
  if (item.photo) {
    try {
      const parsed = JSON.parse(item.photo);
      if (Array.isArray(parsed)) parsedPhotos = parsed;
      else if (typeof parsed === "string") parsedPhotos = [parsed];
      else parsedPhotos = [item.photo];
    } catch {
      parsedPhotos = item.photo
        .split(",")
        .map((s: string) => s.trim())
        .filter(Boolean);
    }
  }

  return {
    id: item.id || item._id?.toString() || Math.random().toString(),
    category: (item.category as Category) || "Hazards",
    title: item.tileName || item.title || "Untitled Content",
    subtitle: item.subtitle || item.category || "",
    icon: item.icon || getIconForCategory(item.category || ""),
    description: item.description || "",
    commonTypes: item.commonTypes || [],
    causes: item.causes || [],
    warningSigns: item.warningSigns || [],
    tips: item.tips || [],
    hotline: item.contactNumber || item.hotline || "",
    address: item.address || "",
    photo: item.photo || "",
    photos: parsedPhotos,
    isDefault: item.isDefault || false,
  };
}

function mapSectionToApi(form: SectionItem, adminData: any) {
  return {
    title: form.title,
    tileName: form.title,
    subtitle: form.subtitle,
    icon: form.icon || getIconForCategory(form.category),
    category: form.category,
    hotline: form.hotline || "",
    contactNumber: form.hotline || "",
    address: form.address || "",
    photo:
      form.photos && form.photos.length > 0 ? JSON.stringify(form.photos) : "",
    description: form.description || "",
    commonTypes: form.commonTypes || [],
    causes: form.causes || [],
    warningSigns: form.warningSigns || [],
    tips: form.tips || [],
    adminAccountId: adminData?.accountId,
    adminUserName: adminData?.userName,
    adminPosition: adminData?.position,
  };
}

function ListItem({
  item,
  isSelected,
  onClick,
}: {
  item: SectionItem;
  isSelected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center justify-between w-full p-4 rounded-xl border transition-all ${
        isSelected
          ? "bg-red-50 dark:bg-red-900/20 border-[#c83b4c] dark:border-red-400"
          : "bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 hover:border-[#c83b4c] hover:shadow-sm"
      }`}
    >
      <div className="flex flex-col text-left flex-1 min-w-0 pr-3">
        <span className="text-sm font-bold text-gray-800 dark:text-gray-100 truncate">
          {item.title}
        </span>
        <span className="text-[10px] text-gray-400 font-medium truncate">
          {item.subtitle || item.category}
        </span>
      </div>
      <Icons.ChevronRight />
    </button>
  );
}

export default function AppHomePage() {
  const [sections, setSections] = useState<SectionItem[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<Category | "All">("All");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isAdding, setIsAdding] = useState(false);

  // Loading Actions
  const [isPublishing, setIsPublishing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [formData, setFormData] = useState<SectionItem>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [newCommonType, setNewCommonType] = useState("");
  const [newCause, setNewCause] = useState("");
  const [newWarningSign, setNewWarningSign] = useState("");
  const [newTipTitle, setNewTipTitle] = useState("");
  const [newTipDesc, setNewTipDesc] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isScrolling, setIsScrolling] = useState(true);

  const selectedItem = sections.find((s) => s.id === selectedId) || null;
  const showForm = isEditing || isAdding;
  const showMobileList = !showForm && !selectedItem;

  const fetchSections = useCallback(async () => {
    setIsLoadingData(true);
    try {
      let res = await fetch(`${API_URL}/api/apphome/sections`, {
        headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
      });
      if (!res.ok) {
        res = await fetch(`${API_URL}/api/admin/apphome`, {
          headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
        });
      }
      const data = await res.json();
      const itemsArray = data.data || data.content || [];
      if (Array.isArray(itemsArray) && itemsArray.length > 0) {
        setSections(itemsArray.map(mapApiToSection));
      } else {
        setSections([]);
      }
    } catch (e) {
      console.error("Failed to fetch sections:", e);
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  useEffect(() => {
    fetchSections();
  }, [fetchSections]);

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

  const filtered = sections.filter((s) => {
    const matchTab = activeTab === "All" || s.category === activeTab;
    const matchSearch =
      searchQuery === "" ||
      s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchTab && matchSearch;
  });

  const hazards = filtered.filter((s) => s.category === "Hazards");
  const safetyGuides = filtered.filter((s) => s.category === "Safety Guide");
  const hotlines = filtered.filter((s) => s.category === "Emergency Hotlines");

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (!formData.title.trim()) e.title = "Name / Title is required.";
    if (formData.category === "Emergency Hotlines" && !formData.hotline?.trim())
      e.hotline = "Contact number is required.";
    if (
      (formData.category === "Hazards" ||
        formData.category === "Safety Guide") &&
      !formData.description?.trim()
    )
      e.description = "Description is required.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleEditClick = () => {
    if (!selectedItem) return;
    setFormData({ ...selectedItem });
    setErrors({});
    setNewCommonType("");
    setNewCause("");
    setNewWarningSign("");
    setNewTipTitle("");
    setNewTipDesc("");
    setIsEditing(true);
    setIsAdding(false);
  };

  const handleAddClick = () => {
    setFormData({ ...EMPTY_FORM });
    setErrors({});
    setNewCommonType("");
    setNewCause("");
    setNewWarningSign("");
    setNewTipTitle("");
    setNewTipDesc("");
    setIsAdding(true);
    setIsEditing(false);
    setSelectedId(null);
  };

  const handleBack = () => {
    setIsEditing(false);
    setIsAdding(false);
    setErrors({});
    setSelectedId(null);
  };
  const handleDeleteClick = () => setIsDeleteModalOpen(true);

  const getAdminData = () => {
    const s =
      typeof window !== "undefined"
        ? sessionStorage.getItem("adminData")
        : null;
    return s ? JSON.parse(s) : {};
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10485760) {
      setErrors((prev) => ({ ...prev, photos: "File size exceeds 10MB." }));
      e.target.value = "";
      return;
    }

    setErrors((prev) => {
      const newErr = { ...prev };
      delete newErr.photos;
      return newErr;
    });

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const MAX_WIDTH = 800;
        let width = img.width;
        let height = img.height;
        if (width > MAX_WIDTH) {
          height = Math.round((height * MAX_WIDTH) / width);
          width = MAX_WIDTH;
        }
        canvas.width = width;
        canvas.height = height;
        canvas.getContext("2d")?.drawImage(img, 0, 0, width, height);
        const compressedBase64 = canvas.toDataURL("image/jpeg", 0.6);
        setFormData((prev) => ({
          ...prev,
          photos: [...(prev.photos || []), compressedBase64],
        }));
      };
    };
  };

  const handleRemovePhoto = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      photos: prev.photos?.filter((_, i) => i !== index) || [],
    }));
  };

  const handleSave = async () => {
    if (!validate()) return;
    setIsPublishing(true);
    const payload = mapSectionToApi(formData, getAdminData());
    try {
      const url = isAdding
        ? `${API_URL}/api/apphome/sections`
        : `${API_URL}/api/apphome/sections/${selectedId}`;
      const method = isAdding ? "POST" : "PUT";
      let res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const fallbackUrl = isAdding
          ? `${API_URL}/api/admin/apphome`
          : `${API_URL}/api/admin/apphome/${selectedId}`;
        res = await fetch(fallbackUrl, {
          method,
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${HF_API_TOKEN}`,
          },
          body: JSON.stringify(payload),
        });
      }

      if (res.ok) {
        await fetchSections();
        setIsEditing(false);
        setIsAdding(false);
      }
    } catch (e) {
      console.error("Save failed:", e);
    } finally {
      setIsPublishing(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!selectedId) return;
    setIsDeleteModalOpen(false);
    setIsDeleting(true);
    try {
      const adminData = getAdminData();
      const deletePayload = {
        adminAccountId: adminData.accountId,
        adminUserName: adminData.userName,
        adminPosition: adminData.position,
      };

      let res = await fetch(`${API_URL}/api/apphome/sections/${selectedId}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify(deletePayload),
      });

      if (!res.ok) {
        res = await fetch(`${API_URL}/api/admin/apphome/${selectedId}`, {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${HF_API_TOKEN}`,
          },
          body: JSON.stringify(deletePayload),
        });
      }

      if (res.ok) {
        await fetchSections();
        setSelectedId(null);
      }
    } catch (e) {
      console.error("Delete failed:", e);
    } finally {
      setIsDeleting(false);
    }
  };

  const addToArray = (
    field: keyof SectionItem,
    value: string,
    reset: () => void,
  ) => {
    if (!value.trim()) return;
    setFormData((p) => ({
      ...p,
      [field]: [...((p[field] as string[]) || []), value.trim()],
    }));
    reset();
  };
  const removeFromArray = (field: keyof SectionItem, index: number) =>
    setFormData((p) => ({
      ...p,
      [field]: (p[field] as any[]).filter((_, i) => i !== index),
    }));

  const addTip = () => {
    if (!newTipTitle.trim() || !newTipDesc.trim()) return;
    setFormData((p) => ({
      ...p,
      tips: [
        ...(p.tips || []),
        { title: newTipTitle.trim(), desc: newTipDesc.trim() },
      ],
    }));
    setNewTipTitle("");
    setNewTipDesc("");
  };
  const removeTip = (i: number) =>
    setFormData((p) => ({
      ...p,
      tips: p.tips?.filter((_, j) => j !== i) || [],
    }));

  const inputCls = (field?: string) =>
    `w-full px-4 py-2.5 text-sm rounded-xl border bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-1 transition-all ${field && errors[field] ? "border-red-400 focus:ring-red-400" : "border-gray-200 dark:border-gray-700 focus:border-[#c83b4c] focus:ring-[#c83b4c]"}`;

  const getAvailableIcons = (category: string) => {
    if (category === "Emergency Hotlines") {
      return [
        { id: "IconAlert", label: "Phone", icon: <Icons.IconAlert /> },
        { id: "IconMedical", label: "Hospital", icon: <Icons.IconMedical /> },
        { id: "IconPolice", label: "Police", icon: <Icons.IconPolice /> },
        { id: "IconFire", label: "Fire", icon: <Icons.IconFire /> },
      ];
    }
    if (category === "Hazards") {
      return [
        { id: "IconHome", label: "Structural", icon: <Icons.IconHome /> },
        {
          id: "IconLightning",
          label: "Electrical",
          icon: <Icons.IconLightning />,
        },
        { id: "IconWater", label: "Flood", icon: <Icons.IconWater /> },
        {
          id: "IconEarthquake",
          label: "Earthquake",
          icon: <Icons.IconEarthquake />,
        },
        { id: "IconStorm", label: "Storm", icon: <Icons.IconStorm /> },
      ];
    }
    if (category === "Safety Guide") {
      return [
        { id: "IconRun", label: "Evacuate", icon: <Icons.IconRun /> },
        { id: "IconShield", label: "Protect", icon: <Icons.IconShield /> },
        { id: "IconClock", label: "Timeline", icon: <Icons.IconClock /> },
        {
          id: "IconFirstAid",
          label: "First Aid",
          icon: <Icons.IconFirstAid />,
        },
      ];
    }
    return [];
  };

  return (
    <AdminSessionGuard>
      {/* ── Action Loading ── */}
      <ActionLoading isOpen={isPublishing} message="Publishing Content..." />
      <ActionLoading isOpen={isDeleting} message="Deleting Content..." />

      <DeleteAppHomeContent
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
        sectionTitle={selectedItem?.title}
      />

      <div className="flex flex-col h-full">
        <style
          dangerouslySetInnerHTML={{
            __html: `
          ::-webkit-scrollbar, .custom-scrollbar::-webkit-scrollbar, .table-scrollbar::-webkit-scrollbar { width: 5px; height: 5px; }
          ::-webkit-scrollbar-track, .custom-scrollbar::-webkit-scrollbar-track, .table-scrollbar::-webkit-scrollbar-track { background: transparent; }
          ::-webkit-scrollbar-thumb, .custom-scrollbar::-webkit-scrollbar-thumb, .table-scrollbar::-webkit-scrollbar-thumb {
            background-color: ${isScrolling ? "#d1d5db" : "transparent"}; border-radius: 10px; transition: background-color 0.3s ease;
          }
          .dark ::-webkit-scrollbar-thumb, .dark .custom-scrollbar::-webkit-scrollbar-thumb { background-color: ${isScrolling ? "#4b5563" : "transparent"}; }
          ::-webkit-scrollbar-button, .custom-scrollbar::-webkit-scrollbar-button, .table-scrollbar::-webkit-scrollbar-button { display: none; }
        `,
          }}
        />

        {/* Header */}
        <div className="flex items-center justify-between mb-6 flex-shrink-0">
          <div>
            <h1 className="text-xl font-black text-gray-900 dark:text-white">
              App Home
            </h1>
            <p className="text-xs text-gray-400 mt-0.5">
              Manage content displayed in the mobile app's home tab
            </p>
          </div>
          <button
            onClick={handleAddClick}
            className="flex items-center gap-2 px-4 py-2 bg-[#c83b4c] text-white text-[11px] font-bold rounded-full shadow hover:bg-red-700 transition-colors"
          >
            <Icons.Plus /> Add Content
          </button>
        </div>

        <div className="flex flex-col xl:flex-row items-start gap-4 xl:gap-6 flex-1 min-h-0 w-full max-w-full">
          {/* ── LEFT PANEL ── */}
          <div
            className={`${showMobileList ? "flex" : "hidden xl:flex"} w-full xl:w-[340px] flex-col gap-3 flex-shrink-0 overflow-y-auto pr-1 max-w-full`}
          >
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
                <Icons.Search />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search App Home Content..."
                className="w-full pl-9 pr-4 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:border-[#c83b4c] bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-100"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(["All", ...CATEGORIES] as (Category | "All")[]).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-3 py-1.5 rounded-full text-[10px] font-bold border transition-colors ${activeTab === tab ? "bg-[#c83b4c] text-white border-[#c83b4c]" : "bg-white dark:bg-gray-900 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:border-[#c83b4c]"}`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-3 flex-shrink-0">
              <p className="text-[11px] font-black text-gray-700 dark:text-gray-200">
                Home Tab Editor
              </p>
              <p className="text-[10px] text-gray-400">Manage app content</p>
            </div>

            {isLoadingData ? (
              <div className="flex flex-col gap-5 pb-4 custom-scrollbar">
                <div className="flex flex-col gap-2">
                  <div className="h-3 w-24 bg-gray-200 dark:bg-gray-800 rounded-md ml-1 mb-1 animate-pulse"></div>
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between w-full p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 animate-pulse"
                    >
                      <div className="flex flex-col gap-2 w-3/4">
                        <div className="h-4 w-3/4 bg-gray-200 dark:bg-gray-800 rounded-md"></div>
                        <div className="h-3 w-1/2 bg-gray-200 dark:bg-gray-800 rounded-md"></div>
                      </div>
                      <div className="h-4 w-4 bg-gray-200 dark:bg-gray-800 rounded-md"></div>
                    </div>
                  ))}
                </div>
              </div>
            ) : filtered.length === 0 ? (
              <p className="text-center text-sm text-gray-400 font-medium py-8">
                No results found.
              </p>
            ) : (
              <div className="flex flex-col gap-5 pb-4 max-h-[500px] xl:max-h-none overflow-y-auto xl:overflow-visible custom-scrollbar">
                {hazards.length > 0 && (
                  <div className="flex flex-col gap-2">
                    <span className="text-[10px] font-bold text-gray-400 tracking-wider uppercase ml-1">
                      Hazards
                    </span>
                    <div className="flex flex-col gap-2">
                      {hazards.map((item) => (
                        <ListItem
                          key={item.id}
                          item={item}
                          isSelected={selectedId === item.id && !isAdding}
                          onClick={() => {
                            setSelectedId(item.id);
                            setIsEditing(false);
                            setIsAdding(false);
                          }}
                        />
                      ))}
                    </div>
                  </div>
                )}
                {safetyGuides.length > 0 && (
                  <div className="flex flex-col gap-2">
                    <span className="text-[10px] font-bold text-gray-400 tracking-wider uppercase ml-1">
                      Safety Guide
                    </span>
                    <div className="flex flex-col gap-2">
                      {safetyGuides.map((item) => (
                        <ListItem
                          key={item.id}
                          item={item}
                          isSelected={selectedId === item.id && !isAdding}
                          onClick={() => {
                            setSelectedId(item.id);
                            setIsEditing(false);
                            setIsAdding(false);
                          }}
                        />
                      ))}
                    </div>
                  </div>
                )}
                {hotlines.length > 0 && (
                  <div className="flex flex-col gap-2">
                    <span className="text-[10px] font-bold text-gray-400 tracking-wider uppercase ml-1">
                      Emergency Hotlines
                    </span>
                    <div className="flex flex-col gap-2">
                      {hotlines.map((item) => (
                        <ListItem
                          key={item.id}
                          item={item}
                          isSelected={selectedId === item.id && !isAdding}
                          onClick={() => {
                            setSelectedId(item.id);
                            setIsEditing(false);
                            setIsAdding(false);
                          }}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ── RIGHT PANEL ── */}
          <div
            className={`${!showMobileList ? "flex" : "hidden xl:flex"} flex-1 w-full max-w-full flex-col overflow-y-auto`}
          >
            {/* ── ADD / EDIT FORM ── */}
            {showForm && (
              <div className="flex flex-col gap-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className="flex items-center justify-between px-1">
                  <button
                    onClick={handleBack}
                    className="xl:hidden flex items-center gap-1 text-gray-600 dark:text-gray-300 text-sm font-medium"
                  >
                    <Icons.ReturnCurve /> Back
                  </button>
                  <button
                    onClick={handleSave}
                    className="flex items-center gap-2 px-5 py-2 bg-[#c83b4c] text-white text-[11px] font-bold rounded-full shadow hover:bg-red-700 transition-colors"
                  >
                    <Icons.SaveDisk /> {isAdding ? "Publish" : "Save Changes"}
                  </button>
                </div>

                <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm p-6 flex flex-col gap-5">
                  <h2 className="text-base font-black text-gray-800 dark:text-white">
                    {isAdding
                      ? "Add New Content"
                      : `Edit — ${formData.category}`}
                  </h2>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-gray-600 dark:text-gray-400">
                      Category <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={formData.category}
                      disabled={isEditing}
                      onChange={(e) => {
                        const newCat = e.target.value as Category;
                        const defaultIcon =
                          newCat === "Hazards"
                            ? "IconHome"
                            : newCat === "Safety Guide"
                              ? "IconRun"
                              : "IconAlert";
                        setFormData({
                          ...EMPTY_FORM,
                          category: newCat,
                          icon: defaultIcon,
                        });
                      }}
                      className={`${inputCls()} ${isEditing ? "opacity-60 cursor-not-allowed" : ""}`}
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    {isEditing && (
                      <p className="text-[10px] text-gray-400">
                        Category cannot be changed while editing.
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-gray-600 dark:text-gray-400">
                      {formData.category === "Emergency Hotlines"
                        ? "Station / Agency Name"
                        : "Title"}{" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.title}
                      onChange={(e) =>
                        setFormData((p) => ({ ...p, title: e.target.value }))
                      }
                      placeholder={
                        formData.category === "Emergency Hotlines"
                          ? "e.g. SJDM Police Station"
                          : formData.category === "Hazards"
                            ? "e.g. Earthquake"
                            : "e.g. Earthquake Preparedness"
                      }
                      className={inputCls("title")}
                    />
                    {errors.title && (
                      <p className="text-[10px] text-red-500">{errors.title}</p>
                    )}
                  </div>

                  <div className="flex flex-col gap-1.5 mt-2 mb-2">
                    <label className="text-xs font-bold text-gray-600 dark:text-gray-400">
                      Select Icon <span className="text-red-500">*</span>
                    </label>
                    <div className="flex gap-3 mt-1 flex-wrap">
                      {getAvailableIcons(formData.category).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setFormData({ ...formData, icon: opt.id })
                          }
                          className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-2 transition-all min-w-[70px] flex-1 ${formData.icon === opt.id ? "border-[#c83b4c] bg-red-50 dark:bg-red-900/20 text-[#c83b4c] dark:text-red-400" : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-400 hover:border-red-300"}`}
                        >
                          {opt.icon}{" "}
                          <span className="text-[10px] font-bold text-center whitespace-nowrap">
                            {opt.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 📷 CLOUDINARY PHOTO UPLOADER */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-gray-600 dark:text-gray-400">
                      Photos{" "}
                      <span className="text-[10px] text-gray-400 font-normal">
                        (Auto-Uploads to Cloudinary)
                      </span>
                    </label>
                    {formData.photos && formData.photos.length > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-2">
                        {formData.photos.map((p, i) => (
                          <div
                            key={i}
                            className="relative group rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 h-28 bg-gray-50 dark:bg-gray-800"
                          >
                            <img
                              src={optimizeCloudinaryUrl(p, 400)}
                              alt={`Uploaded photo ${i + 1}`}
                              className="w-full h-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => handleRemovePhoto(i)}
                              className="absolute top-2 right-2 bg-red-600 hover:bg-red-700 text-white p-1.5 rounded-full shadow-md transition-colors flex items-center justify-center"
                              title="Delete Photo"
                            >
                              <Icons.Close />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    <div
                      className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl h-28 flex flex-col items-center justify-center bg-gray-50 dark:bg-black/20 hover:bg-gray-100 dark:hover:bg-black/40 transition-colors cursor-pointer shrink-0"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Icons.Camera />
                      <span className="text-xs text-gray-500 dark:text-gray-400 font-medium mt-1">
                        Click to select image file
                      </span>
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      ref={fileInputRef}
                      onChange={handlePhotoUpload}
                    />
                    {errors.photos && (
                      <p className="text-[10px] text-red-500">
                        {errors.photos}
                      </p>
                    )}
                  </div>

                  {formData.category === "Emergency Hotlines" && (
                    <>
                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-bold text-gray-600 dark:text-gray-400">
                          Contact Number <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={formData.hotline || ""}
                          onChange={(e) =>
                            setFormData((p) => ({
                              ...p,
                              hotline: e.target.value,
                            }))
                          }
                          placeholder="e.g. 09164320401 or 911"
                          className={inputCls("hotline")}
                        />
                        {errors.hotline && (
                          <p className="text-[10px] text-red-500">
                            {errors.hotline}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-bold text-gray-600 dark:text-gray-400">
                          Address / Coverage
                        </label>
                        <input
                          type="text"
                          value={formData.address || ""}
                          onChange={(e) =>
                            setFormData((p) => ({
                              ...p,
                              address: e.target.value,
                            }))
                          }
                          placeholder="e.g. Brgy. Muzon, SJDM, Bulacan"
                          className={inputCls()}
                        />
                      </div>
                    </>
                  )}

                  {(formData.category === "Hazards" ||
                    formData.category === "Safety Guide") && (
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-gray-600 dark:text-gray-400">
                        Description <span className="text-red-500">*</span>
                      </label>
                      <textarea
                        value={formData.description || ""}
                        onChange={(e) =>
                          setFormData((p) => ({
                            ...p,
                            description: e.target.value,
                          }))
                        }
                        rows={3}
                        placeholder="Write a brief description..."
                        className={`${inputCls("description")} resize-none`}
                      />
                      {errors.description && (
                        <p className="text-[10px] text-red-500">
                          {errors.description}
                        </p>
                      )}
                    </div>
                  )}

                  {formData.category === "Hazards" && (
                    <>
                      {["commonTypes", "causes", "warningSigns"].map(
                        (field) => {
                          const labels = {
                            commonTypes: "Common Types",
                            causes: "Common Causes",
                            warningSigns: "Warning Signs",
                          };
                          const states = {
                            commonTypes: newCommonType,
                            causes: newCause,
                            warningSigns: newWarningSign,
                          };
                          const setters = {
                            commonTypes: setNewCommonType,
                            causes: setNewCause,
                            warningSigns: setNewWarningSign,
                          };
                          const arr =
                            (formData[
                              field as keyof SectionItem
                            ] as string[]) || [];
                          return (
                            <div key={field} className="flex flex-col gap-1.5">
                              <label className="text-xs font-bold text-gray-600 dark:text-gray-400">
                                {labels[field as keyof typeof labels]}
                              </label>
                              <div className="flex flex-col gap-1.5 min-h-[20px]">
                                {arr.map((item, i) => (
                                  <div
                                    key={i}
                                    className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 px-3 py-2 rounded-lg"
                                  >
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#c83b4c] flex-shrink-0" />{" "}
                                    <span className="flex-1">{item}</span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        removeFromArray(
                                          field as keyof SectionItem,
                                          i,
                                        )
                                      }
                                      className="text-gray-400 hover:text-red-500 flex-shrink-0"
                                    >
                                      <Icons.Close />
                                    </button>
                                  </div>
                                ))}
                              </div>
                              <div className="flex gap-2">
                                <input
                                  type="text"
                                  value={states[field as keyof typeof states]}
                                  onChange={(e) =>
                                    setters[field as keyof typeof setters](
                                      e.target.value,
                                    )
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault();
                                      addToArray(
                                        field as keyof SectionItem,
                                        states[field as keyof typeof states],
                                        () =>
                                          setters[
                                            field as keyof typeof setters
                                          ](""),
                                      );
                                    }
                                  }}
                                  placeholder="Type and press Enter or Add"
                                  className={`${inputCls()} flex-1`}
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    addToArray(
                                      field as keyof SectionItem,
                                      states[field as keyof typeof states],
                                      () =>
                                        setters[field as keyof typeof setters](
                                          "",
                                        ),
                                    )
                                  }
                                  className="px-4 py-2 bg-[#c83b4c] text-white text-[11px] font-bold rounded-xl hover:bg-red-700"
                                >
                                  Add
                                </button>
                              </div>
                            </div>
                          );
                        },
                      )}
                    </>
                  )}

                  {formData.category === "Safety Guide" && (
                    <div className="flex flex-col gap-2">
                      <label className="text-xs font-bold text-gray-600 dark:text-gray-400">
                        Tips / Guides
                      </label>
                      <div className="flex flex-col gap-2">
                        {(formData.tips || []).map((tip, i) => (
                          <div
                            key={i}
                            className="flex items-start gap-3 bg-gray-50 dark:bg-gray-800 p-3 rounded-xl border border-gray-200 dark:border-gray-700"
                          >
                            <div className="flex-1">
                              <p className="text-xs font-bold text-gray-800 dark:text-gray-100">
                                {tip.title}
                              </p>
                              <p className="text-[10px] text-gray-500 mt-0.5 leading-relaxed">
                                {tip.desc}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeTip(i)}
                              className="text-gray-400 hover:text-red-500 mt-0.5 flex-shrink-0"
                            >
                              <Icons.Close />
                            </button>
                          </div>
                        ))}
                      </div>
                      <div className="flex flex-col gap-2 border border-dashed border-gray-300 dark:border-gray-600 p-3 rounded-xl mt-1">
                        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wide">
                          New Tip
                        </p>
                        <input
                          type="text"
                          value={newTipTitle}
                          onChange={(e) => setNewTipTitle(e.target.value)}
                          placeholder="Tip title"
                          className={inputCls()}
                        />
                        <textarea
                          value={newTipDesc}
                          onChange={(e) => setNewTipDesc(e.target.value)}
                          placeholder="Tip description"
                          rows={2}
                          className={`${inputCls()} resize-none`}
                        />
                        <button
                          type="button"
                          onClick={addTip}
                          className="w-full py-2 bg-[#c83b4c] text-white text-[11px] font-bold rounded-xl hover:bg-red-700 transition-colors"
                        >
                          + Add Tip
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {!showForm && selectedItem && (
              <div className="flex flex-col animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className="flex items-center justify-between mb-3 px-1">
                  <button
                    onClick={handleBack}
                    className="xl:hidden flex items-center gap-1 text-gray-600 dark:text-gray-300 text-sm font-medium"
                  >
                    <Icons.ReturnCurve /> Back
                  </button>
                  <div className="flex gap-2 ml-auto">
                    {!selectedItem.isDefault && (
                      <button
                        onClick={handleDeleteClick}
                        className="flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 bg-white dark:bg-gray-800 text-red-500 border border-red-200 dark:border-red-900/50 text-[10px] sm:text-[11px] font-bold rounded-full shadow-sm hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
                      >
                        <Icons.Trash /> Delete
                      </button>
                    )}
                    <button
                      onClick={handleEditClick}
                      className="flex items-center gap-1.5 px-4 sm:px-5 py-1.5 sm:py-2 bg-[#c83b4c] text-white text-[11px] font-bold rounded-full shadow-sm hover:bg-red-700 transition-colors"
                    >
                      <Icons.PencilEdit /> Edit
                    </button>
                  </div>
                </div>

                <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm flex flex-col p-6 gap-6">
                  <div className="bg-[#c83b4c] dark:bg-red-950/80 px-6 py-5 rounded-xl shadow-sm text-white text-2xl font-bold flex flex-col gap-1 relative overflow-hidden">
                    {selectedItem.photos && selectedItem.photos.length > 0 && (
                      <div className="absolute inset-0 opacity-20 pointer-events-none">
                        <img
                          src={optimizeCloudinaryUrl(
                            selectedItem.photos[0],
                            800,
                          )}
                          alt="bg"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <span className="relative z-10">{selectedItem.title}</span>
                    <span className="text-xs text-red-100 font-medium relative z-10">
                      {selectedItem.category}
                    </span>
                  </div>

                  {selectedItem.photos && selectedItem.photos.length > 0 && (
                    <div className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
                      <div className="bg-[#c83b4c]/90 dark:bg-red-900/50 px-4 py-2 text-white text-sm font-bold">
                        Photos ({selectedItem.photos.length})
                      </div>
                      <div className="p-4 grid grid-cols-2 sm:grid-cols-3 gap-3 bg-white dark:bg-gray-900">
                        {selectedItem.photos.map((url, i) => (
                          <img
                            key={i}
                            src={optimizeCloudinaryUrl(url, 400)}
                            alt={`photo-${i}`}
                            className="w-full h-24 object-cover rounded-lg border border-gray-200 dark:border-gray-700"
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {(selectedItem.category === "Hazards" ||
                    selectedItem.category === "Safety Guide") &&
                    selectedItem.description && (
                      <div className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
                        <div className="bg-[#c83b4c]/90 dark:bg-red-900/50 px-4 py-2 text-white text-sm font-bold">
                          Description
                        </div>
                        <div className="p-4 text-sm text-gray-700 dark:text-gray-300 leading-relaxed bg-white dark:bg-gray-900">
                          {selectedItem.description}
                        </div>
                      </div>
                    )}

                  {selectedItem.category === "Hazards" && (
                    <>
                      {["commonTypes", "causes", "warningSigns"].map(
                        (field) => {
                          const labels = {
                            commonTypes: "Common Types",
                            causes: "Common Causes",
                            warningSigns: "Warning Signs",
                          };
                          const arr =
                            (selectedItem[
                              field as keyof SectionItem
                            ] as string[]) || [];
                          if (arr.length === 0) return null;
                          return (
                            <div
                              key={field}
                              className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden"
                            >
                              <div className="bg-[#c83b4c]/90 dark:bg-red-900/50 px-4 py-2 text-white text-sm font-bold">
                                {labels[field as keyof typeof labels]}
                              </div>
                              <div className="p-4 flex flex-col gap-2 text-sm text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-900">
                                {arr.map((item, i) => (
                                  <div
                                    key={i}
                                    className="flex items-center gap-3"
                                  >
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#c83b4c] flex-shrink-0" />
                                    {item}
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        },
                      )}
                    </>
                  )}

                  {selectedItem.category === "Safety Guide" &&
                    selectedItem.tips &&
                    selectedItem.tips.length > 0 && (
                      <div className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
                        <div className="bg-[#c83b4c]/90 dark:bg-red-900/50 px-4 py-2 text-white text-sm font-bold">
                          Tips / Guides
                        </div>
                        <div className="p-4 flex flex-col gap-5 text-sm text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-900">
                          {selectedItem.tips.map((tip, i) => (
                            <div key={i} className="flex items-start gap-3">
                              <span className="w-2 h-2 rounded-full bg-[#c83b4c] mt-1.5 flex-shrink-0" />
                              <p>
                                <span className="font-bold block mb-0.5 text-gray-900 dark:text-gray-100">
                                  {tip.title}
                                </span>
                                <br />
                                {tip.desc}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                  {selectedItem.category === "Emergency Hotlines" && (
                    <div className="flex flex-col gap-4">
                      <div className="border border-[#c83b4c] dark:border-red-900/50 rounded-xl overflow-hidden">
                        <div className="bg-[#c83b4c] dark:bg-red-950/80 px-4 py-2 text-white text-sm font-bold">
                          Hotline
                        </div>
                        <div className="p-6 text-2xl font-black text-center tracking-widest text-[#c83b4c] dark:text-red-400 bg-white dark:bg-gray-900">
                          {selectedItem.hotline}
                        </div>
                      </div>
                      {selectedItem.address && (
                        <div className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
                          <div className="bg-[#c83b4c]/90 dark:bg-red-900/50 px-4 py-2 text-white text-sm font-bold">
                            Location / Coverage
                          </div>
                          <div className="p-4 text-sm font-bold text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-900">
                            {selectedItem.address}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {!showForm && !selectedItem && (
              <div className="flex flex-col items-center justify-center h-full gap-3 text-center">
                <Icons.HomeOutline />
                <p className="text-sm font-bold text-gray-400">
                  Select a section to view or edit its content.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminSessionGuard>
  );
}
