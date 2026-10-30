"use client";

import { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import LoadingRestrict from "../../components/LoadingRestrict";
import LoadingArchive from "../../components/LoadingArchive";
import AdminSessionGuard from "@/components/AdminSessionGuard";
import { io } from "socket.io-client";

// ── Constants ──────────────────────────────────────────────────────────────
const API_URL = "https://mrkbcn04-anchorai-backend.hf.space";
const HF_API_TOKEN = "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";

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
  ArrowLeft: () => (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-5 h-5"
    >
      <path d="M15 10H5M5 10L10 5M5 10L10 15" />
    </svg>
  ),
  ChevronLeft: () => (
    <svg viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
      <path
        fillRule="evenodd"
        d="M12.707 5.293a1 1 0 0 1 0 1.414L9.414 10l3.293 3.293a1 1 0 0 1-1.414 1.414l-4-4a1 1 0 0 1 0-1.414l4-4a1 1 0 0 1 1.414 0z"
        clipRule="evenodd"
      />
    </svg>
  ),
  ChevronRight: () => (
    <svg viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
      <path
        fillRule="evenodd"
        d="M7.293 14.707a1 1 0 0 1 0-1.414L10.586 10 7.293 6.707a1 1 0 0 1 1.414-1.414l4 4a1 1 0 0 1 0 1.414l-4 4a1 1 0 0 1-1.414 0z"
        clipRule="evenodd"
      />
    </svg>
  ),
  TriangleDown: ({ className }: { className?: string }) => (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={`w-3.5 h-3.5 pointer-events-none ${className || ""}`}
    >
      <path d="M7 10l5 5 5-5z" />
    </svg>
  ),
  Restrict: () => (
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
      <line x1="4.93" y1="4.93" x2="19.07" y2="19.07"></line>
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
  AlertCircle: () => (
    <svg
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
      className="w-12 h-12 text-[#c83b4c] mx-auto mb-4"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  ),
  Spinner: () => (
    <svg
      className="animate-spin w-5 h-5 text-[#c83b4c] mx-auto mt-4"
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
};

function ClientPortal({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return createPortal(children, document.body);
}

function StatusBadge({ status }: { status: string }) {
  let colorClasses =
    "bg-gray-100 text-gray-600 border-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600";
  if (status === "Active")
    colorClasses =
      "bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-700/50";
  else if (status === "Inactive")
    colorClasses =
      "bg-gray-100 text-gray-600 border-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600";
  else if (status === "Restricted")
    colorClasses =
      "bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400 dark:border-yellow-700/50";
  else if (status === "Archived")
    colorClasses =
      "bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-700/50";
  return (
    <span
      className={`px-2.5 py-1 rounded-full text-[9px] lg:text-[10px] font-bold uppercase tracking-wider inline-flex items-center justify-center border ${colorClasses}`}
    >
      {status}
    </span>
  );
}

function ActionModal({
  isOpen,
  type,
  userEmail,
  onConfirm,
  onCancel,
}: {
  isOpen: boolean;
  type: "restrict" | "archive" | "lift" | null;
  userEmail?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!isOpen || !type) return null;
  const titles = {
    restrict: "Restrict User",
    archive: "Archive User",
    lift: "Lift Restriction",
  };
  const messages = {
    restrict: "restrict",
    archive: "archive",
    lift: "lift the restriction for",
  };
  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/20 backdrop-blur-sm animate-in fade-in duration-200 p-4">
      <div className="bg-white dark:bg-gray-900 rounded-2xl p-8 w-[400px] shadow-2xl text-center animate-in zoom-in-95 duration-200">
        <Icons.AlertCircle />
        <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-2">
          {titles[type]}
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-8 leading-relaxed">
          Are you sure you want to {messages[type]}{" "}
          <strong className="text-gray-800 dark:text-gray-100 break-all">
            {userEmail}
          </strong>
          ?
        </p>
        <div className="flex gap-3 w-full">
          <button
            onClick={onCancel}
            className="flex-1 py-3 rounded-xl border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 font-bold hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-3 rounded-xl bg-[#c83b4c] text-white font-bold hover:bg-red-700 transition-colors"
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
}

const ITEMS_PER_PAGE = 7;
type ColType = "text" | "date" | "status" | "number" | "none";
const HEADERS_OVERVIEW = [
  { l: "Barangay", k: "name", t: "text" as ColType },
  { l: "Number of Users", k: "users", t: "number" as ColType },
  { l: "Total Percentage", k: "rawPct", t: "none" as ColType },
];
const HEADERS_USERS = [
  { l: "Email Address", k: "email", t: "text" as ColType },
  { l: "First Name", k: "firstName", t: "text" as ColType },
  { l: "Middle Name", k: "middleName", t: "text" as ColType },
  { l: "Last Name", k: "lastName", t: "text" as ColType },
  { l: "Birthdate", k: "birthdate", t: "date" as ColType },
  { l: "Account Status", k: "status", t: "status" as ColType },
  { l: "Last Active Session", k: "lastActive", t: "date" as ColType },
  { l: "Created At", k: "createdAt", t: "date" as ColType },
];

const theadClass = "bg-[#f8c8cb] dark:bg-red-950/60 sticky top-0 z-10";
const tdClass =
  "px-5 py-4 text-[11px] font-medium text-gray-600 dark:text-gray-300";
const evenRow = "bg-white dark:bg-gray-900";
const oddRow = "bg-gray-50 dark:bg-gray-800/50";
const hoverRow = "bg-red-50 dark:bg-red-900/20";
const emptyTd =
  "px-6 py-12 text-center text-sm font-medium text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800";
const thClass =
  "px-6 py-3 text-[11px] uppercase tracking-wider font-bold text-gray-800 dark:text-gray-200";

function DonutChart({
  data,
  activeIndex,
  hoveredLabel,
  setHoveredLabel,
  totalUsers,
}: {
  data: any[];
  activeIndex: number;
  hoveredLabel: string | null;
  setHoveredLabel: (l: string | null) => void;
  totalUsers: number;
}) {
  const cx = 150,
    cy = 150,
    r = 120,
    inner = 75;
  let angle = -90;
  const totalDisplayedUsers = data.reduce((s, d) => s + d.users, 0);
  const slices = data.map((seg) => {
    let sweep =
      totalDisplayedUsers > 0 ? (seg.users / totalDisplayedUsers) * 360 : 0;
    if (sweep >= 360) sweep = 359.99;
    const a1 = (angle * Math.PI) / 180,
      a2 = ((angle + sweep) * Math.PI) / 180;
    const x1o = cx + r * Math.cos(a1),
      y1o = cy + r * Math.sin(a1),
      x2o = cx + r * Math.cos(a2),
      y2o = cy + r * Math.sin(a2);
    const x1i = cx + inner * Math.cos(a1),
      y1i = cy + inner * Math.sin(a1),
      x2i = cx + inner * Math.cos(a2),
      y2i = cy + inner * Math.sin(a2);
    const lg = sweep > 180 ? 1 : 0;
    const d = [
      `M ${x1o} ${y1o}`,
      `A ${r} ${r} 0 ${lg} 1 ${x2o} ${y2o}`,
      `L ${x2i} ${y2i}`,
      `A ${inner} ${inner} 0 ${lg} 0 ${x1i} ${y1i}`,
      "Z",
    ].join(" ");
    const midAngle = ((angle + sweep / 2) * Math.PI) / 180;
    const isHovered = hoveredLabel === seg.name,
      isActive = activeIndex > 0 && data[activeIndex - 1]?.name === seg.name;
    const shouldUplift = isHovered || isActive;
    const tx = shouldUplift ? Math.cos(midAngle) * 10 : 0,
      ty = shouldUplift ? Math.sin(midAngle) * 10 : 0;
    const lr = inner + (r - inner) * 0.55,
      lx = cx + lr * Math.cos(midAngle),
      ly = cy + lr * Math.sin(midAngle);
    angle += sweep;
    return { ...seg, d, lx, ly, sweep, tx, ty, shouldUplift };
  });

  let centerTitle = "0%",
    centerSubtitle = `${totalUsers} Users`,
    centerTop = "";
  if (totalUsers > 0) {
    centerTitle = "100%";
    if (hoveredLabel) {
      const activeSeg = data.find((s) => s.name === hoveredLabel);
      if (activeSeg) {
        centerTitle = activeSeg.pct;
        centerSubtitle = `${activeSeg.users} Users`;
        centerTop = activeSeg.name;
      }
    } else if (data.length === 1) {
      centerTitle = data[0].pct;
      centerSubtitle = `${data[0].users} Users`;
      centerTop = data[0].name;
    } else if (activeIndex > 0 && data[activeIndex - 1]) {
      const m = data[activeIndex - 1];
      centerTitle = m.pct;
      centerSubtitle = `${m.users} Users`;
      centerTop = m.name;
    }
  }

  return (
    <div className="relative flex justify-center items-center w-full max-w-[240px] mx-auto">
      <svg
        viewBox="0 0 300 300"
        className="w-full h-full drop-shadow-sm overflow-visible"
      >
        {slices.map((s, i) => (
          <path
            key={i}
            d={s.d}
            fill={s.color}
            stroke="currentColor"
            strokeWidth="2"
            className="cursor-pointer outline-none stroke-white dark:stroke-gray-900"
            onMouseEnter={() => setHoveredLabel(s.name)}
            onMouseLeave={() => setHoveredLabel(null)}
            style={{
              transform: `translate(${s.tx}px, ${s.ty}px)`,
              transition:
                "transform 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)",
            }}
          />
        ))}
        {slices.map((s, i) =>
          s.sweep > 15 ? (
            <text
              key={`lbl-${i}`}
              x={s.lx}
              y={s.ly}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize="12"
              fontWeight="700"
              fill="white"
              className="pointer-events-none"
              style={{
                transform: `translate(${s.tx}px, ${s.ty}px)`,
                transition:
                  "transform 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)",
              }}
            >
              {Math.round((s.users / totalDisplayedUsers) * 100)}%
            </text>
          ) : null,
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none mt-1">
        {centerTop && (
          <span className="text-[10px] font-bold text-gray-400 dark:text-gray-500 mb-1 tracking-wide">
            {centerTop}
          </span>
        )}
        <span className="text-3xl font-bold text-gray-800 dark:text-gray-100 transition-all duration-300">
          {centerTitle}
        </span>
        <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 transition-all duration-300">
          {centerSubtitle}
        </span>
      </div>
    </div>
  );
}

function DemographicsOverview({
  onViewUsers,
  barangays,
  totalUsers,
  isLoading,
}: {
  onViewUsers: (b: string) => void;
  barangays: any[];
  totalUsers: number;
  isLoading: boolean;
}) {
  const [searchQuery, setSearchQuery] = useState(""),
    [currentPage, setCurrentPage] = useState(1),
    [hoveredRow, setHoveredRow] = useState<string | null>(null);
  const [activeDemoIndex, setActiveDemoIndex] = useState(0),
    [hoveredDemoSegment, setHoveredDemoSegment] = useState<string | null>(null);
  const [sortConfig, setSortConfig] = useState<{
    key: string;
    direction: "asc" | "desc";
  }>({ key: "users", direction: "desc" });
  const [activeSortMenu, setActiveSortMenu] = useState<string | null>(null);

  const applySort = (data: any[]) =>
    [...data].sort((a, b) => {
      let valA = a[sortConfig.key],
        valB = b[sortConfig.key];
      if (sortConfig.key === "status") {
        if (sortConfig.direction === "asc") {
          const orderAsc = {
            Inactive: 1,
            Active: 2,
            Restricted: 3,
            Archived: 4,
          };
          return (
            (orderAsc[valA as keyof typeof orderAsc] || 5) -
            (orderAsc[valB as keyof typeof orderAsc] || 5)
          );
        } else {
          const orderDesc = {
            Active: 1,
            Inactive: 2,
            Restricted: 3,
            Archived: 4,
          };
          return (
            (orderDesc[valA as keyof typeof orderDesc] || 5) -
            (orderDesc[valB as keyof typeof orderDesc] || 5)
          );
        }
      }
      if (["createdAt", "birthdate", "archivedOn"].includes(sortConfig.key)) {
        valA = new Date(valA || 0).getTime();
        valB = new Date(valB || 0).getTime();
        return sortConfig.direction === "asc" ? valA - valB : valB - valA;
      }
      valA = (valA || "").toString().toLowerCase();
      valB = (valB || "").toString().toLowerCase();
      if (valA < valB) return sortConfig.direction === "asc" ? -1 : 1;
      if (valA > valB) return sortConfig.direction === "asc" ? 1 : -1;
      return 0;
    });

  const handleSortClick = (key: string, direction: "asc" | "desc") => {
    setSortConfig({ key, direction });
    setActiveSortMenu(null);
    setCurrentPage(1);
    setActiveDemoIndex(0);
  };

  const renderHeaderCell = (label: string, key: string, type: ColType) => {
    if (type === "none")
      return (
        <th
          key={key}
          className={`${thClass} ${key === "name" ? "text-left" : "text-center"}`}
        >
          {label}
        </th>
      );
    const isOpen = activeSortMenu === key,
      isActiveSort = sortConfig.key === key;
    return (
      <th
        key={key}
        className={`${thClass} relative cursor-pointer group select-none hover:bg-black/5 dark:hover:bg-white/5 transition-colors ${key === "name" ? "text-left" : "text-center"}`}
        onClick={(e) => {
          e.stopPropagation();
          setActiveSortMenu(isOpen ? null : key);
        }}
      >
        <div
          className={`flex items-center gap-1.5 ${key === "name" ? "justify-start" : "justify-center"}`}
        >
          {label}
          <Icons.TriangleDown
            className={`transition-transform duration-200 ${isActiveSort ? "text-[#c83b4c] opacity-100" : "text-gray-400 opacity-0 group-hover:opacity-100"} ${sortConfig.direction === "asc" && isActiveSort ? "rotate-180" : ""}`}
          />
        </div>
        {isOpen && (
          <>
            <div
              className="fixed inset-0 z-40 cursor-default"
              onClick={(e) => {
                e.stopPropagation();
                setActiveSortMenu(null);
              }}
            />
            <div
              className={`absolute top-full mt-1 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-600 py-1.5 z-50 min-w-[150px] flex flex-col animate-in fade-in zoom-in-95 duration-150 cursor-default normal-case tracking-normal ${key === "name" ? "left-5" : "left-1/2 -translate-x-1/2"}`}
              onClick={(e) => e.stopPropagation()}
            >
              {type === "text" && (
                <>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSortClick(key, "asc");
                    }}
                    className={`text-left px-4 py-2.5 text-[11px] font-bold transition-colors ${isActiveSort && sortConfig.direction === "asc" ? "bg-red-50 dark:bg-red-900/20 text-[#c83b4c]" : "text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700"}`}
                  >
                    A - Z
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSortClick(key, "desc");
                    }}
                    className={`text-left px-4 py-2.5 text-[11px] font-bold transition-colors ${isActiveSort && sortConfig.direction === "desc" ? "bg-red-50 dark:bg-red-900/20 text-[#c83b4c]" : "text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700"}`}
                  >
                    Z - A
                  </button>
                </>
              )}
              {type === "number" && (
                <>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSortClick(key, "desc");
                    }}
                    className={`text-left px-4 py-2.5 text-[11px] font-bold transition-colors ${isActiveSort && sortConfig.direction === "desc" ? "bg-red-50 dark:bg-red-900/20 text-[#c83b4c]" : "text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700"}`}
                  >
                    Highest to Lowest
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSortClick(key, "asc");
                    }}
                    className={`text-left px-4 py-2.5 text-[11px] font-bold transition-colors ${isActiveSort && sortConfig.direction === "asc" ? "bg-red-50 dark:bg-red-900/20 text-[#c83b4c]" : "text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700"}`}
                  >
                    Lowest to Highest
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </th>
    );
  };

  const filteredBarangays = barangays.filter((b) =>
    b.name.toLowerCase().includes(searchQuery.toLowerCase()),
  );
  const chartData =
    filteredBarangays.length > 0 ? filteredBarangays : barangays;
  const sortedBarangays = applySort([...filteredBarangays]);
  const totalPages = Math.ceil(sortedBarangays.length / ITEMS_PER_PAGE);
  const paginatedBarangays = sortedBarangays.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE,
  );
  useEffect(() => {
    setCurrentPage(1);
    setActiveDemoIndex(0);
  }, [searchQuery]);

  const pageNumBtn = (active: boolean) =>
    `w-6 h-6 rounded text-[11px] font-bold transition-colors ${active ? "bg-[#c83b4c] text-white shadow-sm" : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"}`;

  return (
    <>
      <div className="relative w-full flex-shrink-0">
        <span className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none">
          <Icons.Search />
        </span>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search Barangay"
          className="w-full pl-11 pr-4 py-3.5 text-sm border border-gray-100 dark:border-gray-700 rounded-2xl focus:outline-none focus:border-[#c83b4c] focus:ring-1 focus:ring-[#c83b4c] bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 shadow-sm"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-stretch pb-8">
        {/* Left: Donut Card */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col items-center p-6 gap-6 h-full justify-between">
          <h1 className="text-xl font-bold text-gray-800 dark:text-gray-100 self-start w-full">
            San Jose Del Monte, Bulacan
          </h1>
          <div className="flex items-center justify-between w-full flex-shrink-0">
            <button
              onClick={() =>
                setActiveDemoIndex((p) => (p === 0 ? chartData.length : p - 1))
              }
              className="text-red-400 hover:text-red-600 transition-colors p-2"
            >
              <Icons.ChevronLeft />
            </button>
            <div className="flex flex-col items-center">
              {isLoading ? (
                <div className="w-[240px] h-[240px] rounded-full border-[30px] border-gray-100 dark:border-gray-800 animate-pulse mx-auto"></div>
              ) : (
                <DonutChart
                  data={chartData}
                  activeIndex={activeDemoIndex}
                  hoveredLabel={hoveredDemoSegment || hoveredRow}
                  setHoveredLabel={setHoveredDemoSegment}
                  totalUsers={totalUsers}
                />
              )}
              <p className="text-sm font-bold text-gray-500 dark:text-gray-400 mt-6">
                Overall Population
              </p>
            </div>
            <button
              onClick={() =>
                setActiveDemoIndex((p) => (p === chartData.length ? 0 : p + 1))
              }
              className="text-red-400 hover:text-red-600 transition-colors p-2"
            >
              <Icons.ChevronRight />
            </button>
          </div>

          <div className="flex flex-col w-full flex-1">
            <h3 className="text-base font-bold text-gray-600 dark:text-gray-300 mb-4 text-center">
              Barangay
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-3 justify-center mx-auto w-full px-4">
              {isLoading ? (
                <div className="flex gap-2 flex-wrap justify-center w-full animate-pulse col-span-full">
                  <div className="w-16 h-3 bg-gray-200 dark:bg-gray-800 rounded"></div>
                  <div className="w-12 h-3 bg-gray-200 dark:bg-gray-800 rounded"></div>
                  <div className="w-20 h-3 bg-gray-200 dark:bg-gray-800 rounded"></div>
                  <div className="w-14 h-3 bg-gray-200 dark:bg-gray-800 rounded"></div>
                </div>
              ) : (
                chartData.map((b) => (
                  <div
                    key={b.name}
                    className="flex items-center gap-2 cursor-pointer"
                    onMouseEnter={() => setHoveredDemoSegment(b.name)}
                    onMouseLeave={() => setHoveredDemoSegment(null)}
                  >
                    <span
                      className="inline-block w-3.5 h-3.5 rounded-full flex-shrink-0 transition-transform duration-200"
                      style={{
                        backgroundColor: b.color,
                        transform:
                          hoveredDemoSegment === b.name || hoveredRow === b.name
                            ? "scale(1.3)"
                            : "scale(1)",
                      }}
                    />
                    <span
                      className={`text-xs transition-colors duration-200 ${hoveredDemoSegment === b.name || hoveredRow === b.name ? "text-gray-900 dark:text-gray-50 font-bold" : "text-gray-600 dark:text-gray-400"}`}
                    >
                      {b.name}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="flex items-center justify-between w-full mt-auto pt-4 border-t border-gray-50 dark:border-gray-700/50">
            <div className="flex gap-1.5">
              {!isLoading &&
                Array.from({ length: chartData.length + 1 }).map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveDemoIndex(i)}
                    className={`inline-block rounded-full transition-all duration-300 ${i === activeDemoIndex ? "w-2 h-2 bg-red-400" : "w-1.5 h-1.5 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600"}`}
                  />
                ))}
            </div>
          </div>
        </div>

        {/* Right: Table Card */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col justify-between h-full">
          <div className="flex-1 flex flex-col">
            <div className="overflow-x-auto custom-scrollbar table-scrollbar bg-white dark:bg-gray-900 rounded-xl flex-1">
              <table className="w-full text-left border-collapse min-w-full">
                <thead className={theadClass}>
                  <tr>
                    {HEADERS_OVERVIEW.map((h) =>
                      renderHeaderCell(h.l, h.k, h.t),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <>
                      {[1, 2, 3, 4, 5, 6, 7].map((i) => (
                        <tr
                          key={i}
                          className="border-b border-gray-100 dark:border-gray-700/50 animate-pulse"
                        >
                          <td className="px-6 py-4">
                            <div className="h-4 w-3/4 bg-gray-200 dark:bg-gray-800 rounded"></div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="h-4 w-1/2 bg-gray-200 dark:bg-gray-800 rounded mx-auto"></div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="h-4 w-1/2 bg-gray-200 dark:bg-gray-800 rounded mx-auto"></div>
                          </td>
                        </tr>
                      ))}
                    </>
                  ) : paginatedBarangays.length === 0 ? (
                    <tr>
                      <td colSpan={3} className={emptyTd}>
                        No result found
                      </td>
                    </tr>
                  ) : (
                    paginatedBarangays.map((row) => (
                      <tr
                        key={row.id}
                        onClick={() => onViewUsers(row.name)}
                        onMouseEnter={() => setHoveredRow(row.name)}
                        onMouseLeave={() => setHoveredRow(null)}
                        className={`border-b border-gray-100 dark:border-gray-700/50 transition-colors cursor-pointer ${hoveredRow === row.name ? hoverRow : row.id % 2 === 0 ? oddRow : evenRow}`}
                      >
                        <td className="px-6 py-4 text-xs text-gray-700 dark:text-gray-200 font-bold">
                          {row.name}
                        </td>
                        <td className="px-6 py-4 text-xs text-gray-600 dark:text-gray-300 text-center">
                          {row.users}
                        </td>
                        <td className="px-6 py-4 text-xs text-gray-600 dark:text-gray-300 text-center font-bold text-[#c83b4c]">
                          {row.pct}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {!isLoading && totalPages > 0 && (
            <div className="flex items-center justify-center gap-2 pt-4 flex-shrink-0 border-t border-gray-50 dark:border-gray-700/50 mt-auto">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="text-[11px] font-bold text-[#c83b4c] disabled:opacity-40 transition-opacity"
              >
                &larr; Previous
              </button>
              <div className="flex gap-1 mx-2">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (page) => (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={pageNumBtn(page === currentPage)}
                    >
                      {page}
                    </button>
                  ),
                )}
              </div>
              <button
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={currentPage === totalPages}
                className="text-[11px] font-bold text-[#c83b4c] disabled:opacity-40 transition-opacity"
              >
                Next &rarr;
              </button>
              {(sortConfig.key !== "users" ||
                sortConfig.direction !== "desc") && (
                <button
                  onClick={() => handleSortClick("users", "desc")}
                  className="text-[11px] font-bold text-[#c83b4c] ml-4 hover:underline"
                >
                  Restore Default
                </button>
              )}
              {searchQuery !== "" && (
                <button
                  onClick={() => {
                    setSearchQuery("");
                    setCurrentPage(1);
                  }}
                  className="text-[11px] font-bold text-[#c83b4c] ml-4 hover:underline"
                >
                  Show all
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function BarangayUsersView({
  barangay,
  onBack,
  sharedUsers,
  setAllUsers,
  setRestrictedUsers,
  setArchivedUsers,
}: {
  barangay: string;
  onBack: () => void;
  sharedUsers: any[];
  setAllUsers: React.Dispatch<React.SetStateAction<any[]>>;
  setRestrictedUsers: React.Dispatch<React.SetStateAction<any[]>>;
  setArchivedUsers: React.Dispatch<React.SetStateAction<any[]>>;
}) {
  const [searchQuery, setSearchQuery] = useState(""),
    [currentPage, setCurrentPage] = useState(1);
  const [activeSortMenu, setActiveSortMenu] = useState<string | null>(null);
  const [sortConfig, setSortConfig] = useState<{
    key: string;
    direction: "asc" | "desc";
  }>({ key: "createdAt", direction: "desc" });
  const [actionMenuState, setActionMenuState] = useState<{
    id: string;
    x: number;
    y: number;
    row: any;
  } | null>(null);
  const [hoveredRowId, setHoveredRowId] = useState<string | null>(null);
  const [modal, setModal] = useState<{
    isOpen: boolean;
    type: "restrict" | "archive" | "lift" | null;
    user: any | null;
  }>({ isOpen: false, type: null, user: null });
  const [isRestricting, setIsRestricting] = useState(false),
    [isArchiving, setIsArchiving] = useState(false);

  const usersData = sharedUsers.filter((u) => u.barangay === barangay);
  const closeModal = () => setModal({ isOpen: false, type: null, user: null });
  const openModal = (
    type: "restrict" | "archive" | "lift",
    user: any,
    e?: React.MouseEvent,
  ) => {
    if (e) e.stopPropagation();
    setModal({ isOpen: true, type, user });
    setActionMenuState(null);
  };

  const handleConfirmAction = async () => {
    if (!modal.user || !modal.type) return;
    const targetId = modal.user.id;

    if (modal.type === "restrict") {
      setModal((prev) => ({ ...prev, isOpen: false }));
      setIsRestricting(true);
      setAllUsers((prev) => prev.filter((u) => u.id !== targetId));
      setRestrictedUsers((prev) => [
        {
          ...modal.user,
          status: "Restricted",
          lastActive: "Restricted",
          reason: "Restricted by admin",
        },
        ...prev,
      ]);
      try {
        await fetch(`${API_URL}/api/admin/users/${targetId}/restrict`, {
          method: "POST",
          headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
        });
      } catch (e) {}
      setIsRestricting(false);
      setModal({ isOpen: false, type: null, user: null });
    } else if (modal.type === "archive") {
      setModal((prev) => ({ ...prev, isOpen: false }));
      setIsArchiving(true);
      setAllUsers((prev) => prev.filter((u) => u.id !== targetId));
      setRestrictedUsers((prev) => prev.filter((u) => u.id !== targetId));
      setArchivedUsers((prev) => [
        {
          ...modal.user,
          status: "Archived",
          lastActive: "Archived",
          archivedOn: new Date().toLocaleDateString(),
        },
        ...prev,
      ]);
      try {
        await fetch(`${API_URL}/api/admin/users/${targetId}/archive`, {
          method: "POST",
          headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
        });
      } catch (e) {}
      setIsArchiving(false);
      setModal({ isOpen: false, type: null, user: null });
    }
  };

  const handleSortClick = (key: string, direction: "asc" | "desc") => {
    setSortConfig({ key, direction });
    setActiveSortMenu(null);
    setCurrentPage(1);
  };
  const applySort = (data: any[]) =>
    [...data].sort((a, b) => {
      let valA = a[sortConfig.key],
        valB = b[sortConfig.key];
      if (sortConfig.key === "status") {
        const sA = String(valA || "")
          .toLowerCase()
          .trim();
        const sB = String(valB || "")
          .toLowerCase()
          .trim();
        if (sortConfig.direction === "asc") {
          const orderAsc: Record<string, number> = {
            active: 1,
            inactive: 2,
            restricted: 3,
            archived: 4,
          };
          return (orderAsc[sA] || 5) - (orderAsc[sB] || 5);
        } else {
          const orderDesc: Record<string, number> = {
            inactive: 1,
            active: 2,
            restricted: 3,
            archived: 4,
          };
          return (orderDesc[sA] || 5) - (orderDesc[sB] || 5);
        }
      }
      if (["createdAt", "birthdate", "archivedOn"].includes(sortConfig.key)) {
        valA = new Date(valA || 0).getTime();
        valB = new Date(valB || 0).getTime();
        return sortConfig.direction === "asc" ? valA - valB : valB - valA;
      }
      valA = (valA || "").toString().toLowerCase();
      valB = (valB || "").toString().toLowerCase();
      if (valA < valB) return sortConfig.direction === "asc" ? -1 : 1;
      if (valA > valB) return sortConfig.direction === "asc" ? 1 : -1;
      return 0;
    });

  let filteredUsers = applySort(
    usersData.filter(
      (u) =>
        u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.lastName.toLowerCase().includes(searchQuery.toLowerCase()),
    ),
  );
  const totalPages = Math.ceil(filteredUsers.length / ITEMS_PER_PAGE);
  const paginatedUsers = filteredUsers.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE,
  );
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  const pageNumBtn = (active: boolean) =>
    `w-6 h-6 rounded text-[11px] font-bold transition-colors ${active ? "bg-[#c83b4c] text-white shadow-sm" : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"}`;

  const renderHeaderCell = (label: string, key: string, type: ColType) => {
    if (type === "none")
      return (
        <th
          key={key}
          className="px-4 py-3 text-[11px] uppercase tracking-wider font-bold text-gray-800 dark:text-gray-200 whitespace-nowrap text-center"
        >
          {label}
        </th>
      );
    const isOpen = activeSortMenu === key,
      isActiveSort = sortConfig.key === key;
    return (
      <th
        key={key}
        className="px-4 py-3 text-[11px] uppercase tracking-wider font-bold text-gray-800 dark:text-gray-200 whitespace-nowrap relative cursor-pointer group select-none hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
        onClick={(e) => {
          e.stopPropagation();
          setActiveSortMenu(isOpen ? null : key);
        }}
      >
        <div className="flex items-center gap-1.5">
          {label}
          <Icons.TriangleDown
            className={`transition-transform duration-200 ${isActiveSort ? "text-[#c83b4c] opacity-100" : "text-gray-400 opacity-0 group-hover:opacity-100"} ${sortConfig.direction === "asc" && isActiveSort ? "rotate-180" : ""}`}
          />
        </div>
        {isOpen && (
          <>
            <div
              className="fixed inset-0 z-40 cursor-default"
              onClick={(e) => {
                e.stopPropagation();
                setActiveSortMenu(null);
              }}
            />
            <div
              className="absolute top-full left-5 mt-1 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-600 py-1.5 z-50 min-w-[150px] flex flex-col animate-in fade-in zoom-in-95 duration-150 cursor-default normal-case tracking-normal"
              onClick={(e) => e.stopPropagation()}
            >
              {type === "text" && (
                <>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSortClick(key, "asc");
                    }}
                    className={`text-left px-4 py-2.5 text-[11px] font-bold transition-colors ${isActiveSort && sortConfig.direction === "asc" ? "bg-red-50 dark:bg-red-900/20 text-[#c83b4c]" : "text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700"}`}
                  >
                    A - Z
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSortClick(key, "desc");
                    }}
                    className={`text-left px-4 py-2.5 text-[11px] font-bold transition-colors ${isActiveSort && sortConfig.direction === "desc" ? "bg-red-50 dark:bg-red-900/20 text-[#c83b4c]" : "text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700"}`}
                  >
                    Z - A
                  </button>
                </>
              )}
              {type === "date" && (
                <>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSortClick(key, "desc");
                    }}
                    className={`text-left px-4 py-2.5 text-[11px] font-bold transition-colors ${isActiveSort && sortConfig.direction === "desc" ? "bg-red-50 dark:bg-red-900/20 text-[#c83b4c]" : "text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700"}`}
                  >
                    Newest to Oldest
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSortClick(key, "asc");
                    }}
                    className={`text-left px-4 py-2.5 text-[11px] font-bold transition-colors ${isActiveSort && sortConfig.direction === "asc" ? "bg-red-50 dark:bg-red-900/20 text-[#c83b4c]" : "text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700"}`}
                  >
                    Oldest to Newest
                  </button>
                </>
              )}
              {type === "status" && (
                <>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSortClick(key, "asc");
                    }}
                    className={`text-left px-4 py-2.5 text-[11px] font-bold transition-colors ${isActiveSort && sortConfig.direction === "asc" ? "bg-red-50 dark:bg-red-900/20 text-[#c83b4c]" : "text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700"}`}
                  >
                    Active - Inactive
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSortClick(key, "desc");
                    }}
                    className={`text-left px-4 py-2.5 text-[11px] font-bold transition-colors ${isActiveSort && sortConfig.direction === "desc" ? "bg-red-50 dark:bg-red-900/20 text-[#c83b4c]" : "text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700"}`}
                  >
                    Inactive - Active
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </th>
    );
  };

  return (
    <>
      <ActionModal
        isOpen={modal.isOpen}
        type={modal.type}
        userEmail={modal.user?.email}
        onConfirm={handleConfirmAction}
        onCancel={closeModal}
      />
      {actionMenuState && (
        <ClientPortal>
          <div
            className="fixed inset-0 z-[100] cursor-default"
            onMouseDown={(e) => {
              e.stopPropagation();
              setActionMenuState(null);
            }}
          />
          <div
            className="fixed z-[110] bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-600 py-1 flex flex-col animate-in fade-in zoom-in-95 duration-150 cursor-default min-w-[150px]"
            style={{ top: actionMenuState.y, left: actionMenuState.x }}
          >
            <button
              onClick={(e) => {
                e.stopPropagation();
                setActionMenuState(null);
                openModal("restrict", actionMenuState.row, e);
              }}
              className="flex items-center gap-2 w-full px-4 py-2.5 text-[11px] font-bold text-gray-700 dark:text-gray-200 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-[#c83b4c] transition-colors"
            >
              <Icons.Restrict /> Restrict User
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setActionMenuState(null);
                openModal("archive", actionMenuState.row, e);
              }}
              className="flex items-center gap-2 w-full px-4 py-2.5 text-[11px] font-bold text-gray-700 dark:text-gray-200 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-[#c83b4c] transition-colors"
            >
              <Icons.Archive /> Archive User
            </button>
          </div>
        </ClientPortal>
      )}
      <div className="relative w-full flex-shrink-0">
        <span className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none">
          <Icons.Search />
        </span>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search User"
          className="w-full pl-11 pr-4 py-3.5 text-sm border border-gray-100 dark:border-gray-700 rounded-2xl focus:outline-none focus:border-[#c83b4c] focus:ring-1 focus:ring-[#c83b4c] bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 shadow-sm"
        />
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col pb-6 relative">
        <div className="flex items-center justify-between p-6 flex-shrink-0">
          <button
            onClick={onBack}
            className="flex items-center gap-3 text-xl font-bold text-gray-700 dark:text-gray-200 hover:text-[#c83b4c] transition-colors"
          >
            <Icons.ArrowLeft />
            Brgy. {barangay}
          </button>
          <span className="text-xl font-bold text-gray-700 dark:text-gray-200">
            Result: {filteredUsers.length}
          </span>
        </div>

        <div className="overflow-x-auto custom-scrollbar table-scrollbar bg-white dark:bg-gray-900 min-h-[300px]">
          <table className="w-full text-left border-collapse min-w-[1000px]">
            <thead className={theadClass}>
              <tr>
                {HEADERS_USERS.map((h) => renderHeaderCell(h.l, h.k, h.t))}
              </tr>
            </thead>
            <tbody>
              {paginatedUsers.length === 0 ? (
                <tr>
                  <td colSpan={9} className={emptyTd}>
                    No result found
                  </td>
                </tr>
              ) : (
                paginatedUsers.map((row, idx) => {
                  const isActionable =
                    row.status !== "Restricted" && row.status !== "Archived";
                  return (
                    <tr
                      key={row.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveSortMenu(null);
                        if (!isActionable) return;
                        if (actionMenuState?.id === row.id)
                          setActionMenuState(null);
                        else
                          setActionMenuState({
                            id: row.id,
                            row,
                            x: e.clientX,
                            y: e.clientY,
                          });
                      }}
                      onMouseEnter={() =>
                        isActionable && setHoveredRowId(row.id)
                      }
                      onMouseLeave={() => setHoveredRowId(null)}
                      className={`border-b border-gray-100 dark:border-gray-700/50 transition-colors relative ${isActionable ? "cursor-pointer" : "cursor-default"} ${actionMenuState?.id === row.id ? hoverRow : hoveredRowId === row.id ? hoverRow : idx % 2 === 0 ? evenRow : oddRow}`}
                    >
                      <td className={tdClass}>{row.email}</td>
                      <td className={`${tdClass} whitespace-nowrap`}>
                        {row.firstName}
                      </td>
                      <td className={`${tdClass} whitespace-nowrap`}>
                        {row.middleName}
                      </td>
                      <td className={`${tdClass} whitespace-nowrap`}>
                        {row.lastName}
                      </td>
                      <td className={`${tdClass} whitespace-nowrap`}>
                        {row.birthdate}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <StatusBadge status={row.status} />
                      </td>
                      <td className="px-5 py-4 text-[11px] font-medium whitespace-nowrap">
                        {row.lastActive === "Active" ? (
                          <span className="text-green-600 font-bold">
                            Active
                          </span>
                        ) : row.lastActive === "Restricted" ? (
                          <span className="text-yellow-600 font-bold">
                            Restricted
                          </span>
                        ) : row.lastActive === "Archived" ? (
                          <span className="text-red-600 font-bold">
                            Archived
                          </span>
                        ) : (
                          <span className="text-gray-600 dark:text-gray-300">
                            {row.lastActive}
                          </span>
                        )}
                      </td>
                      <td className={`${tdClass} whitespace-nowrap`}>
                        {row.createdAt}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 0 && (
          <div className="flex items-center justify-center gap-2 px-6 pt-6 flex-shrink-0 border-t border-gray-50 dark:border-gray-700/50">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="text-[11px] font-bold text-[#c83b4c] disabled:opacity-40 transition-opacity"
            >
              &larr; Previous
            </button>
            <div className="flex gap-1 mx-2">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                (page) => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={pageNumBtn(page === currentPage)}
                  >
                    {page}
                  </button>
                ),
              )}
            </div>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="text-[11px] font-bold text-[#c83b4c] disabled:opacity-40 transition-opacity"
            >
              Next &rarr;
            </button>
            {(sortConfig.key !== "createdAt" ||
              sortConfig.direction !== "desc") && (
              <button
                onClick={() => handleSortClick("createdAt", "desc")}
                className="text-[11px] font-bold text-[#c83b4c] ml-4 hover:underline"
              >
                Restore Default
              </button>
            )}
            {searchQuery !== "" && (
              <button
                onClick={() => {
                  setSearchQuery("");
                  setCurrentPage(1);
                }}
                className="text-[11px] font-bold text-[#c83b4c] ml-4 hover:underline"
              >
                Show all
              </button>
            )}
          </div>
        )}
        {isRestricting && <LoadingRestrict />}
        {isArchiving && <LoadingArchive />}
      </div>
    </>
  );
}

