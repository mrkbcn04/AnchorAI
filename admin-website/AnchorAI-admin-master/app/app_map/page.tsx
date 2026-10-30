"use client";

import React, { useState, useRef, useEffect } from "react";
import "leaflet/dist/leaflet.css";

// ── IMPORT YOUR CUSTOM ASSETS HERE ──
import redCrossMarker from "@/assets/red-cross-marker.png";
import redCrossMarkerSelected from "@/assets/red-cross-marker-selected.png";
import customMarker from "@/assets/custom-marker.png";

import DeleteMapWarning from "../../components/DeleteMapWarning";
import AdminSessionGuard from "@/components/AdminSessionGuard";

const API_URL =
  "https://mrkbcn04-anchorai-backend.hf.space/api/evacuation-centers";
const HF_TOKEN = "Bearer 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";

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

const getAdminDetails = () => {
  if (typeof window === "undefined") return {};
  try {
    const keys = ["admin", "adminData", "adminUser", "user"];
    for (const key of keys) {
      const stored = sessionStorage.getItem(key) || localStorage.getItem(key);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && (parsed.accountId || parsed.userName)) {
          return {
            adminAccountId: parsed.accountId,
            adminUserName: parsed.userName || parsed.username,
            adminPosition: parsed.position || parsed.role || "ADMIN",
          };
        }
      }
    }
  } catch (e) {}
  return {};
};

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
  Sort: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-5 h-5"
    >
      <path d="M3 6h18"></path>
      <path d="M7 12h10"></path>
      <path d="M10 18h4"></path>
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
  Map: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-6 h-6"
    >
      <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"></polygon>
      <line x1="9" y1="3" x2="9" y2="21"></line>
      <line x1="15" y1="3" x2="15" y2="21"></line>
    </svg>
  ),
  Edit: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-4 h-4"
    >
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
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
  Archive: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-4 h-4"
    >
      <polyline points="21 8 21 21 3 21 3 8"></polyline>
      <rect x="1" y="3" width="22" height="5"></rect>
      <line x1="10" y1="12" x2="14" y2="12"></line>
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
      className="w-6 h-6 text-gray-400 mb-2"
    >
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
      <circle cx="12" cy="13" r="4"></circle>
    </svg>
  ),
  ArrowLeft: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-5 h-5"
    >
      <polyline points="15 18 9 12 15 6"></polyline>
    </svg>
  ),
};

