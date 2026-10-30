"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import DeleteUserContributeWarning from "@/components/DeleteUserContributeWarning";
import ApproveWarningModal from "@/components/ApproveWarningModal";
import AdminSessionGuard from "@/components/AdminSessionGuard";
import { io } from "socket.io-client";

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
const ImageIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="w-12 h-12 text-gray-400"
  >
    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
    <circle cx="8.5" cy="8.5" r="1.5"></circle>
    <polyline points="21 15 16 10 5 21"></polyline>
  </svg>
);
const MapPinIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="w-3 h-3"
  >
    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
    <circle cx="12" cy="10" r="3"></circle>
  </svg>
);
const ChevronRightIcon = () => (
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
);
const ChevronLeftIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="w-4 h-4 text-gray-400"
  >
    <polyline points="15 18 9 12 15 6"></polyline>
  </svg>
);
const BackArrowIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="w-5 h-5 text-gray-600 cursor-pointer hover:text-black transition-colors"
  >
    <line x1="19" y1="12" x2="5" y2="12"></line>
    <polyline points="12 19 5 12 12 5"></polyline>
  </svg>
);
const ScanIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="w-5 h-5"
  >
    <path d="M4 7V4h3M20 7V4h-3M4 17v3h3M20 17v3h-3M9 12h6M12 9v6"></path>
  </svg>
);
const TrashIcon = () => (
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
);
const CheckIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="w-5 h-5"
  >
    <polyline points="20 6 9 17 4 12"></polyline>
  </svg>
);
const FilterMenuIcon = () => (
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
);
const RefreshIcon = ({ spinning }: { spinning?: boolean }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`w-4 h-4 ${spinning ? "animate-spin" : ""}`}
  >
    <polyline points="23 4 23 10 17 10"></polyline>
    <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>
  </svg>
);
const AlertIcon = () => (
  <svg
    className="w-5 h-5 flex-shrink-0"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
    ></path>
  </svg>
);

// ── Classification Data Dictionary ────────────────────────────────────────
const CLASSIFICATION_DATA: Record<string, Record<string, string[]>> = {
  "Structural Hazard": {
    "Excellent Condition": ["No Visible Defect"],
    "Good Condition": [
      "Discoloration",
      "Hairline Cracks",
      "Puncture Marks",
      "Worn-Out Surface Paint",
      "Grain Patterns",
    ],
    "Poor Condition": [
      "Not Proper Segmentation",
      "Map Cracking",
      "Split Cracks",
      "Rusty Surface",
      "Crusting Cracks",
      "Deterioration",
    ],
    "Need Professional Intervention": [
      "Foundation Settlement Damage",
      "Structural Crack",
      "Expose Rebars",
      "Hole",
      "Internal Reinforcement Damage",
      "Glass Cracks",
      "Decay",
      "Critical Wood Defect",
    ],
    "Not Classified": [
      "Undefined",
      "PII Face",
      "PII ID and Cards",
      "PII Text",
      "Patterned Surface",
      "Natural Stone",
      "Tree Surface",
    ],
  },
  "Fire/Electrical Hazard": {
    Safe: [
      "Good_Condition_Outlet",
      "Good_Condition_Plug",
      "Good_Condition_Wires",
    ],
    Caution: [
      "Dangerous_Crack_Outlet",
      "Dangerous_Dirty_Outlet",
      "Dangerous_Damaged_Plug",
      "Dangerous_Detached_Outlet",
      "Dangerous_Expose_Wires",
      "Dangerous_No_Cover_Outlet",
      "Dangerous_Overloaded_Outlets",
    ],
    Dangerous: [
      "Dangerous_Burned_Outlet",
      "Dangerous_Damaged_Wires",
      "Dangerous Open Flames",
    ],
    "Not Classified": ["Undefined", "PII Face", "PII ID and Cards", "PII Text"],
  },
};

const SIDEBAR_ITEMS_PER_PAGE = 10;
const PHOTO_ITEMS_PER_PAGE = 10;
const API_URL = "https://mrkbcn04-anchorai-backend.hf.space";
const SOCKET_URL = "https://mrkbcn04-anchorai-backend.hf.space";
const HF_API_TOKEN = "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";