export default function DemographicsPage() {
  const [drillDown, setDrillDown] = useState<string | null>(null);

  // ── Live Data State ─────────────────────────────────────────────────────────
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [restrictedUsers, setRestrictedUsers] = useState<any[]>([]);
  const [archivedUsers, setArchivedUsers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isScrolling, setIsScrolling] = useState(true);

  // ── Fetch Data ──────────────────────────────────────────────────────────────
  const fetchDemographics = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/admin/users`, {
        headers: {
          Authorization: `Bearer ${HF_API_TOKEN}`,
          "Content-Type": "application/json",
        },
      });

      if (!res.ok) {
        const errorText = await res.text();
        console.error(`Backend Error (${res.status}):`, errorText);
        throw new Error(
          `Failed to fetch demographics: Server returned ${res.status}`,
        );
      }

      const data = await res.json();

      const all: any[] = [];
      const restricted: any[] = [];
      const archived: any[] = [];

      (data.users || []).forEach((u: any) => {
        const formattedBarangay =
          u.barangay && u.barangay.trim() !== "" ? u.barangay : "Unknown";

        const formattedUser = {
          ...u,
          barangay: formattedBarangay,
        };

        if (u.status === "Restricted") restricted.push(formattedUser);
        else if (u.status === "Archived" || u.accountStatus === "Archived")
          archived.push(formattedUser);
        else all.push(formattedUser);
      });

      setAllUsers(all);
      setRestrictedUsers(restricted);
      setArchivedUsers(archived);
    } catch (error) {
      console.error("Error loading demographics data:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDemographics();

    const socket = io(API_URL, {
      auth: { token: HF_API_TOKEN },
      extraHeaders: { Authorization: `Bearer ${HF_API_TOKEN}` },
    });

    socket.on("connect", () => {
      console.log("⚡ [SOCKET - DEMOGRAPHICS] Connected. Joining admin_room…");
      socket.emit("join_admin_room");
    });

    socket.io.on("reconnect", () => {
      console.log("⚡ [SOCKET - DEMOGRAPHICS] Reconnected. Syncing data.");
      socket.emit("join_admin_room");
      fetchDemographics();
    });

    if (socket.connected) {
      socket.emit("join_admin_room");
    }

    let debounceTimer: NodeJS.Timeout;
    const syncDemographics = () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        console.log(
          "⚡ [SOCKET - DEMOGRAPHICS] Data changed! Syncing demographics...",
        );
        fetchDemographics();
      }, 500);
    };

    socket.on("user_presence_update", syncDemographics);
    socket.on("user_restricted", syncDemographics);
    socket.on("user_archived", syncDemographics);
    socket.on("user_lifted", syncDemographics);
    socket.on("new_user_registered", syncDemographics);

    return () => {
      clearTimeout(debounceTimer);
      socket.disconnect();
    };
  }, [fetchDemographics]);

  useEffect(() => {
    let scrollTimeout: NodeJS.Timeout;
    const handleScroll = () => {
      setIsScrolling(true);
      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => setIsScrolling(false), 2000);
    };
    window.addEventListener("scroll", handleScroll, true);
    scrollTimeout = setTimeout(() => setIsScrolling(false), 2000);
    return () => {
      window.removeEventListener("scroll", handleScroll, true);
      clearTimeout(scrollTimeout);
    };
  }, []);

  // ── Calculate Stats ─────────────────────────────────────────────────────────
  const sharedUsers = [...allUsers, ...restrictedUsers, ...archivedUsers];
  const totalUsers = sharedUsers.length;

  const colorPalette = [
    "#ef4444",
    "#3b82f6",
    "#d946ef",
    "#f59e0b",
    "#22c55e",
    "#06b6d4",
    "#8b5cf6",
    "#ec4899",
    "#10b981",
    "#f97316",
  ];
  const barangayMap = new Map();
  let colorIndex = 0;

  sharedUsers.forEach((u) => {
    if (!barangayMap.has(u.barangay)) {
      barangayMap.set(u.barangay, {
        name: u.barangay,
        users: 0,
        color: colorPalette[colorIndex % colorPalette.length],
      });
      colorIndex++;
    }
    barangayMap.get(u.barangay).users += 1;
  });

  const barangays = Array.from(barangayMap.values())
    .map((b, i) => ({
      id: i + 1,
      name: b.name,
      users: b.users,
      rawPct: totalUsers > 0 ? (b.users / totalUsers) * 100 : 0,
      pct:
        totalUsers > 0 ? `${Math.round((b.users / totalUsers) * 100)}%` : "0%",
      color: b.color,
    }))
    .sort((a, b) => b.users - a.users);

  return (
    <AdminSessionGuard>
      <div className="flex-1 flex flex-col gap-6 h-full overflow-y-auto pr-2 custom-scrollbar relative">
        <style
          dangerouslySetInnerHTML={{
            __html: `
        .custom-scrollbar::-webkit-scrollbar, .table-scrollbar::-webkit-scrollbar { width: 5px; height: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track, .table-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb:vertical, .table-scrollbar::-webkit-scrollbar-thumb:vertical { background-color: ${isScrolling ? "#cbd5e1" : "transparent"}; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:horizontal, .table-scrollbar::-webkit-scrollbar-thumb:horizontal { background-color: #cbd5e1; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-button, .table-scrollbar::-webkit-scrollbar-button { display: none; }

        .dark ::-webkit-scrollbar-thumb:horizontal, .dark .custom-scrollbar::-webkit-scrollbar-thumb {
          background-color: ${isScrolling ? "#4b5563" : "transparent"}; 
        }
        .dark ::-webkit-scrollbar-thumb:vertical, .dark .custom-scrollbar::-webkit-scrollbar-thumb {
          background-color: ${isScrolling ? "#4b5563" : "transparent"}; 
        }
      `,
          }}
        />
        {drillDown ? (
          <BarangayUsersView
            barangay={drillDown}
            onBack={() => setDrillDown(null)}
            sharedUsers={sharedUsers}
            setAllUsers={setAllUsers}
            setRestrictedUsers={setRestrictedUsers}
            setArchivedUsers={setArchivedUsers}
          />
        ) : (
          <DemographicsOverview
            onViewUsers={setDrillDown}
            barangays={barangays}
            totalUsers={totalUsers}
            isLoading={isLoading}
          />
        )}
      </div>
    </AdminSessionGuard>
  );
}