const ModalFieldGroup = ({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) => (
  <div className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden mb-5 shadow-sm bg-white dark:bg-gray-800 shrink-0">
    <div className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-2 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider flex items-center gap-2 shrink-0">
      {title}
      {hint && (
        <span className="text-gray-400 dark:text-gray-500 text-[10px] font-normal italic normal-case">
          {hint}
        </span>
      )}
    </div>
    <div className="p-4 flex flex-col gap-3 shrink-0">{children}</div>
  </div>
);

export default function AppMapPage() {
  const [centers, setCenters] = useState<any[]>([]);
  const filters = [
    "All",
    "Barangay Hall",
    "Basketball Court",
    "Daycare",
    "School",
    "Other",
    "Archived",
  ];

  const [activeFilter, setActiveFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editCenterData, setEditCenterData] = useState<any>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [isAdding, setIsAdding] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // --- MAP ACTIVATION STATE ---
  const [isMapActivated, setIsMapActivated] = useState(false);

  // --- ARCHIVE FILTER STATE ---
  const [isViewingArchived, setIsViewingArchived] = useState(false);
  const isViewingArchivedRef = useRef(isViewingArchived);

  // --- CONFIRM COORDS STATE ---
  const [pendingCoords, setPendingCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [isConfirmCoordsModalOpen, setIsConfirmCoordsModalOpen] =
    useState(false);

  const [archiveCenterId, setArchiveCenterId] = useState<string | null>(null);
  const [isArchiveModalOpen, setIsArchiveModalOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [isPhotoRemoved, setIsPhotoRemoved] = useState(false);

  const [pinnedCoords, setPinnedCoords] = useState<{
    lat: string;
    lng: string;
  } | null>(null);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);

  // Ref needed so the Leaflet click handler always reads the latest editCenterData
  const editCenterDataRef = useRef<any>(null);

  useEffect(() => {
    editCenterDataRef.current = editCenterData;
  }, [editCenterData]);

  // Update viewing state based on filter selection and close expanded panels
  useEffect(() => {
    const wantsArchived = activeFilter === "Archived";
    if (wantsArchived !== isViewingArchived) {
      setIsViewingArchived(wantsArchived);
    }
    isViewingArchivedRef.current = wantsArchived;
    setExpandedId(null);
  }, [activeFilter, isViewingArchived]);

  useEffect(() => {
    if (typeof window === "undefined" || !mapContainerRef.current) return;
    const L = require("leaflet");

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current).setView(
        [14.815, 121.0453],
        13,
      );
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
      }).addTo(map);

      map.on("click", (e: any) => {
        // Prevent interactions on the map when viewing archived data
        if (isViewingArchivedRef.current) return;

        if (editCenterDataRef.current) {
          // Open confirmation modal instead of updating instantly
          setPendingCoords({ lat: e.latlng.lat, lng: e.latlng.lng });
          setIsConfirmCoordsModalOpen(true);
        } else {
          setPinnedCoords({
            lat: e.latlng.lat.toString(),
            lng: e.latlng.lng.toString(),
          });
          setIsAddModalOpen(true);
          setIsMapActivated(true);
        }
      });
      mapInstanceRef.current = map;
    }
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [isMapActivated]);

  useEffect(() => {
    if (!mapInstanceRef.current || typeof window === "undefined") return;
    const L = require("leaflet");

    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = [];

    centers.forEach((center) => {
      const centerId = center.id || center._id;
      const isBeingEdited =
        editCenterData &&
        (editCenterData.id || editCenterData._id) === centerId;

      // Swap to the draft coordinates if this center is currently being edited
      const centerLat = isBeingEdited
        ? Number(editCenterData.latitude || editCenterData.lat)
        : Number(center.latitude || center.lat);
      const centerLng = isBeingEdited
        ? Number(editCenterData.longitude || editCenterData.long)
        : Number(center.longitude || center.long);

      if (!centerLat || !centerLng || isNaN(centerLat) || isNaN(centerLng))
        return;

      const isSelected = expandedId === centerId || isBeingEdited;
      const iconUrl = isSelected
        ? redCrossMarkerSelected.src
        : redCrossMarker.src;

      const customIcon = L.icon({
        iconUrl: iconUrl,
        iconSize: [40, 40],
        iconAnchor: [20, 40],
        popupAnchor: [0, -40],
      });

      const marker = L.marker([centerLat, centerLng], {
        icon: customIcon,
      }).addTo(mapInstanceRef.current);

      marker.on("click", () => {
        setExpandedId(centerId);
      });

      markersRef.current.push(marker);
    });

    if (isAddModalOpen && pinnedCoords) {
      const pinLat = Number(pinnedCoords.lat);
      const pinLng = Number(pinnedCoords.lng);
      if (pinLat && pinLng && !isNaN(pinLat) && !isNaN(pinLng)) {
        const pinIcon = L.icon({
          iconUrl: customMarker.src,
          iconSize: [40, 40],
          iconAnchor: [20, 40],
        });
        const marker = L.marker([pinLat, pinLng], { icon: pinIcon }).addTo(
          mapInstanceRef.current,
        );
        markersRef.current.push(marker);
      }
    }
  }, [
    centers,
    expandedId,
    pinnedCoords,
    isAddModalOpen,
    editCenterData,
    isMapActivated,
  ]);

  useEffect(() => {
    fetchCenters();
  }, [isViewingArchived]);

  const fetchCenters = async () => {
    setIsLoading(true);
    try {
      const endpoint = isViewingArchived ? `${API_URL}/archived` : API_URL;
      const res = await fetch(`${endpoint}?t=${new Date().getTime()}`, {
        method: "GET",
        headers: { Authorization: HF_TOKEN },
        cache: "no-store",
      });
      const data = await res.json();
      setCenters(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10485760) {
      setErrors((prev) => ({
        ...prev,
        photo: "File is too large even for compression (Max 10MB).",
      }));
      setPhotoPreview(null);
      e.target.value = "";
      return;
    }

    setIsPhotoRemoved(false);
    setErrors((prev) => {
      const newErr = { ...prev };
      delete newErr.photo;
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
        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0, width, height);

        const compressedBase64 = canvas.toDataURL("image/jpeg", 0.6);
        setPhotoPreview(compressedBase64);
      };
    };
  };

  const handleRemovePhoto = () => {
    setPhotoPreview(null);
    setIsPhotoRemoved(true);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const resetPanels = () => {
    setIsAddModalOpen(false);
    setEditCenterData(null);
    setErrors({});
    setPhotoPreview(null);
    setIsPhotoRemoved(false);
    setPinnedCoords(null);
    setIsConfirmCoordsModalOpen(false);
    setPendingCoords(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const validateForm = (formData: FormData) => {
    const newErrors: Record<string, string> = {};
    if (!formData.get("latitude")) newErrors.latitude = "Required.";
    if (!formData.get("longitude")) newErrors.longitude = "Required.";
    if (!formData.get("name")) newErrors.name = "Required.";
    if (!formData.get("address")) newErrors.address = "Required.";
    if (!formData.get("type")) newErrors.type = "Required.";
    if (!formData.get("fullAddress")) newErrors.fullAddress = "Required.";
    return newErrors;
  };

  const handleAddSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newErrors = validateForm(formData);
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsAddModalOpen(false);
    setIsAdding(true);
    const adminDetails = getAdminDetails();

    const newCenter = {
      name: formData.get("name"),
      address: formData.get("address"),
      fullAddress: formData.get("fullAddress"),
      type: formData.get("type"),
      latitude: Number(formData.get("latitude")),
      longitude: Number(formData.get("longitude")),
      walkingTime: Number(formData.get("walkingTime")),
      drivingTime: Number(formData.get("drivingTime")),
      municipality: formData.get("municipality") || "San Jose del Monte City",
      image: isPhotoRemoved ? null : photoPreview,
      addedBy: adminDetails.adminAccountId || "Admin",
      ...adminDetails,
    };

    const tempId = `temp-${Date.now()}`;
    const optimisticCenter = { ...newCenter, id: tempId };
    setCenters((prev) => [optimisticCenter, ...prev]);

    try {
      await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: HF_TOKEN,
        },
        body: JSON.stringify(newCenter),
      });
      fetchCenters();
    } catch (err) {
      console.error(err);
      fetchCenters();
    } finally {
      setIsAdding(false);
      resetPanels();
    }
  };

  const handleEditSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newErrors = validateForm(formData);
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsSaving(true);
    const adminDetails = getAdminDetails();
    const targetId = editCenterData.id || editCenterData._id;

    const finalImage = isPhotoRemoved
      ? null
      : photoPreview || editCenterData.image || null;

    const updatedCenter = {
      name: formData.get("name"),
      address: formData.get("address"),
      fullAddress: formData.get("fullAddress"),
      type: formData.get("type"),
      latitude: Number(formData.get("latitude")),
      longitude: Number(formData.get("longitude")),
      walkingTime: Number(formData.get("walkingTime")),
      drivingTime: Number(formData.get("drivingTime")),
      municipality: formData.get("municipality") || "San Jose del Monte City",
      image: finalImage,
      ...adminDetails,
    };

    const optimisticCenters = centers.map((c) =>
      (c.id || c._id) === targetId ? { ...c, ...updatedCenter } : c,
    );
    setCenters(optimisticCenters);

    try {
      await fetch(`${API_URL}/${targetId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: HF_TOKEN,
        },
        body: JSON.stringify(updatedCenter),
      });
      fetchCenters();
    } catch (err) {
      console.error(err);
    } finally {
      setEditCenterData(null);
      setIsSaving(false);
      resetPanels();
    }
  };

  const confirmArchive = async () => {
    setIsArchiveModalOpen(false);
    setIsArchiving(true);
    const adminDetails = getAdminDetails();
    try {
      await fetch(`${API_URL}/${archiveCenterId}`, {
        method: "DELETE", // Our backend maps DELETE to soft delete/archive now
        headers: {
          Authorization: HF_TOKEN,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(adminDetails),
      });
      fetchCenters();
      setExpandedId(null);
    } catch (err) {
      console.error(err);
    } finally {
      setIsArchiving(false);
      setArchiveCenterId(null);
    }
  };

  const openEditPanel = (center: any) => {
    setEditCenterData(center);
    setIsAddModalOpen(false);
    setPhotoPreview(null);
    setIsPhotoRemoved(false);
    setErrors({});
    setIsMapActivated(true);
  };

  const filteredAndSortedCenters = centers
    .filter((center) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        (center.name || "").toLowerCase().includes(q) ||
        (center.address || "").toLowerCase().includes(q);
      const matchesFilter =
        activeFilter === "All" ||
        activeFilter === "Archived" ||
        (center.type || "") === activeFilter;
      return matchesSearch && matchesFilter;
    })
    .sort((a, b) =>
      sortOrder === "asc"
        ? (a.name || "").localeCompare(b.name || "")
        : (b.name || "").localeCompare(a.name || ""),
    );

  const selectedCenter = centers.find((c) => (c.id || c._id) === expandedId);
  const isFormActive = isAddModalOpen || editCenterData !== null;

  return (
    <AdminSessionGuard>
      <div className="flex flex-col w-full min-h-screen bg-transparent p-4 md:p-6 font-sans">
        {/* --- UNIFIED ACTION LOADERS --- */}
        <ActionLoading isOpen={isAdding} message="Adding Center..." />
        <ActionLoading isOpen={isSaving} message="Updating Database..." />
        <ActionLoading isOpen={isArchiving} message="Archiving Center..." />

        {/* --- COORDS CONFIRMATION MODAL --- */}
        {isConfirmCoordsModalOpen && pendingCoords && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white dark:bg-gray-900 p-6 sm:p-8 rounded-2xl shadow-2xl flex flex-col items-center gap-4 border border-gray-100 dark:border-gray-800 scale-in-center max-w-sm w-full mx-4">
              <div className="w-12 h-12 bg-red-50 dark:bg-red-900/30 rounded-full flex items-center justify-center text-[#bc3243] dark:text-red-400 mb-2">
                <Icons.Map />
              </div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white text-center">
                Update Map Pin?
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 text-center">
                Are you sure you want to move the pin for <br />
                <b>{editCenterData?.name}</b>
                <br /> to this new location?
              </p>
              <div className="flex gap-3 w-full mt-2">
                <button
                  onClick={() => {
                    setIsConfirmCoordsModalOpen(false);
                    setPendingCoords(null);
                  }}
                  className="flex-1 py-3 rounded-xl border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 font-semibold text-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    setEditCenterData((prev: any) => ({
                      ...prev,
                      latitude: pendingCoords.lat,
                      longitude: pendingCoords.lng,
                    }));
                    setIsConfirmCoordsModalOpen(false);
                    setPendingCoords(null);
                  }}
                  className="flex-1 py-3 rounded-xl bg-[#bc3243] text-white font-semibold text-sm hover:bg-[#a32838] transition-colors shadow-sm"
                >
                  Update Pin
                </button>
              </div>
            </div>
          </div>
        )}

        <DeleteMapWarning
          isOpen={isArchiveModalOpen}
          onClose={() => setIsArchiveModalOpen(false)}
          onConfirm={confirmArchive}
          centerName={
            centers.find((c) => (c.id || c._id) === archiveCenterId)?.name
          }
        />

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4 bg-white dark:bg-gray-900 p-4 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="relative w-full md:w-96">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Icons.Search />
            </div>
            <input
              type="text"
              className="pl-10 pr-4 py-2.5 w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#bc3243]/50 transition-all dark:text-white"
              placeholder="Search evacuation centers..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            <div className="flex bg-gray-50 dark:bg-gray-800 p-1 rounded-xl border border-gray-200 dark:border-gray-700 overflow-x-auto w-full md:w-auto hide-scrollbar">
              {filters.map((filter) => (
                <button
                  key={filter}
                  onClick={() => setActiveFilter(filter)}
                  className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                    activeFilter === filter
                      ? "bg-white dark:bg-gray-700 text-[#bc3243] dark:text-red-400 shadow-sm"
                      : filter === "Archived"
                        ? "text-gray-400 hover:text-[#bc3243] dark:text-gray-500 dark:hover:text-red-400 hover:bg-gray-200/50 dark:hover:bg-gray-700/50"
                        : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-200/50 dark:hover:bg-gray-700/50"
                  }`}
                >
                  {filter}
                </button>
              ))}
            </div>
            <button
              onClick={() =>
                setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))
              }
              className="p-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-500 hover:text-[#bc3243] dark:text-gray-400 dark:hover:text-red-400 transition-colors shrink-0"
            >
              <Icons.Sort />
            </button>
          </div>
        </div>

        <div className="flex flex-col xl:flex-row gap-6 h-[700px] xl:h-[calc(100vh-160px)] items-start w-full">
          <div
            className={`w-full xl:w-[450px] flex-col h-full ${expandedId || isFormActive ? "hidden xl:flex" : "flex"}`}
          >
            {isAddModalOpen ? (
              <div className="bg-white dark:bg-gray-900 rounded-2xl w-full h-full border border-gray-200 dark:border-gray-800 shadow-sm flex flex-col overflow-hidden animate-in fade-in slide-in-from-left-4">
                <div className="bg-[#bc3243] px-5 py-4 flex items-center gap-3 shrink-0 shadow-sm z-10">
                  <button
                    type="button"
                    onClick={resetPanels}
                    className="text-white/80 hover:text-white transition-colors"
                  >
                    <Icons.ArrowLeft />
                  </button>
                  <h2 className="text-lg font-bold text-white">
                    Add Evacuation Center
                  </h2>
                </div>
                <form
                  onSubmit={handleAddSubmit}
                  className="flex flex-col flex-1 overflow-hidden"
                >
                  <div className="flex-1 overflow-y-auto p-4 custom-scrollbar bg-gray-50/30 dark:bg-gray-900/50">
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-5 bg-red-50 dark:bg-red-900/10 p-3 rounded-xl border border-red-100 dark:border-red-900/30 shrink-0">
                      💡{" "}
                      <span className="font-semibold text-[#bc3243] dark:text-red-400">
                        Tip:
                      </span>{" "}
                      Click anywhere on the map to automatically set the
                      coordinates.
                    </p>
                    <ModalFieldGroup title="General Info">
                      <div>
                        <label className="text-xs text-gray-500 mb-1 block font-medium">
                          Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          name="name"
                          placeholder="e.g. Bagong Buhay 1 Barangay Hall"
                          className={`border ${errors.name ? "border-red-500" : "border-gray-200 dark:border-gray-700"} rounded-lg px-3 py-2 w-full bg-white dark:bg-black/40 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#bc3243]/50 transition-all`}
                        />
                      </div>
                      <div>
                        <label className="text-xs text-gray-500 mb-1 block font-medium">
                          Type <span className="text-red-500">*</span>
                        </label>
                        <select
                          name="type"
                          className={`border ${errors.type ? "border-red-500" : "border-gray-200 dark:border-gray-700"} rounded-lg px-3 py-2 w-full bg-white dark:bg-black/40 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#bc3243]/50 transition-all`}
                        >
                          <option value="">Select Type</option>
                          <option value="School">School</option>
                          <option value="Barangay Hall">Barangay Hall</option>
                          <option value="Basketball Court">
                            Basketball Court
                          </option>
                          <option value="Daycare">Daycare</option>
                          <option value="Evacuation Camp">
                            Evacuation Camp
                          </option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                    </ModalFieldGroup>
                    <ModalFieldGroup title="Location Details">
                      <div>
                        <label className="text-xs text-gray-500 mb-1 block font-medium">
                          Short Address <span className="text-red-500">*</span>
                        </label>
                        <input
                          name="address"
                          placeholder="e.g. Matiyaga Street, Sapang Palay"
                          className={`border ${errors.address ? "border-red-500" : "border-gray-200 dark:border-gray-700"} rounded-lg px-3 py-2 w-full bg-white dark:bg-black/40 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#bc3243]/50 transition-all`}
                        />
                      </div>
                      <div>
                        <label className="text-xs text-gray-500 mb-1 block font-medium">
                          Full Exact Address{" "}
                          <span className="text-red-500">*</span>
                        </label>
                        <input
                          name="fullAddress"
                          placeholder="e.g. V325+364, Matiyaga Street, 3023 Bulacan"
                          className={`border ${errors.fullAddress ? "border-red-500" : "border-gray-200 dark:border-gray-700"} rounded-lg px-3 py-2 w-full bg-white dark:bg-black/40 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#bc3243]/50 transition-all`}
                        />
                      </div>
                      <div>
                        <label className="text-xs text-gray-500 mb-1 block font-medium">
                          Municipality
                        </label>
                        <input
                          name="municipality"
                          defaultValue="San Jose del Monte City"
                          className="border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 w-full bg-white dark:bg-black/40 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#bc3243]/50 transition-all"
                        />
                      </div>
                    </ModalFieldGroup>
                    <ModalFieldGroup title="Coordinates">
                      <div className="flex gap-4">
                        <div className="flex-1">
                          <label className="text-xs text-gray-500 mb-1 block font-medium">
                            Latitude <span className="text-red-500">*</span>
                          </label>
                          <input
                            name="latitude"
                            value={pinnedCoords?.lat || ""}
                            onChange={(e) =>
                              setPinnedCoords((prev) => ({
                                lat: e.target.value,
                                lng: prev?.lng || "",
                              }))
                            }
                            className={`border ${errors.latitude ? "border-red-500" : "border-gray-200 dark:border-gray-700"} rounded-lg px-3 py-2 w-full bg-white dark:bg-black/40 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#bc3243]/50 transition-all`}
                          />
                        </div>
                        <div className="flex-1">
                          <label className="text-xs text-gray-500 mb-1 block font-medium">
                            Longitude <span className="text-red-500">*</span>
                          </label>
                          <input
                            name="longitude"
                            value={pinnedCoords?.lng || ""}
                            onChange={(e) =>
                              setPinnedCoords((prev) => ({
                                lat: prev?.lat || "",
                                lng: e.target.value,
                              }))
                            }
                            className={`border ${errors.longitude ? "border-red-500" : "border-gray-200 dark:border-gray-700"} rounded-lg px-3 py-2 w-full bg-white dark:bg-black/40 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#bc3243]/50 transition-all`}
                          />
                        </div>
                      </div>
                      <div className="flex gap-4 mt-2"></div>
                    </ModalFieldGroup>
                    <ModalFieldGroup title="Photo (Auto-Compresses)">
                      <div
                        className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl h-36 flex flex-col items-center justify-center relative overflow-hidden bg-gray-50 dark:bg-black/20 hover:bg-gray-100 dark:hover:bg-black/40 transition-colors cursor-pointer shrink-0"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        {!isPhotoRemoved && photoPreview ? (
                          <>
                            <img
                              src={photoPreview}
                              alt="Preview"
                              className="absolute inset-0 w-full h-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemovePhoto();
                              }}
                              className="absolute top-2 right-2 z-10 bg-red-600 hover:bg-red-700 text-white p-1.5 rounded-full shadow-md transition-colors flex items-center justify-center"
                              title="Remove Photo"
                            >
                              <Icons.Trash />
                            </button>
                          </>
                        ) : (
                          <>
                            <Icons.Camera />
                            <span className="text-xs text-gray-500 dark:text-gray-400 font-medium mt-1">
                              Click to upload photo
                            </span>
                          </>
                        )}
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        ref={fileInputRef}
                        onChange={handlePhotoChange}
                      />
                      {errors.photo && (
                        <span className="text-red-500 text-[10px] mt-1 block">
                          {errors.photo}
                        </span>
                      )}
                    </ModalFieldGroup>
                  </div>
                  <div className="p-4 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 flex gap-3 shrink-0 z-10">
                    <button
                      type="button"
                      onClick={resetPanels}
                      className="flex-1 py-3 rounded-xl border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 font-semibold text-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-[2] py-3 rounded-xl bg-[#bc3243] text-white font-semibold text-sm hover:bg-[#a32838] transition-colors shadow-sm"
                    >
                      Save to Database
                    </button>
                  </div>
                </form>
              </div>
            ) : editCenterData ? (
              <div className="bg-white dark:bg-gray-900 rounded-2xl w-full h-full border border-gray-200 dark:border-gray-800 shadow-sm flex flex-col overflow-hidden animate-in fade-in slide-in-from-left-4">
                <div className="bg-gray-100 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-5 py-4 flex items-center gap-3 shrink-0 z-10">
                  <button
                    type="button"
                    onClick={resetPanels}
                    className="text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white transition-colors"
                  >
                    <Icons.ArrowLeft />
                  </button>
                  <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
                    <Icons.Edit />{" "}
                    {isViewingArchived ? "View Archived Center" : "Edit Center"}
                  </h2>
                </div>
                <form
                  onSubmit={handleEditSubmit}
                  className="flex flex-col flex-1 overflow-hidden"
                  key={editCenterData.id || editCenterData._id}
                >
                  <div className="flex-1 overflow-y-auto p-4 custom-scrollbar bg-gray-50/30 dark:bg-gray-900/50">
                    {!isViewingArchived && (
                      <p className="text-xs text-gray-500 dark:text-gray-400 mb-5 bg-white dark:bg-gray-800 p-3 rounded-xl border border-gray-200 dark:border-gray-700 shrink-0 shadow-sm">
                        💡{" "}
                        <span className="font-semibold text-gray-700 dark:text-gray-300">
                          Tip:
                        </span>{" "}
                        Click anywhere on the map to update this center's
                        coordinates instantly.
                      </p>
                    )}
                    <ModalFieldGroup title="General Info">
                      <div>
                        <label className="text-xs text-gray-500 mb-1 block font-medium">
                          Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          name="name"
                          defaultValue={editCenterData.name}
                          disabled={isViewingArchived}
                          className={`border ${errors.name ? "border-red-500" : "border-gray-200 dark:border-gray-700"} rounded-lg px-3 py-2 w-full bg-white dark:bg-black/40 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#bc3243]/50 transition-all disabled:opacity-70 disabled:cursor-not-allowed`}
                        />
                      </div>
                      <div>
                        <label className="text-xs text-gray-500 mb-1 block font-medium">
                          Type <span className="text-red-500">*</span>
                        </label>
                        <select
                          name="type"
                          defaultValue={editCenterData.type}
                          disabled={isViewingArchived}
                          className={`border ${errors.type ? "border-red-500" : "border-gray-200 dark:border-gray-700"} rounded-lg px-3 py-2 w-full bg-white dark:bg-black/40 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#bc3243]/50 transition-all disabled:opacity-70 disabled:cursor-not-allowed`}
                        >
                          <option value="School">School</option>
                          <option value="Barangay Hall">Barangay Hall</option>
                          <option value="Basketball Court">
                            Basketball Court
                          </option>
                          <option value="Daycare">Daycare</option>
                          <option value="Evacuation Camp">
                            Evacuation Camp
                          </option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                    </ModalFieldGroup>
                    <ModalFieldGroup title="Location Details">
                      <div>
                        <label className="text-xs text-gray-500 mb-1 block font-medium">
                          Short Address <span className="text-red-500">*</span>
                        </label>
                        <input
                          name="address"
                          defaultValue={editCenterData.address}
                          disabled={isViewingArchived}
                          className={`border ${errors.address ? "border-red-500" : "border-gray-200 dark:border-gray-700"} rounded-lg px-3 py-2 w-full bg-white dark:bg-black/40 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#bc3243]/50 transition-all disabled:opacity-70 disabled:cursor-not-allowed`}
                        />
                      </div>
                      <div>
                        <label className="text-xs text-gray-500 mb-1 block font-medium">
                          Full Exact Address{" "}
                          <span className="text-red-500">*</span>
                        </label>
                        <input
                          name="fullAddress"
                          defaultValue={editCenterData.fullAddress}
                          disabled={isViewingArchived}
                          className={`border ${errors.fullAddress ? "border-red-500" : "border-gray-200 dark:border-gray-700"} rounded-lg px-3 py-2 w-full bg-white dark:bg-black/40 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#bc3243]/50 transition-all disabled:opacity-70 disabled:cursor-not-allowed`}
                        />
                      </div>
                      <div>
                        <label className="text-xs text-gray-500 mb-1 block font-medium">
                          Municipality
                        </label>
                        <input
                          name="municipality"
                          defaultValue={
                            editCenterData.municipality ||
                            "San Jose del Monte City"
                          }
                          disabled={isViewingArchived}
                          className="border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 w-full bg-white dark:bg-black/40 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#bc3243]/50 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
                        />
                      </div>
                    </ModalFieldGroup>
                    <ModalFieldGroup title="Coordinates">
                      <div className="flex gap-4">
                        <div className="flex-1">
                          <label className="text-xs text-gray-500 mb-1 block font-medium">
                            Latitude <span className="text-red-500">*</span>
                          </label>
                          <input
                            name="latitude"
                            value={
                              editCenterData.latitude ||
                              editCenterData.lat ||
                              ""
                            }
                            onChange={(e) =>
                              setEditCenterData((prev: any) => ({
                                ...prev,
                                latitude: e.target.value,
                              }))
                            }
                            disabled={isViewingArchived}
                            className={`border ${errors.latitude ? "border-red-500" : "border-gray-200 dark:border-gray-700"} rounded-lg px-3 py-2 w-full bg-white dark:bg-black/40 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#bc3243]/50 transition-all disabled:opacity-70 disabled:cursor-not-allowed`}
                          />
                        </div>
                        <div className="flex-1">
                          <label className="text-xs text-gray-500 mb-1 block font-medium">
                            Longitude <span className="text-red-500">*</span>
                          </label>
                          <input
                            name="longitude"
                            value={
                              editCenterData.longitude ||
                              editCenterData.long ||
                              ""
                            }
                            onChange={(e) =>
                              setEditCenterData((prev: any) => ({
                                ...prev,
                                longitude: e.target.value,
                              }))
                            }
                            disabled={isViewingArchived}
                            className={`border ${errors.longitude ? "border-red-500" : "border-gray-200 dark:border-gray-700"} rounded-lg px-3 py-2 w-full bg-white dark:bg-black/40 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#bc3243]/50 transition-all disabled:opacity-70 disabled:cursor-not-allowed`}
                          />
                        </div>
                      </div>
                      <div className="flex gap-4 mt-2">
                        <div className="flex-1">
                          <label className="text-xs text-gray-500 mb-1 block font-medium">
                            Walking Time (mins){" "}
                            <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="number"
                            name="walkingTime"
                            defaultValue={editCenterData.walkingTime}
                            disabled={isViewingArchived}
                            className={`border ${errors.walkingTime ? "border-red-500" : "border-gray-200 dark:border-gray-700"} rounded-lg px-3 py-2 w-full bg-white dark:bg-black/40 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#bc3243]/50 transition-all disabled:opacity-70 disabled:cursor-not-allowed`}
                          />
                        </div>
                        <div className="flex-1">
                          <label className="text-xs text-gray-500 mb-1 block font-medium">
                            Driving Time (mins){" "}
                            <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="number"
                            name="drivingTime"
                            defaultValue={editCenterData.drivingTime}
                            disabled={isViewingArchived}
                            className={`border ${errors.drivingTime ? "border-red-500" : "border-gray-200 dark:border-gray-700"} rounded-lg px-3 py-2 w-full bg-white dark:bg-black/40 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#bc3243]/50 transition-all disabled:opacity-70 disabled:cursor-not-allowed`}
                          />
                        </div>
                      </div>
                    </ModalFieldGroup>
                    <ModalFieldGroup
                      title={
                        isViewingArchived ? "Photo" : "Photo (Auto-Compresses)"
                      }
                    >
                      <div
                        className={`border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl h-36 flex flex-col items-center justify-center relative overflow-hidden bg-gray-50 dark:bg-black/20 transition-colors shrink-0 ${isViewingArchived ? "opacity-70 cursor-not-allowed" : "hover:bg-gray-100 dark:hover:bg-black/40 cursor-pointer"}`}
                        onClick={() => {
                          if (!isViewingArchived) fileInputRef.current?.click();
                        }}
                      >
                        {!isPhotoRemoved &&
                        (photoPreview || editCenterData.image) ? (
                          <>
                            <img
                              src={
                                photoPreview ||
                                optimizeCloudinaryUrl(editCenterData.image, 800)
                              }
                              alt="Preview"
                              className="absolute inset-0 w-full h-full object-cover"
                            />
                            {!isViewingArchived && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRemovePhoto();
                                }}
                                className="absolute top-2 right-2 z-10 bg-red-600 hover:bg-red-700 text-white p-1.5 rounded-full shadow-md transition-colors flex items-center justify-center"
                                title="Remove Photo"
                              >
                                <Icons.Trash />
                              </button>
                            )}
                          </>
                        ) : (
                          <>
                            <Icons.Camera />
                            <span className="text-xs text-gray-500 dark:text-gray-400 font-medium mt-1">
                              {isViewingArchived
                                ? "No photo available"
                                : "Click to update photo"}
                            </span>
                          </>
                        )}
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        ref={fileInputRef}
                        onChange={handlePhotoChange}
                        disabled={isViewingArchived}
                      />
                    </ModalFieldGroup>
                  </div>
                  <div className="p-4 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 flex gap-3 shrink-0 z-10">
                    {isViewingArchived ? (
                      <button
                        type="button"
                        onClick={resetPanels}
                        className="w-full py-3 rounded-xl border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 font-semibold text-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                      >
                        Close
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={resetPanels}
                          className="flex-1 py-3 rounded-xl border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 font-semibold text-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="flex-[2] py-3 rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 font-semibold text-sm hover:bg-gray-800 dark:hover:bg-gray-100 transition-colors shadow-sm"
                        >
                          Update Database
                        </button>
                      </>
                    )}
                  </div>
                </form>
              </div>
            ) : (
              <div className="flex flex-col h-full relative pb-2">
                <div className="flex justify-between items-center px-2 mb-4 shrink-0">
                  <h2 className="text-lg font-bold text-gray-800 dark:text-white">
                    {isViewingArchived ? "Archived Locations" : "Locations"} (
                    {filteredAndSortedCenters.length})
                  </h2>
                </div>
                <div className="flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar">
                  {isLoading ? (
                    <div className="flex flex-col gap-3">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <div
                          key={i}
                          className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-4 animate-pulse"
                        >
                          <div className="flex justify-between items-start gap-3">
                            <div className="flex-1">
                              <div className="h-4 w-16 bg-gray-200 dark:bg-gray-800 rounded-md mb-2"></div>
                              <div className="h-5 w-3/4 bg-gray-200 dark:bg-gray-800 rounded-md mb-2"></div>
                              <div className="h-4 w-1/2 bg-gray-200 dark:bg-gray-800 rounded-md"></div>
                            </div>
                            <div className="w-16 h-16 rounded-lg bg-gray-200 dark:bg-gray-800 shrink-0"></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : filteredAndSortedCenters.length === 0 ? (
                    <div className="text-center py-10">
                      <p className="text-gray-500 dark:text-gray-400 font-medium">
                        No centers found.
                      </p>
                    </div>
                  ) : (
                    filteredAndSortedCenters.map((center) => {
                      const centerId = center.id || center._id;
                      return (
                        <div
                          key={centerId}
                          className={`bg-white dark:bg-gray-900 rounded-xl border p-4 transition-all duration-200 ${expandedId === centerId ? "border-[#bc3243] dark:border-red-500 shadow-md ring-1 ring-[#bc3243]/10" : "border-gray-200 dark:border-gray-800 hover:border-[#bc3243]/50 hover:shadow-sm cursor-pointer"}`}
                          onClick={() => {
                            setExpandedId(
                              expandedId === centerId ? null : centerId,
                            );
                          }}
                        >
                          <div className="flex justify-between items-start gap-3">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-[#bc3243] dark:text-red-400 bg-red-50 dark:bg-red-900/30 px-2 py-0.5 rounded-md">
                                  {center.type || "Unknown"}
                                </span>
                              </div>
                              <h3 className="font-bold text-gray-900 dark:text-white leading-tight mb-1">
                                {center.name || "Unnamed"}
                              </h3>
                              <p className="text-sm text-gray-500 dark:text-gray-400 flex items-start gap-1">
                                <span className="mt-0.5 shrink-0">
                                  <Icons.MapPin />
                                </span>
                                <span className="line-clamp-2">
                                  {center.address || "No address"}
                                </span>
                              </p>
                            </div>
                            {center.image && (
                              <div className="w-16 h-16 rounded-lg overflow-hidden shrink-0 border border-gray-100 dark:border-gray-800">
                                <img
                                  src={optimizeCloudinaryUrl(center.image, 400)}
                                  alt={center.name}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            )}
                          </div>
                          {expandedId === centerId && (
                            <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800 flex gap-2 animate-in fade-in slide-in-from-top-2">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (!isMapActivated) return;
                                  openEditPanel(center);
                                }}
                                disabled={!isMapActivated}
                                className={`flex-1 flex justify-center items-center gap-1.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                                  isMapActivated
                                    ? "bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200"
                                    : "bg-gray-100 dark:bg-gray-800/40 text-gray-400 dark:text-gray-500 cursor-not-allowed"
                                }`}
                                title={
                                  !isMapActivated
                                    ? "Please activate the map first"
                                    : ""
                                }
                              >
                                <Icons.Edit /> View
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          {/* ── RIGHT PANEL: OPENSTREETMAP ── */}
          <div
            className={`flex-1 w-full min-h-[500px] h-full bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm relative overflow-hidden flex-col ${!expandedId && !isFormActive ? "hidden xl:flex" : "flex"}`}
          >
            {/* --- ACTIVATE MAP OVERLAY BYPASS --- */}
            {!isMapActivated && (
              <div className="absolute inset-0 z-[2000] bg-gray-50/80 dark:bg-gray-900/80 backdrop-blur-sm flex flex-col items-center justify-center animate-in fade-in">
                <button
                  onClick={() => setIsMapActivated(true)}
                  className="bg-[#bc3243] hover:bg-[#a32838] text-white px-6 py-3 rounded-xl text-sm font-semibold flex items-center gap-2 shadow-lg transition-transform hover:scale-105"
                >
                  <Icons.MapPin /> Activate Map
                </button>
                <p className="mt-3 text-sm text-gray-500 dark:text-gray-400 font-medium text-center px-4">
                  Click to initialize the interactive map tiles
                </p>
              </div>
            )}

            <div className="absolute top-4 left-4 right-4 z-[1000] flex justify-between items-center px-2 pointer-events-none">
              {!isViewingArchived && (
                <p className="text-xs text-gray-800 font-medium bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-md hidden xl:block shadow-sm">
                  Click anywhere to drop a pin
                </p>
              )}
              {!isFormActive && !isViewingArchived && (
                <button
                  onClick={() => {
                    setIsAddModalOpen(true);
                    setIsMapActivated(true);
                  }}
                  className="pointer-events-auto bg-[#bc3243] hover:bg-[#a32838] text-white px-4 py-2 rounded-full text-sm font-semibold flex items-center gap-2 shadow-lg transition-colors ml-auto"
                >
                  Add Center Manually
                </button>
              )}
            </div>

            <div
              ref={mapContainerRef}
              style={{
                width: "100%",
                height: "100%",
                minHeight: "500px",
                zIndex: 1,
              }}
            />

            {selectedCenter && !isFormActive && (
              <div className="absolute bottom-6 left-6 right-6 bg-white dark:bg-gray-900 p-4 rounded-xl shadow-2xl border border-gray-100 dark:border-gray-800 z-[1000] flex gap-4 animate-in slide-in-from-bottom-4">
                {selectedCenter.image && (
                  <div className="w-20 h-20 rounded-lg overflow-hidden shrink-0">
                    <img
                      src={optimizeCloudinaryUrl(selectedCenter.image, 400)}
                      alt={selectedCenter.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="flex-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#bc3243] dark:text-red-400 bg-red-50 dark:bg-red-900/30 px-2 py-0.5 rounded-md mb-1 inline-block">
                    {selectedCenter.type || "Unknown"}
                  </span>
                  <h3 className="font-bold text-gray-900 dark:text-white leading-tight mb-1">
                    {selectedCenter.name || "Unnamed"}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2">
                    {selectedCenter.address || "No Address"}
                  </p>
                </div>
                <button
                  onClick={() => setExpandedId(null)}
                  className="absolute top-2 right-2 p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                >
                  ×
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminSessionGuard>
  );
}