export default function UserContributionPage() {
  const [usersList, setUsersList] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"grid" | "detail">("grid");

  const [sidebarPage, setSidebarPage] = useState(1);
  const [totalSidebarPages, setTotalSidebarPages] = useState(0);
  const [currentPhotoPage, setCurrentPhotoPage] = useState(0);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState<number | null>(
    null,
  );

  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");

  // Loading States
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isAnalyzingAll, setIsAnalyzingAll] = useState(false);
  const [isDeletingUser, setIsDeletingUser] = useState(false);
  const [isDeletingPhoto, setIsDeletingPhoto] = useState(false);
  const [isApprovingPhoto, setIsApprovingPhoto] = useState(false);
  const [isApprovingAll, setIsApprovingAll] = useState(false);

  const [analysisComplete, setAnalysisComplete] = useState(false);
  const [analyzeAllComplete, setAnalyzeAllComplete] = useState(false);

  const [selectedHazardType, setSelectedHazardType] = useState<string>("");
  const [selectedCondition, setSelectedCondition] = useState<string>("");
  const [selectedClassification, setSelectedClassification] =
    useState<string>("");
  const [selectedConfidence, setSelectedConfidence] = useState<number | null>(
    null,
  );

  const [isDeleteWarningOpen, setIsDeleteWarningOpen] = useState(false);
  const [isApproveWarningOpen, setIsApproveWarningOpen] = useState(false);
  const [isScrolling, setIsScrolling] = useState(true);
  const [batchSummary, setBatchSummary] = useState<any[]>([]);
  const [analyzedBatchData, setAnalyzedBatchData] = useState<any[]>([]);

  // Cache to store AI findings (including confidence_score)
  const [photoAnalysisResults, setPhotoAnalysisResults] = useState<
    Record<
      string,
      {
        hazard_type: string;
        condition: string;
        hazard_classification: string;
        confidence_score: number;
      }
    >
  >({});

  const sidebarPageRef = useRef(sidebarPage);
  const sortRef = useRef(sortOrder);

  useEffect(() => {
    sidebarPageRef.current = sidebarPage;
  }, [sidebarPage]);
  useEffect(() => {
    sortRef.current = sortOrder;
  }, [sortOrder]);

  const fetchContributions = useCallback(
    async (page: number, sort: string, silent = false) => {
      if (!silent) setIsLoading(true);
      setFetchError(null);
      try {
        const res = await fetch(
          `${API_URL}/api/admin/contributions?page=${page}&limit=${SIDEBAR_ITEMS_PER_PAGE}&sort=${sort}`,
          {
            headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
          },
        );

        if (!res.ok) {
          setFetchError(`Server returned ${res.status}. Check backend logs.`);
          return;
        }

        const json = await res.json();
        if (json.success) {
          const formatted = json.data.map((item: any) => ({
            id: item._id,
            email:
              item.email && item.email !== "Unknown Email"
                ? item.email
                : item.accountId
                  ? `Account: ${item.accountId}`
                  : "Unknown User",
            accountId: item.accountId || null,
            location: item.location || "Unknown Location",
            tag: item.category || "General",
            photos: item.images || [],
            rawPhotos: item.rawImages || [],
            createdAt: new Date(item.createdAt),
          }));
          setUsersList(formatted);
          setTotalSidebarPages(
            json.totalPages ||
              Math.ceil(
                (json.totalRecords || formatted.length) /
                  SIDEBAR_ITEMS_PER_PAGE,
              ) ||
              1,
          );
        } else {
          setFetchError(json.error || "API returned success: false.");
        }
      } catch (error) {
        setFetchError("Network error — could not reach the server.");
      } finally {
        if (!silent) setIsLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    fetchContributions(sidebarPage, sortOrder);
  }, [sidebarPage, sortOrder, fetchContributions]);

  useEffect(() => {
    const socket = io(SOCKET_URL, {
      auth: { token: HF_API_TOKEN },
      extraHeaders: { Authorization: `Bearer ${HF_API_TOKEN}` },
    });

    socket.on("connect", () => {
      socket.emit("join_admin_room");
    });

    socket.io.on("reconnect", () => {
      socket.emit("join_admin_room");
      fetchContributions(sidebarPageRef.current, sortRef.current, true);
    });

    if (socket.connected) socket.emit("join_admin_room");

    let debounceTimer: NodeJS.Timeout;
    const silentRefresh = () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        fetchContributions(sidebarPageRef.current, sortRef.current, true);
      }, 500);
    };

    socket.on("new_contribution", silentRefresh);
    socket.on("contribution_deleted", silentRefresh);
    socket.on("contribution_approved", silentRefresh);

    return () => {
      clearTimeout(debounceTimer);
      socket.disconnect();
    };
  }, [fetchContributions]);

  useEffect(() => {
    let scrollTimeout: ReturnType<typeof setTimeout>;
    const handleScroll = () => {
      setIsScrolling(true);
      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => {
        setIsScrolling(false);
      }, 3000);
    };
    window.addEventListener("scroll", handleScroll, true);
    scrollTimeout = setTimeout(() => setIsScrolling(false), 3000);
    return () => {
      window.removeEventListener("scroll", handleScroll, true);
      clearTimeout(scrollTimeout);
    };
  }, []);

  const selectedUser = usersList.find((u) => u.id === selectedUserId);
  const totalPhotos = selectedUser?.photos.length || 0;
  const totalPhotoPages = Math.ceil(totalPhotos / PHOTO_ITEMS_PER_PAGE);
  const currentGridPhotos =
    selectedUser?.photos.slice(
      currentPhotoPage * PHOTO_ITEMS_PER_PAGE,
      (currentPhotoPage + 1) * PHOTO_ITEMS_PER_PAGE,
    ) || [];

  const handleUserClick = (id: string) => {
    setSelectedUserId(id);
    setViewMode("grid");
    setCurrentPhotoPage(0);
    resetStates();
    setPhotoAnalysisResults({});
  };

  const resetStates = () => {
    setIsAnalyzing(false);
    setAnalysisComplete(false);
    setIsAnalyzingAll(false);
    setAnalyzeAllComplete(false);
    setBatchSummary([]);
    setAnalyzedBatchData([]);
    setAnalysisError(null);
  };

  const loadPhotoAnalysis = (index: number) => {
    setAnalysisError(null);
    const photoUrl = selectedUser?.photos[index];
    if (photoUrl && photoAnalysisResults[photoUrl]) {
      const res = photoAnalysisResults[photoUrl];
      setSelectedHazardType(res.hazard_type);
      setSelectedCondition(res.condition);
      setSelectedClassification(res.hazard_classification);
      setSelectedConfidence(res.confidence_score);
      setAnalysisComplete(true);
    } else {
      setSelectedHazardType("");
      setSelectedCondition("");
      setSelectedClassification("");
      setSelectedConfidence(null);
      setAnalysisComplete(false);
    }
  };

  const handleImageClick = (absoluteIndex: number) => {
    setCurrentPhotoIndex(absoluteIndex);
    setViewMode("detail");
    loadPhotoAnalysis(absoluteIndex);
  };

  const handleNextPhotoPage = () => {
    if (currentPhotoPage < totalPhotoPages - 1) {
      setCurrentPhotoPage((prev) => prev + 1);
      resetStates();
    }
  };
  const handlePrevPhotoPage = () => {
    if (currentPhotoPage > 0) {
      setCurrentPhotoPage((prev) => prev - 1);
      resetStates();
    }
  };

  const handleNextPhoto = () => {
    if (
      !selectedUser ||
      currentPhotoIndex === null ||
      currentPhotoIndex >= selectedUser.photos.length - 1
    )
      return;
    const nextIndex = currentPhotoIndex + 1;
    setCurrentPhotoIndex(nextIndex);
    loadPhotoAnalysis(nextIndex);
  };

  const handlePrevPhoto = () => {
    if (!selectedUser || currentPhotoIndex === null || currentPhotoIndex <= 0)
      return;
    const prevIndex = currentPhotoIndex - 1;
    setCurrentPhotoIndex(prevIndex);
    loadPhotoAnalysis(prevIndex);
  };

  const handleDeleteEntryRequest = () => setIsDeleteWarningOpen(true);

  const handleConfirmDeleteEntry = async () => {
    if (!selectedUser) return;
    setIsDeleteWarningOpen(false);
    setIsDeletingUser(true);

    const adminSessionStr = sessionStorage.getItem("adminData");
    const adminData = adminSessionStr ? JSON.parse(adminSessionStr) : {};

    try {
      const res = await fetch(
        `${API_URL}/api/admin/contributions/${selectedUser.id}`,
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

      if (res.ok) {
        fetchContributions(sidebarPageRef.current, sortRef.current, true);
        setSelectedUserId(null);
        setViewMode("grid");
        setCurrentPhotoIndex(null);
        resetStates();
        setPhotoAnalysisResults({});
      } else {
        const errData = await res.json();
        alert(`Failed to delete entry: ${errData.error}`);
      }
    } catch (e) {
      console.error("Delete Entry Error:", e);
      alert("An error occurred while deleting the entry.");
    } finally {
      setIsDeletingUser(false);
    }
  };

  const handleHazardTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const type = e.target.value;
    setSelectedHazardType(type);
    const conditions = Object.keys(CLASSIFICATION_DATA[type] || {});
    const firstCondition = conditions[0] || "";
    setSelectedCondition(firstCondition);
    const classifications = CLASSIFICATION_DATA[type]?.[firstCondition] || [];
    setSelectedClassification(classifications[0] || "");
  };

  const handleConditionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const cond = e.target.value;
    setSelectedCondition(cond);
    const classifications =
      CLASSIFICATION_DATA[selectedHazardType]?.[cond] || [];
    setSelectedClassification(classifications[0] || "");
  };

  const handleAutoAnalyzeSingle = async () => {
    if (!selectedUser || currentPhotoIndex === null) return;
    setIsAnalyzing(true);
    setAnalysisComplete(false);
    setAnalysisError(null);

    try {
      const photoUrl = selectedUser.photos[currentPhotoIndex];
      const res = await fetch(`${API_URL}/api/admin/analyze-photo`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({
          image_url: photoUrl,
          image_base64: photoUrl,
          expected_category: selectedUser.tag,
        }),
      });

      if (!res.ok) {
        throw new Error("Server Error");
      }

      const data = await res.json();
      if (data.success) {
        setSelectedHazardType(data.suggestion.hazard_type);
        setSelectedCondition(data.suggestion.condition);
        setSelectedClassification(data.suggestion.hazard_classification);
        setSelectedConfidence(data.suggestion.confidence_score);

        setPhotoAnalysisResults((prev) => ({
          ...prev,
          [photoUrl]: {
            hazard_type: data.suggestion.hazard_type,
            condition: data.suggestion.condition,
            hazard_classification: data.suggestion.hazard_classification,
            confidence_score: data.suggestion.confidence_score,
          },
        }));

        setAnalysisComplete(true);
      } else {
        throw new Error("Analysis return unsuccessful status");
      }
    } catch (e) {
      console.error("Analysis Request Error:", e);
      setAnalysisError(
        "Server is currently down, please try this again later.",
      );
      setAnalysisComplete(false);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleApproveSinglePhoto = async () => {
    if (!selectedUser || currentPhotoIndex === null) return;

    if (!selectedHazardType || !selectedCondition || !selectedClassification) {
      setIsApproveWarningOpen(true);
      return;
    }

    setIsApprovingPhoto(true);
    const adminSessionStr = sessionStorage.getItem("adminData");
    const adminData = adminSessionStr ? JSON.parse(adminSessionStr) : {};
    const cloudinaryUrl = selectedUser.photos[currentPhotoIndex];

    try {
      const res = await fetch(
        `${API_URL}/api/admin/contributions/${selectedUser.id}/approve`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${HF_API_TOKEN}`,
          },
          body: JSON.stringify({
            image_base64: cloudinaryUrl,
            hazard_type: selectedHazardType,
            condition: selectedCondition,
            hazard_classification: selectedClassification,
            adminAccountId: adminData.accountId,
            adminUserName: adminData.userName,
            adminPosition: adminData.position,
          }),
        },
      );

      if (res.ok) {
        const newPhotos = selectedUser.photos.filter(
          (_: any, idx: number) => idx !== currentPhotoIndex,
        );
        const newRawPhotos = selectedUser.rawPhotos.filter(
          (_: any, idx: number) => idx !== currentPhotoIndex,
        );

        if (newPhotos.length === 0) {
          fetchContributions(sidebarPageRef.current, sortRef.current, true);
          setSelectedUserId(null);
          setViewMode("grid");
          setCurrentPhotoIndex(null);
          resetStates();
        } else {
          setUsersList((prev) =>
            prev.map((u) =>
              u.id === selectedUser.id
                ? { ...u, photos: newPhotos, rawPhotos: newRawPhotos }
                : u,
            ),
          );
          const nextIndex =
            currentPhotoIndex < newPhotos.length
              ? currentPhotoIndex
              : newPhotos.length - 1;
          setCurrentPhotoIndex(nextIndex);
          loadPhotoAnalysis(nextIndex);
        }
      } else {
        const errData = await res.json();
        alert(`Failed to approve: ${errData.error}`);
      }
    } catch (e) {
      console.error("Approve Request Error:", e);
    } finally {
      setIsApprovingPhoto(false);
    }
  };

  const handleDeleteSinglePhoto = async () => {
    if (!selectedUser || currentPhotoIndex === null) return;

    setIsDeletingPhoto(true);
    const adminSessionStr = sessionStorage.getItem("adminData");
    const adminData = adminSessionStr ? JSON.parse(adminSessionStr) : {};
    const cloudinaryUrl = selectedUser.photos[currentPhotoIndex];

    try {
      const res = await fetch(
        `${API_URL}/api/admin/contributions/${selectedUser.id}/delete-photo`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${HF_API_TOKEN}`,
          },
          body: JSON.stringify({
            image_base64: cloudinaryUrl,
            adminAccountId: adminData.accountId,
            adminUserName: adminData.userName,
            adminPosition: adminData.position,
          }),
        },
      );

      if (res.ok) {
        const newPhotos = selectedUser.photos.filter(
          (_: any, idx: number) => idx !== currentPhotoIndex,
        );
        const newRawPhotos = selectedUser.rawPhotos.filter(
          (_: any, idx: number) => idx !== currentPhotoIndex,
        );

        if (newPhotos.length === 0) {
          fetchContributions(sidebarPageRef.current, sortRef.current, true);
          setSelectedUserId(null);
          setViewMode("grid");
          setCurrentPhotoIndex(null);
          resetStates();
        } else {
          setUsersList((prev) =>
            prev.map((u) =>
              u.id === selectedUser.id
                ? { ...u, photos: newPhotos, rawPhotos: newRawPhotos }
                : u,
            ),
          );
          const nextIndex =
            currentPhotoIndex < newPhotos.length
              ? currentPhotoIndex
              : newPhotos.length - 1;
          setCurrentPhotoIndex(nextIndex);
          loadPhotoAnalysis(nextIndex);
        }
      } else {
        const errData = await res.json();
        alert(`Failed to delete: ${errData.error}`);
      }
    } catch (e) {
      console.error("Delete Photo Error:", e);
    } finally {
      setIsDeletingPhoto(false);
    }
  };

  const handleAnalyzeAllClick = async () => {
    setIsAnalyzingAll(true);
    setAnalyzeAllComplete(false);
    setBatchSummary([]);
    setAnalyzedBatchData([]);
    setAnalysisError(null);

    const results: any[] = [];
    const internalBatchData: any[] = [];
    let hasError = false;

    for (let i = 0; i < currentGridPhotos.length; i++) {
      const cloudinaryUrl = currentGridPhotos[i];

      try {
        const res = await fetch(`${API_URL}/api/admin/analyze-photo`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${HF_API_TOKEN}`,
          },
          body: JSON.stringify({
            image_url: cloudinaryUrl,
            image_base64: cloudinaryUrl,
            expected_category: selectedUser?.tag,
          }),
        });

        if (!res.ok) {
          throw new Error("Server error or unreachable");
        }

        const data = await res.json();

        if (data.success) {
          const condition = data.suggestion.condition;
          const confidence = data.suggestion.confidence_score;
          const isDanger =
            condition === "Dangerous" ||
            condition === "Need Professional Intervention" ||
            condition === "Poor Condition";
          const isCaution = condition === "Caution";
          const isSuccess =
            condition.includes("Good") ||
            condition === "Safe" ||
            condition === "Excellent Condition";

          results.push({
            status: condition,
            typeName: data.suggestion.hazard_type,
            detail: data.suggestion.hazard_classification,
            confidence: confidence,
            type: isDanger
              ? "danger"
              : isCaution
                ? "caution"
                : isSuccess
                  ? "success"
                  : "neutral",
            photoIndex: i,
          });
          internalBatchData.push({
            imageBase64: cloudinaryUrl,
            hazard_type: data.suggestion.hazard_type,
            condition: condition,
            hazard_classification: data.suggestion.hazard_classification,
          });

          setPhotoAnalysisResults((prev) => ({
            ...prev,
            [cloudinaryUrl]: {
              hazard_type: data.suggestion.hazard_type,
              condition: condition,
              hazard_classification: data.suggestion.hazard_classification,
              confidence_score: confidence,
            },
          }));
        } else {
          throw new Error("Analysis returned unsuccessful status");
        }
      } catch (e) {
        console.error(`Failed to analyze photo ${i}:`, e);
        hasError = true;
        break;
      }
    }

    if (hasError) {
      setAnalysisError(
        "Server is currently down, please try this again later.",
      );
      setIsAnalyzingAll(false);
      setAnalyzeAllComplete(false);
      return;
    }

    const summaryGroups: Record<string, any> = {};
    results.forEach((r) => {
      const key = `${r.status}|${r.typeName}|${r.detail}`;
      if (!summaryGroups[key]) {
        summaryGroups[key] = { ...r, photos: [] };
      }
      const displayId =
        currentPhotoPage * PHOTO_ITEMS_PER_PAGE + r.photoIndex + 1;
      summaryGroups[key].photos.push({
        id: displayId,
        confidence: r.confidence,
      });
    });

    setBatchSummary(Object.values(summaryGroups));
    setAnalyzedBatchData(internalBatchData);
    setIsAnalyzingAll(false);
    setAnalyzeAllComplete(true);
  };

  const handleApproveAllCurrentView = async () => {
    if (!selectedUser || analyzedBatchData.length === 0) return;

    setIsApprovingAll(true);
    const adminSessionStr = sessionStorage.getItem("adminData");
    const adminData = adminSessionStr ? JSON.parse(adminSessionStr) : {};

    try {
      for (const data of analyzedBatchData) {
        await fetch(
          `${API_URL}/api/admin/contributions/${selectedUser.id}/approve`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${HF_API_TOKEN}`,
            },
            body: JSON.stringify({
              image_base64: data.imageBase64,
              hazard_type: data.hazard_type,
              condition: data.condition,
              hazard_classification: data.hazard_classification,
              adminAccountId: adminData.accountId,
              adminUserName: adminData.userName,
              adminPosition: adminData.position,
            }),
          },
        );
      }

      const startIndex = currentPhotoPage * PHOTO_ITEMS_PER_PAGE;
      const endIndex = startIndex + PHOTO_ITEMS_PER_PAGE;

      const newPhotos = selectedUser.photos.filter(
        (_: any, idx: number) => idx < startIndex || idx >= endIndex,
      );
      const newRawPhotos = selectedUser.rawPhotos.filter(
        (_: any, idx: number) => idx < startIndex || idx >= endIndex,
      );

      if (newPhotos.length === 0) {
        fetchContributions(sidebarPageRef.current, sortRef.current, true);
        setSelectedUserId(null);
        setViewMode("grid");
        resetStates();
      } else {
        setUsersList((prev) =>
          prev.map((u) =>
            u.id === selectedUser.id
              ? { ...u, photos: newPhotos, rawPhotos: newRawPhotos }
              : u,
          ),
        );
        const newTotalPhotoPages = Math.ceil(
          newPhotos.length / PHOTO_ITEMS_PER_PAGE,
        );
        if (currentPhotoPage >= newTotalPhotoPages && newTotalPhotoPages > 0) {
          setCurrentPhotoPage(newTotalPhotoPages - 1);
        }
        resetStates();
      }
    } catch (e) {
      console.error("Batch Approve Error:", e);
    } finally {
      setIsApprovingAll(false);
    }
  };

  return (
    <AdminSessionGuard>
      <div className="flex flex-col min-h-screen w-full bg-transparent p-6 font-sans">
        <ActionLoading isOpen={isAnalyzing} message="Analyzing Photo..." />
        <ActionLoading
          isOpen={isAnalyzingAll}
          message="Analyzing All Photos..."
        />
        <ActionLoading
          isOpen={isDeletingUser}
          message="Deleting Contribution..."
        />
        <ActionLoading isOpen={isApprovingPhoto} message="Approving Photo..." />
        <ActionLoading isOpen={isDeletingPhoto} message="Deleting Photo..." />
        <ActionLoading
          isOpen={isApprovingAll}
          message="Approving All Photos..."
        />

        <DeleteUserContributeWarning
          isOpen={isDeleteWarningOpen}
          userEmail={selectedUser?.email}
          onConfirm={handleConfirmDeleteEntry}
          onCancel={() => setIsDeleteWarningOpen(false)}
        />

        <ApproveWarningModal
          isOpen={isApproveWarningOpen}
          onClose={() => setIsApproveWarningOpen(false)}
        />

        <style
          dangerouslySetInnerHTML={{
            __html: `
        ::-webkit-scrollbar, .custom-scrollbar::-webkit-scrollbar { width: 5px; height: 5px; }
        ::-webkit-scrollbar-track, .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb, .custom-scrollbar::-webkit-scrollbar-thumb { background-color: ${isScrolling ? "#d1d5db" : "transparent"}; border-radius: 10px; transition: background-color 0.3s ease; }
        .dark ::-webkit-scrollbar-thumb, .dark .custom-scrollbar::-webkit-scrollbar-thumb { background-color: ${isScrolling ? "#4b5563" : "transparent"}; }
        ::-webkit-scrollbar-button, .custom-scrollbar::-webkit-scrollbar-button { display: none; }
      `,
          }}
        />

        <div className="flex flex-col xl:flex-row gap-6">
          <div
            className={`w-full xl:w-[350px] bg-white dark:bg-gray-900 rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-700 shadow-sm flex-col flex-shrink-0 h-fit min-h-[500px] ${selectedUserId ? "hidden xl:flex" : "flex"}`}
          >
            <div className="p-5 border-b border-gray-100 dark:border-gray-700/50">
              <h1 className="text-lg font-bold text-gray-800 dark:text-gray-100">
                User Contribution
              </h1>
            </div>
            <div className="p-4 border-b border-gray-100 dark:border-gray-700/50 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider flex-shrink-0">
                Sort By
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => {
                    setSortOrder((s) => (s === "newest" ? "oldest" : "newest"));
                    setSidebarPage(1);
                  }}
                  className="text-gray-500 dark:text-gray-400 hover:text-[#bc3243] dark:hover:text-red-400 flex items-center gap-1 transition-colors px-3 py-1.5 rounded-full hover:bg-red-50 dark:hover:bg-gray-800 flex-shrink-0"
                >
                  <FilterMenuIcon />
                  <span className="text-xs font-bold whitespace-nowrap">
                    {sortOrder === "newest" ? "Newest" : "Oldest"}
                  </span>
                </button>
                <button
                  onClick={() =>
                    fetchContributions(sidebarPage, sortOrder, false)
                  }
                  disabled={isLoading}
                  title="Refresh contributions"
                  className="text-gray-500 dark:text-gray-400 hover:text-[#bc3243] dark:hover:text-red-400 flex items-center justify-center transition-colors p-1.5 rounded-full hover:bg-red-50 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
                >
                  <RefreshIcon spinning={isLoading} />
                </button>
              </div>
            </div>

            <div className="w-full flex-1 flex flex-col">
              {isLoading ? (
                <div className="flex flex-col min-h-[300px]">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div
                      key={i}
                      className="p-4 border-b border-gray-100 dark:border-gray-700/50 flex items-center justify-between animate-pulse bg-white dark:bg-gray-900"
                    >
                      <div className="flex-1 pr-2">
                        <div className="h-4 w-3/4 bg-gray-200 dark:bg-gray-800 rounded mb-2"></div>
                        <div className="h-3 w-1/2 bg-gray-200 dark:bg-gray-800 rounded"></div>
                      </div>
                      <div className="h-4 w-4 bg-gray-200 dark:bg-gray-800 rounded"></div>
                    </div>
                  ))}
                </div>
              ) : fetchError ? (
                <div className="flex flex-col items-center gap-3 py-10 px-4 text-center">
                  <p className="text-sm text-red-400 dark:text-red-500 font-medium">
                    {fetchError}
                  </p>
                  <button
                    onClick={() =>
                      fetchContributions(sidebarPage, sortOrder, false)
                    }
                    className="text-xs font-semibold text-[#bc3243] dark:text-red-400 hover:underline flex items-center gap-1"
                  >
                    <RefreshIcon /> Try again
                  </button>
                </div>
              ) : usersList.length === 0 ? (
                <p className="text-center text-gray-400 dark:text-gray-500 text-sm py-8">
                  No pending contributions.
                </p>
              ) : (
                <div className="flex-1 overflow-y-auto">
                  {usersList.map((user) => {
                    const isSelected = selectedUserId === user.id;
                    return (
                      <div
                        key={user.id}
                        onClick={() => handleUserClick(user.id)}
                        className={`cursor-pointer transition-colors border-b border-gray-100 dark:border-gray-700/50 last:border-b-0 ${isSelected ? "bg-red-50 dark:bg-red-900/20 border-l-4 border-l-[#bc3243]" : "bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800/50 border-l-4 border-l-transparent"}`}
                      >
                        <div className="p-4 flex items-center justify-between">
                          <div className="min-w-0 flex-1 pr-2">
                            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">
                              {user.email}
                            </h3>
                            {user.accountId &&
                              user.email?.startsWith("Account:") && (
                                <p className="text-[10px] text-amber-500 dark:text-amber-400 font-mono truncate mt-0.5">
                                  No linked email found
                                </p>
                              )}
                            <div className="flex items-center gap-1 text-[11px] text-gray-400 dark:text-gray-500 mt-1">
                              <MapPinIcon /> {user.location}
                            </div>
                          </div>
                          <ChevronRightIcon />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {!isLoading && totalSidebarPages > 1 && (
                <div className="p-3 border-t border-gray-100 dark:border-gray-700/50 flex justify-between items-center bg-gray-50 dark:bg-gray-800/50 mt-auto">
                  <button
                    onClick={() => setSidebarPage(Math.max(1, sidebarPage - 1))}
                    disabled={sidebarPage === 1}
                    className="text-xs font-bold text-[#bc3243] disabled:opacity-40 transition-opacity px-2 py-1"
                  >
                    &larr; Prev
                  </button>
                  <span className="text-[10px] font-bold text-gray-400">
                    Page {sidebarPage} of {totalSidebarPages}
                  </span>
                  <button
                    onClick={() =>
                      setSidebarPage(
                        Math.min(totalSidebarPages, sidebarPage + 1),
                      )
                    }
                    disabled={sidebarPage === totalSidebarPages}
                    className="text-xs font-bold text-[#bc3243] disabled:opacity-40 transition-opacity px-2 py-1"
                  >
                    Next &rarr;
                  </button>
                </div>
              )}
            </div>
          </div>

          <div
            className={`flex-1 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm flex-col min-h-[500px] h-fit ${!selectedUserId ? "hidden xl:flex" : "flex"}`}
          >
            {!selectedUser && (
              <div className="flex flex-col items-center justify-center text-gray-400 dark:text-gray-500 py-40">
                <ImageIcon />
                <p className="mt-4 text-sm font-medium">
                  Select a user to manage its contribution.
                </p>
              </div>
            )}

            {selectedUser && viewMode === "grid" && (
              <div className="p-6 md:p-8 flex flex-col">
                <div className="flex justify-between items-start mb-6">
                  <div className="flex items-center gap-3">
                    <button
                      className="xl:hidden mt-1 text-gray-600 dark:text-gray-300 hover:text-black dark:hover:text-gray-100 transition-colors"
                      onClick={() => setSelectedUserId(null)}
                    >
                      <BackArrowIcon />
                    </button>
                    <div>
                      <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                        {selectedUser.email}
                      </h2>
                      <span className="inline-block mt-1 px-3 py-0.5 bg-gray-200 dark:bg-gray-800 text-gray-600 dark:text-gray-400 rounded-full text-[10px] font-medium border border-transparent dark:border-gray-700">
                        {selectedUser.tag}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-sm font-semibold text-gray-600 dark:text-gray-400 hidden sm:block">
                      Total Photos: {totalPhotos}
                    </div>
                    <button
                      onClick={handleDeleteEntryRequest}
                      className="flex items-center gap-1.5 px-3 py-1.5 border border-[#bc3243] dark:border-red-900/50 text-[#bc3243] dark:text-red-400 rounded-lg text-xs font-semibold hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors shadow-sm"
                    >
                      <TrashIcon />{" "}
                      <span className="hidden sm:block">Delete Entry</span>
                    </button>
                  </div>
                </div>

                {currentGridPhotos.length === 0 ? (
                  <div className="flex flex-col items-center justify-center text-gray-400 dark:text-gray-500 py-20">
                    <p>No photos remaining for this user.</p>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3 mb-4">
                      {currentGridPhotos.map(
                        (photoUri: string, relativeIndex: number) => {
                          const absoluteIndex =
                            currentPhotoPage * PHOTO_ITEMS_PER_PAGE +
                            relativeIndex;

                          const hasBeenAnalyzed =
                            !!photoAnalysisResults[photoUri];

                          return (
                            <div
                              key={absoluteIndex}
                              onClick={() => handleImageClick(absoluteIndex)}
                              className={`aspect-[4/3] bg-gray-200 dark:bg-gray-800 rounded-md cursor-pointer hover:opacity-80 transition-opacity flex items-center justify-center relative overflow-hidden ${hasBeenAnalyzed ? "border-2 border-[#34d399]" : "border border-transparent dark:border-gray-700"}`}
                            >
                              <img
                                src={photoUri}
                                alt={`Contribution ${absoluteIndex + 1}`}
                                className="w-full h-full object-cover"
                              />
                              {hasBeenAnalyzed && (
                                <div className="absolute top-1 right-1 bg-[#34d399] text-white p-0.5 rounded-full">
                                  <CheckIcon />
                                </div>
                              )}
                            </div>
                          );
                        },
                      )}
                    </div>

                    {totalPhotoPages > 1 && (
                      <div className="flex justify-between items-center mt-4 border-t border-gray-100 dark:border-gray-700/50 pt-4">
                        <button
                          onClick={handlePrevPhotoPage}
                          disabled={currentPhotoPage === 0}
                          className={`flex items-center gap-1 text-sm font-semibold transition-colors ${currentPhotoPage === 0 ? "text-gray-300 dark:text-gray-600 cursor-not-allowed" : "text-[#bc3243] dark:text-red-400 hover:text-[#a32838]"}`}
                        >
                          <ChevronLeftIcon /> Previous
                        </button>
                        <span className="text-xs font-bold text-gray-400 dark:text-gray-500">
                          Page {currentPhotoPage + 1} of {totalPhotoPages}
                        </span>
                        <button
                          onClick={handleNextPhotoPage}
                          disabled={currentPhotoPage >= totalPhotoPages - 1}
                          className={`flex items-center gap-1 text-sm font-semibold transition-colors ${currentPhotoPage >= totalPhotoPages - 1 ? "text-gray-300 dark:text-gray-600 cursor-not-allowed" : "text-[#bc3243] dark:text-red-400 hover:text-[#a32838]"}`}
                        >
                          Next <ChevronRightIcon />
                        </button>
                      </div>
                    )}

                    {analysisError && (
                      <div className="mt-8 border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-900/20 rounded-xl p-4 flex items-center gap-3 text-red-600 dark:text-red-400 animate-in fade-in slide-in-from-bottom-2 duration-300">
                        <AlertIcon />
                        <span className="text-sm font-semibold">
                          {analysisError}
                        </span>
                      </div>
                    )}

                    {analyzeAllComplete &&
                      !analysisError &&
                      batchSummary.length > 0 && (
                        <div className="mt-8 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden shadow-sm animate-in fade-in slide-in-from-bottom-2 duration-300">
                          <div className="bg-gray-100 dark:bg-gray-800/80 px-4 py-2 border-b border-gray-200 dark:border-gray-700">
                            <h3 className="text-xs font-bold text-gray-700 dark:text-gray-400 tracking-wider uppercase">
                              Summary
                            </h3>
                          </div>
                          <div className="p-4 flex flex-col gap-3 bg-white dark:bg-gray-900">
                            {batchSummary.map((item, idx) => {
                              let bgClass =
                                "bg-gray-50 border-gray-200 text-gray-700 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-300";
                              let dotClass = "bg-gray-400";
                              if (item.type === "danger") {
                                bgClass =
                                  "bg-red-50 border-red-200 text-red-700 dark:bg-red-900/20 dark:border-red-900/50 dark:text-red-400";
                                dotClass = "bg-red-500";
                              } else if (item.type === "caution") {
                                bgClass =
                                  "bg-yellow-50 border-yellow-200 text-yellow-700 dark:bg-yellow-900/20 dark:border-yellow-900/50 dark:text-yellow-400";
                                dotClass = "bg-yellow-500";
                              } else if (item.type === "success") {
                                bgClass =
                                  "bg-green-50 border-green-200 text-green-700 dark:bg-green-900/20 dark:border-green-900/50 dark:text-green-400";
                                dotClass = "bg-green-500";
                              }
                              return (
                                <div
                                  key={idx}
                                  className={`px-4 py-3 rounded-lg border flex items-start sm:items-center gap-3 ${bgClass}`}
                                >
                                  <span
                                    className={`w-2 h-2 rounded-full mt-1.5 sm:mt-0 flex-shrink-0 ${dotClass}`}
                                  ></span>
                                  <div className="flex-1 text-sm leading-relaxed">
                                    <span className="font-bold">
                                      {item.status}
                                    </span>
                                    {item.typeName && (
                                      <span className="font-medium ml-1">
                                        ({item.typeName})
                                      </span>
                                    )}
                                    {item.detail && (
                                      <span className="font-medium ml-1">
                                        ({item.detail})
                                      </span>
                                    )}
                                    <span className="font-bold ml-2">
                                      : Photo{" "}
                                      {item.photos
                                        .map(
                                          (p: {
                                            id: number;
                                            confidence: number;
                                          }) =>
                                            `Photo ${p.id} (${p.confidence}%)`,
                                        )
                                        .join(", ")}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                  </>
                )}

                {currentGridPhotos.length > 0 && (
                  <div className="mt-8 flex justify-center pb-4 pt-4 border-t border-gray-100 dark:border-gray-700/50">
                    {analyzeAllComplete && !analysisError ? (
                      <div className="flex gap-4 w-full max-w-2xl">
                        <button
                          onClick={handleAnalyzeAllClick}
                          className="flex-1 bg-white dark:bg-gray-900 border border-[#bc3243] dark:border-red-900/50 text-[#bc3243] dark:text-red-400 py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
                        >
                          <ScanIcon /> Analyze Again
                        </button>
                        <button
                          onClick={handleApproveAllCurrentView}
                          className="flex-1 bg-[#34d399] hover:bg-[#10b981] text-white py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors shadow-sm"
                        >
                          <CheckIcon /> Approve Current (
                          {currentGridPhotos.length})
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={handleAnalyzeAllClick}
                        className="w-full max-w-2xl bg-[#bc3243] hover:bg-[#a32838] text-white py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                      >
                        <ScanIcon />{" "}
                        {analysisError
                          ? "Try Analyze All Again"
                          : "Analyze All"}
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {selectedUser &&
              viewMode === "detail" &&
              currentPhotoIndex !== null && (
                <div className="flex flex-col p-6 md:p-8">
                  <div className="flex items-start mb-6 gap-4">
                    <div
                      onClick={() => {
                        setViewMode("grid");
                      }}
                      className="mt-1 text-gray-600 dark:text-gray-300 hover:text-black dark:hover:text-gray-100 transition-colors cursor-pointer"
                    >
                      <BackArrowIcon />
                    </div>
                    <div className="flex-1">
                      <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                        {selectedUser.email}
                      </h2>
                      {selectedUser.accountId &&
                        selectedUser.email?.startsWith("Account:") && (
                          <p className="text-[10px] text-amber-500 dark:text-amber-400 mt-0.5">
                            Email not found — account lookup failed
                          </p>
                        )}
                      <span className="inline-block mt-1 px-3 py-0.5 bg-gray-200 dark:bg-gray-800 text-gray-600 dark:text-gray-400 rounded-full text-[10px] font-medium border border-transparent dark:border-gray-700">
                        {selectedUser.tag}
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-gray-600 dark:text-gray-400 mt-1 hidden sm:block">
                      Photo ID: {currentPhotoIndex + 1}
                    </div>
                  </div>

                  <div className="flex items-center justify-center mb-6 relative px-4 sm:px-12 max-w-[600px] mx-auto w-full">
                    <button
                      onClick={handlePrevPhoto}
                      disabled={currentPhotoIndex <= 0}
                      className={`absolute left-0 sm:left-4 p-2 transition-colors ${currentPhotoIndex <= 0 ? "text-gray-300 dark:text-gray-700 cursor-not-allowed" : "text-[#bc3243] dark:text-red-400 hover:text-[#a32838]"}`}
                    >
                      <ChevronLeftIcon />
                    </button>
                    <div className="w-full aspect-[4/3] bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center shadow-inner border border-transparent dark:border-gray-700 overflow-hidden relative">
                      <img
                        src={selectedUser.photos[currentPhotoIndex]}
                        alt={`Contribution Detail`}
                        className={`w-full h-full object-contain ${isAnalyzing ? "opacity-50 blur-sm" : ""}`}
                      />
                    </div>
                    <button
                      onClick={handleNextPhoto}
                      disabled={
                        currentPhotoIndex >= selectedUser.photos.length - 1
                      }
                      className={`absolute right-0 sm:left-auto sm:right-4 p-2 transition-colors ${currentPhotoIndex >= selectedUser.photos.length - 1 ? "text-gray-300 dark:text-gray-700 cursor-not-allowed" : "text-[#bc3243] dark:text-red-400 hover:text-[#a32838]"}`}
                    >
                      <ChevronRightIcon />
                    </button>
                  </div>

                  {selectedConfidence !== null && !analysisError && (
                    <div className="flex justify-center mb-4">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800">
                        <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
                        AI Confidence Score: {selectedConfidence}%
                      </span>
                    </div>
                  )}

                  {analysisError && (
                    <div className="max-w-3xl mx-auto w-full mb-6 border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-900/20 rounded-xl p-4 flex items-center gap-3 text-red-600 dark:text-red-400 animate-in fade-in slide-in-from-bottom-2 duration-300">
                      <AlertIcon />
                      <span className="text-sm font-semibold">
                        {analysisError}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-center gap-4 mb-8 max-w-[500px] mx-auto w-full">
                    <button
                      onClick={handleDeleteSinglePhoto}
                      className="flex-1 border border-[#bc3243] dark:border-red-900/50 text-[#bc3243] dark:text-red-400 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
                    >
                      <TrashIcon /> Delete Photo
                    </button>
                    <button
                      onClick={handleAutoAnalyzeSingle}
                      disabled={isAnalyzing}
                      className={`flex-1 text-white py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${isAnalyzing ? "bg-red-300 dark:bg-red-900/50 cursor-not-allowed" : "bg-[#bc3243] hover:bg-[#a32838]"}`}
                    >
                      <ScanIcon />{" "}
                      {analysisComplete || analysisError
                        ? "Auto Analyze Again"
                        : "Auto Analyze"}
                    </button>
                  </div>

                  <div
                    className={`border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden shadow-sm max-w-3xl mx-auto w-full mb-8 transition-opacity ${isAnalyzing ? "opacity-50 pointer-events-none" : "opacity-100"}`}
                  >
                    <div className="bg-[#bc3243] dark:bg-red-950/80 text-white px-4 py-2 text-sm font-semibold flex justify-between items-center">
                      <span>Classification</span>
                      {selectedConfidence !== null && !analysisError && (
                        <span className="text-xs bg-white/20 px-2 py-0.5 rounded-md font-mono">
                          Confidence: {selectedConfidence}%
                        </span>
                      )}
                    </div>
                    <div className="p-6 bg-white dark:bg-gray-900 flex flex-col gap-4">
                      <div>
                        <label className="text-[11px] uppercase text-gray-500 dark:text-gray-400 font-semibold mb-1 block tracking-wider">
                          Hazard Type
                        </label>
                        <select
                          value={selectedHazardType}
                          onChange={handleHazardTypeChange}
                          disabled={!analysisComplete || !!analysisError}
                          className={`w-full border border-gray-300 dark:border-gray-700 rounded-lg px-4 py-2.5 text-sm outline-none focus:border-[#bc3243] dark:focus:border-red-500 appearance-none bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-100 ${!analysisComplete || analysisError ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
                        >
                          <option value="" disabled>
                            Select Hazard Type
                          </option>
                          {Object.keys(CLASSIFICATION_DATA).map((type) => (
                            <option key={type} value={type}>
                              {type}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-[11px] uppercase text-gray-500 dark:text-gray-400 font-semibold mb-1 block tracking-wider">
                          Hazard Condition
                        </label>
                        <select
                          value={selectedCondition}
                          onChange={handleConditionChange}
                          disabled={
                            !analysisComplete ||
                            !!analysisError ||
                            !selectedHazardType
                          }
                          className={`w-full border border-gray-300 dark:border-gray-700 rounded-lg px-4 py-2.5 text-sm outline-none focus:border-[#bc3243] dark:focus:border-red-500 appearance-none bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-100 ${!analysisComplete || analysisError || !selectedHazardType ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
                        >
                          <option value="" disabled>
                            Select Condition
                          </option>
                          {Object.keys(
                            CLASSIFICATION_DATA[selectedHazardType] || {},
                          ).map((cond) => (
                            <option key={cond} value={cond}>
                              {cond}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-[11px] uppercase text-gray-500 dark:text-gray-400 font-semibold mb-1 block tracking-wider">
                          Hazard Classification
                        </label>
                        <select
                          value={selectedClassification}
                          onChange={(e) =>
                            setSelectedClassification(e.target.value)
                          }
                          disabled={
                            !analysisComplete ||
                            !!analysisError ||
                            !selectedCondition ||
                            (
                              CLASSIFICATION_DATA[selectedHazardType]?.[
                                selectedCondition
                              ] || []
                            ).length === 0
                          }
                          className={`w-full border border-gray-300 dark:border-gray-700 rounded-lg px-4 py-2.5 text-sm outline-none focus:border-[#bc3243] dark:focus:border-red-500 appearance-none bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-100 ${
                            !analysisComplete ||
                            !!analysisError ||
                            !selectedCondition ||
                            (
                              CLASSIFICATION_DATA[selectedHazardType]?.[
                                selectedCondition
                              ] || []
                            ).length === 0
                              ? "opacity-50 cursor-not-allowed"
                              : "cursor-pointer"
                          }`}
                        >
                          <option value="" disabled>
                            Select Classification
                          </option>
                          {(
                            CLASSIFICATION_DATA[selectedHazardType]?.[
                              selectedCondition
                            ] || []
                          ).length > 0 ? (
                            (
                              CLASSIFICATION_DATA[selectedHazardType]?.[
                                selectedCondition
                              ] || []
                            ).map((cls) => (
                              <option key={cls} value={cls}>
                                {cls}
                              </option>
                            ))
                          ) : (
                            <option value="">None / Not Applicable</option>
                          )}
                        </select>
                      </div>

                      {analysisComplete && !analysisError && (
                        <button
                          onClick={handleApproveSinglePhoto}
                          disabled={isApprovingPhoto}
                          className={`w-full py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors mt-2 shadow-sm ${
                            isApprovingPhoto
                              ? "bg-gray-300 dark:bg-gray-700 text-gray-500 dark:text-gray-400 cursor-not-allowed"
                              : "bg-[#34d399] hover:bg-[#10b981] text-white"
                          }`}
                        >
                          <CheckIcon /> Approve Photo
                        </button>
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
