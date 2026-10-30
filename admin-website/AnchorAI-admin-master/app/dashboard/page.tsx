"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import AdminSessionGuard from "@/components/AdminSessionGuard";
import { io } from "socket.io-client";

// ── Constants ──────────────────────────────────────────────────────────────
const API_URL = "https://mrkbcn04-anchorai-backend.hf.space";
const HF_API_TOKEN = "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";
const CACHE_KEY = "dashboard_data_cache";

// ── Icons ──────────────
const Icons = {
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
  Reply: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-3 h-3"
    >
      <polyline points="9 17 4 12 9 7"></polyline>
      <path d="M20 18v-2a4 4 0 0 0-4-4H4"></path>
    </svg>
  ),
  Spinner: () => (
    <svg
      className="animate-spin w-8 h-8 text-[#bc3243] mx-auto"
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
  TrendingUp: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-4 h-4"
    >
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline>
      <polyline points="17 6 23 6 23 12"></polyline>
    </svg>
  ),
};

// ── Original Dashboard Components ──────────────────────────────────────────
function readCache() {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeCache(data: object) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch {}
}

const safeJson = async (res: Response | { ok: boolean }) => {
  if (!res.ok) return null;
  try {
    const text = await (res as Response).text();
    return JSON.parse(text);
  } catch {
    return null;
  }
};

function MiniBarChart({ data }: { data: { day: string; count: number }[] }) {
  if (!data || data.length === 0) return null;

  const actualMax = Math.max(...data.map((d) => d.count), 0);
  const yMax = Math.max(25, Math.ceil(actualMax / 5) * 5);

  const step = yMax / 5;
  const ticks = [
    yMax,
    yMax - step,
    yMax - 2 * step,
    yMax - 3 * step,
    yMax - 4 * step,
    0,
  ];

  return (
    <div className="flex h-32 w-full gap-2 mt-2">
      <div className="flex flex-col justify-between text-[9px] text-gray-400 dark:text-gray-500 h-[calc(100%-16px)] relative top-1">
        {ticks.map((tick, i) => (
          <span key={i} className="leading-none text-right w-5">
            {tick}
            {i === 0 ? "+" : ""}
          </span>
        ))}
      </div>

      <div className="relative flex items-end justify-between flex-1 gap-1 border-l border-b border-gray-200 dark:border-gray-700/70 h-[calc(100%-16px)] px-1 mt-1">
        <div className="absolute inset-0 flex flex-col justify-between pointer-events-none z-0">
          {ticks.map((_, i) => (
            <div
              key={i}
              className="w-full border-t border-gray-100 dark:border-gray-700/50 h-0"
            />
          ))}
        </div>

        {data.map((item, i) => {
          const heightPct = Math.min((item.count / yMax) * 100, 100);
          return (
            <div
              key={i}
              className="flex flex-col items-center flex-1 group relative h-full justify-end z-10"
            >
              <div className="absolute -top-7 opacity-0 group-hover:opacity-100 transition-opacity bg-gray-800 dark:bg-gray-700 text-white text-[10px] py-0.5 px-2 rounded pointer-events-none whitespace-nowrap shadow-md">
                {item.count} Signups
              </div>
              <div className="w-full rounded-t-sm flex items-end justify-center h-full relative overflow-hidden transition-colors group-hover:bg-red-50/50 dark:group-hover:bg-gray-800/30">
                <div
                  className="w-full bg-[#c83b4c] dark:bg-red-500 rounded-t-sm transition-all duration-700 ease-out shadow-sm"
                  style={{
                    height: `${heightPct}%`,
                    minHeight: item.count > 0 ? "4px" : "0",
                  }}
                />
              </div>
              <span className="absolute -bottom-5 text-[9px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-tighter">
                {item.day[0]}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function DonutChart({
  data,
  activeIndex,
  hoveredLabel,
  setHoveredLabel,
  totalUsers,
}: any) {
  const cx = 80,
    cy = 80,
    r = 60,
    inner = 42;
  let angle = -90;
  const totalDisplayedUsers = data.reduce((s: any, d: any) => s + d.users, 0);

  const slices = data.map((seg: any) => {
    let sweep =
      totalDisplayedUsers > 0 ? (seg.users / totalDisplayedUsers) * 360 : 0;
    if (sweep >= 360) sweep = 359.99;
    const a1 = (angle * Math.PI) / 180;
    const a2 = ((angle + sweep) * Math.PI) / 180;
    const x1o = cx + r * Math.cos(a1),
      y1o = cy + r * Math.sin(a1);
    const x2o = cx + r * Math.cos(a2),
      y2o = cy + r * Math.sin(a2);
    const x1i = cx + inner * Math.cos(a1),
      y1i = cy + inner * Math.sin(a1);
    const x2i = cx + inner * Math.cos(a2),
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
    const isHovered = hoveredLabel === seg.name;
    const isActive =
      activeIndex > 0 && data[activeIndex - 1]?.name === seg.name;
    const shouldUplift = isHovered || isActive;
    const tx = shouldUplift ? Math.cos(midAngle) * 6 : 0;
    const ty = shouldUplift ? Math.sin(midAngle) * 6 : 0;
    angle += sweep;
    return { ...seg, d, tx, ty };
  });

  let centerPct = totalUsers > 0 ? "100%" : "0%";
  let centerUsers = totalUsers;

  if (hoveredLabel) {
    const activeSeg = data.find((s: any) => s.name === hoveredLabel);
    if (activeSeg) {
      centerPct = activeSeg.pct;
      centerUsers = activeSeg.users;
    }
  } else if (activeIndex > 0 && data[activeIndex - 1]) {
    const activeSeg = data[activeIndex - 1];
    centerPct = activeSeg.pct;
    centerUsers = activeSeg.users;
  }

  return (
    <div className="relative flex justify-center items-center w-full max-w-[200px] mx-auto flex-shrink-0">
      <svg
        viewBox="-10 -10 180 180"
        className="w-full h-full drop-shadow-sm overflow-visible"
      >
        {slices.map((s: any) => (
          <path
            key={s.name}
            d={s.d}
            fill={s.color}
            stroke="currentColor"
            strokeWidth="2.5"
            className="stroke-white dark:stroke-gray-900 cursor-pointer outline-none"
            onMouseEnter={() => setHoveredLabel(s.name)}
            onMouseLeave={() => setHoveredLabel(null)}
            style={{
              transform: `translate(${s.tx}px, ${s.ty}px)`,
              transition:
                "transform 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)",
            }}
          />
        ))}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none mt-1">
        <span className="text-2xl font-bold text-gray-800 dark:text-gray-100 transition-all duration-300">
          {centerPct}
        </span>
        <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 transition-all duration-300">
          {centerUsers} Users
        </span>
      </div>
    </div>
  );
}

// ── Main Page Export ───────────────────────────────────────────────────────
export default function DashboardPage() {
  const [adminData, setAdminData] = useState<any>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  const [activeDemoIndex, setActiveDemoIndex] = useState(0);
  const [hoveredDemoSegment, setHoveredDemoSegment] = useState<string | null>(
    null,
  );
  const [expandedBarangay, setExpandedBarangay] = useState<string | null>(null);
  const [isScrolling, setIsScrolling] = useState(true);

  const cached = readCache();
  const [users, setUsers] = useState<any[]>(cached?.users ?? []);
  const [feedbacks, setFeedbacks] = useState<any[]>(cached?.feedbacks ?? []);
  const [advisories, setAdvisories] = useState<any[]>(cached?.advisories ?? []);
  const [appStatus, setAppStatus] = useState<string>(
    cached?.appStatus ?? "online",
  );
  const [kpiData, setKpiData] = useState<any>(cached?.kpiData ?? null);
  const [isLoading, setIsLoading] = useState(!cached);

  const isFetchingRef = useRef(false);

  useEffect(() => {
    const stored = sessionStorage.getItem("adminData");
    if (stored) setAdminData(JSON.parse(stored));
    setIsInitializing(false);
  }, []);

  const syncPresence = useCallback(async () => {
    try {
      const res = await fetch(
        `${API_URL}/api/admin/presence?_t=${Date.now()}`,
        {
          headers: {
            Authorization: `Bearer ${HF_API_TOKEN}`,
            "Cache-Control": "no-cache",
          },
          cache: "no-store",
        },
      );
      const data = await safeJson(res);
      if (!data || !data.users) return;
      const presenceMap: Record<string, boolean> = {};
      for (const p of data.users) presenceMap[p.accountId] = p.isOnline;
      setUsers((prev) =>
        prev.map((u) =>
          u.id && presenceMap[u.id] !== undefined
            ? { ...u, isOnline: presenceMap[u.id] }
            : u,
        ),
      );
    } catch {}
  }, []);

  const fetchDashboardData = useCallback(async (silent = false) => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    if (!silent && !readCache()) setIsLoading(true);
    try {
      const headers = {
        Authorization: `Bearer ${HF_API_TOKEN}`,
        "Cache-Control": "no-cache",
      };
      const cb = `?_t=${Date.now()}`;

      const [usersRes, feedbackRes, appStatusRes, advisoriesRes, kpiRes] =
        await Promise.all([
          fetch(`${API_URL}/api/admin/users${cb}`, {
            headers,
            cache: "no-store",
          }).catch(() => ({ ok: false })),
          fetch(`${API_URL}/api/admin/feedbacks${cb}`, {
            headers,
            cache: "no-store",
          }).catch(() => ({ ok: false })),
          fetch(`${API_URL}/api/admin/get-app-status${cb}`, {
            headers,
            cache: "no-store",
          }).catch(() => ({ ok: false })),
          fetch(`${API_URL}/api/admin/advisories${cb}`, {
            headers,
            cache: "no-store",
          }).catch(() => ({ ok: false })),
          fetch(`${API_URL}/api/admin/kpi${cb}`, {
            headers,
            cache: "no-store",
          }).catch(() => ({ ok: false })),
        ]);

      const [usersJson, feedbackJson, appStatusJson, advisoriesJson, kpiJson] =
        await Promise.all([
          safeJson(usersRes as Response),
          safeJson(feedbackRes as Response),
          safeJson(appStatusRes as Response),
          safeJson(advisoriesRes as Response),
          safeJson(kpiRes as Response),
        ]);

      const nextCache = { ...(readCache() || {}) };
      if (usersJson && usersJson.users) {
        setUsers((prev) => {
          const presenceMap = new Map(prev.map((u) => [u.id, u.isOnline]));
          return usersJson.users.map((u: any) => ({
            ...u,
            isOnline: presenceMap.has(u.id)
              ? presenceMap.get(u.id)
              : u.isOnline,
          }));
        });
        nextCache.users = usersJson.users;
      }
      if (feedbackJson?.feedbacks) {
        setFeedbacks(feedbackJson.feedbacks);
        nextCache.feedbacks = feedbackJson.feedbacks;
      }
      if (appStatusJson?.status) {
        setAppStatus(appStatusJson.status);
        nextCache.appStatus = appStatusJson.status;
      }
      if (advisoriesJson?.advisories) {
        setAdvisories(advisoriesJson.advisories);
        nextCache.advisories = advisoriesJson.advisories;
      }
      if (kpiJson?.kpi) {
        setKpiData(kpiJson.kpi);
        nextCache.kpiData = kpiJson.kpi;
      }

      writeCache(nextCache);
    } catch {
    } finally {
      isFetchingRef.current = false;
      if (!silent) setIsLoading(false);
    }
  }, []);

  const patchUserPresence = useCallback(
    (payload: { accountId: string; isOnline: boolean }) => {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === payload.accountId ? { ...u, isOnline: payload.isOnline } : u,
        ),
      );
    },
    [],
  );

  useEffect(() => {
    if (isInitializing) return;
    fetchDashboardData(false);

    const socket = io(API_URL, {
      auth: { token: HF_API_TOKEN },
      extraHeaders: { Authorization: `Bearer ${HF_API_TOKEN}` },
    });
    socket.on("connect", () => {
      socket.emit("join_admin_room");
      syncPresence();
    });
    socket.io.on("reconnect", () => {
      socket.emit("join_admin_room");
      syncPresence();
    });
    socket.on("user_presence_update", patchUserPresence);

    let debounceTimer: NodeJS.Timeout;
    const silentRefresh = () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => fetchDashboardData(true), 500);
    };

    socket.on("app_status_update", silentRefresh);
    socket.on("new_advisory_published", silentRefresh);
    socket.on("new_feedback_submitted", silentRefresh);
    socket.on("new_user_registered", silentRefresh);

    return () => {
      clearTimeout(debounceTimer);
      socket.disconnect();
    };
  }, [isInitializing, fetchDashboardData, syncPresence, patchUserPresence]);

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

  if (isInitializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white dark:bg-gray-900">
        <Icons.Spinner />
      </div>
    );
  }

  const isSuperAdmin = adminData?.position
    ?.toLowerCase()
    .includes("super admin");

  const TOTAL_USERS = users.length;
  const realTimeOnlineUsers = users.filter((u) => u.isOnline).length;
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
  users.forEach((u) => {
    const brgy =
      u.barangay && u.barangay.trim() !== "" ? u.barangay : "Unknown";
    if (!barangayMap.has(brgy)) {
      barangayMap.set(brgy, {
        name: brgy,
        users: 0,
        color: colorPalette[colorIndex % colorPalette.length],
      });
      colorIndex++;
    }
    barangayMap.get(brgy).users += 1;
  });

  const barangays = Array.from(barangayMap.values())
    .map((b: any, i) => ({
      id: i + 1,
      name: b.name,
      users: b.users,
      pct:
        TOTAL_USERS > 0
          ? `${Math.round((b.users / TOTAL_USERS) * 100)}%`
          : "0%",
      color: b.color,
    }))
    .sort((a, b) => b.users - a.users);

  // Calculate Real-Time Active Users by Barangay
  const activeUsersByBarangayMap = new Map<string, any[]>();
  users
    .filter((u) => u.isOnline)
    .forEach((u) => {
      const brgy =
        u.barangay && u.barangay.trim() !== "" ? u.barangay : "Unknown";
      if (!activeUsersByBarangayMap.has(brgy))
        activeUsersByBarangayMap.set(brgy, []);
      activeUsersByBarangayMap.get(brgy)!.push(u);
    });

  const activeBarangayList = Array.from(activeUsersByBarangayMap.entries())
    .map(([name, activeUsers]) => ({
      name,
      count: activeUsers.length,
      users: activeUsers,
    }))
    .sort((a, b) => b.count - a.count);

  const displayFeedback = feedbacks
    .filter((f) => (f.status || "").toLowerCase() === "pending")
    .slice(0, 3);
  const displayAdvisories = advisories
    .filter((a) => a.status === "Sent")
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
    .slice(0, 3);

  return (
    <AdminSessionGuard>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch pb-8 relative">
        <style
          dangerouslySetInnerHTML={{
            __html: `::-webkit-scrollbar, .custom-scrollbar::-webkit-scrollbar { width: 5px; height: 5px; } ::-webkit-scrollbar-track, .custom-scrollbar::-webkit-scrollbar-track { background: transparent; } ::-webkit-scrollbar-thumb, .custom-scrollbar::-webkit-scrollbar-thumb { background-color: ${isScrolling ? "#d1d5db" : "transparent"}; border-radius: 10px; transition: background-color 0.3s ease; } .dark ::-webkit-scrollbar-thumb, .dark .custom-scrollbar::-webkit-scrollbar-thumb { background-color: ${isScrolling ? "#4b5563" : "transparent"}; } ::-webkit-scrollbar-button, .custom-scrollbar::-webkit-scrollbar-button { display: none; }`,
          }}
        />

        {/* --- ADVISORY TILE --- */}
        <div className="bg-white dark:bg-gray-900 rounded-xl p-6 border border-gray-100 dark:border-gray-700/50 shadow-sm flex flex-col h-full">
          <h2 className="text-base font-semibold text-gray-800 dark:text-gray-100 mb-1 flex-shrink-0">
            Advisory
          </h2>
          <p
            className={`text-sm font-medium mb-4 flex-shrink-0 ${appStatus === "online" ? "text-green-500" : "text-red-500"}`}
          >
            App Status: {appStatus === "online" ? "Active" : "Maintenance"}
          </p>
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 flex-shrink-0">
            History
          </h3>
          <div className="flex flex-col gap-3 flex-1 custom-scrollbar overflow-y-auto">
            {isLoading ? (
              <div className="flex flex-col gap-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="bg-[#f8f9fc] dark:bg-gray-800 rounded-lg p-3 border border-gray-100 dark:border-gray-700 animate-pulse"
                  >
                    <div className="flex justify-between mb-2">
                      <div className="h-4 w-1/2 bg-gray-200 dark:bg-gray-700 rounded"></div>
                      <div className="h-3 w-12 bg-gray-200 dark:bg-gray-700 rounded"></div>
                    </div>
                    <div className="h-3 w-full bg-gray-200 dark:bg-gray-700 rounded mb-1"></div>
                  </div>
                ))}
              </div>
            ) : displayAdvisories.length > 0 ? (
              displayAdvisories.map((item, i) => (
                <div
                  key={i}
                  className="bg-[#f8f9fc] dark:bg-gray-800 rounded-lg p-3 border border-gray-100 dark:border-gray-700 flex-shrink-0 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <div className="flex items-baseline justify-between mb-1">
                    <span className="text-sm font-semibold text-gray-800 dark:text-gray-100 line-clamp-1 pr-2">
                      {item.subject}
                    </span>
                    <span className="text-xs text-gray-400 dark:text-gray-500 font-medium flex-shrink-0">
                      {new Date(item.createdAt).toLocaleDateString("en-US", {
                        month: "2-digit",
                        day: "2-digit",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed line-clamp-2">
                    {item.body.replace(/<[^>]*>?/gm, "")}
                  </p>
                </div>
              ))
            ) : (
              <p className="text-sm text-gray-500 dark:text-gray-400">
                No advisory history found.
              </p>
            )}
          </div>
          <div className="flex items-center justify-end mt-4 pt-3 border-t border-gray-50 dark:border-gray-700/50 flex-shrink-0">
            <Link
              href="/advisory"
              className="text-xs text-[#c83b4c] font-bold hover:text-red-700 transition-colors"
            >
              Go to advisory
            </Link>
          </div>
        </div>

        {/* --- DEMOGRAPHICS TILE --- */}
        <div className="bg-white dark:bg-gray-900 rounded-xl p-6 border border-gray-100 dark:border-gray-700/50 shadow-sm flex flex-col h-full">
          <h2 className="text-base font-semibold text-gray-800 dark:text-gray-100 mb-1 flex-shrink-0">
            Demographics
          </h2>
          <p className="text-sm text-gray-400 dark:text-gray-500 mb-4 transition-all duration-300 flex-shrink-0">
            {activeDemoIndex === 0
              ? "San Jose Del Monte"
              : `Brgy. ${barangays[activeDemoIndex - 1]?.name}`}
          </p>
          <div className="flex items-center justify-between mb-4 flex-1">
            <button
              onClick={() =>
                setActiveDemoIndex((p) => (p === 0 ? barangays.length : p - 1))
              }
              className="text-red-400 hover:text-red-600 transition-colors p-2 flex-shrink-0"
            >
              <Icons.ChevronLeft />
            </button>
            <div className="flex flex-col items-center">
              {isLoading ? (
                <div className="w-[120px] h-[120px] rounded-full border-[16px] border-gray-100 dark:border-gray-800 animate-pulse mx-auto"></div>
              ) : (
                <DonutChart
                  data={barangays}
                  activeIndex={activeDemoIndex}
                  hoveredLabel={hoveredDemoSegment}
                  setHoveredLabel={setHoveredDemoSegment}
                  totalUsers={TOTAL_USERS}
                />
              )}
              <span className="text-[10px] font-bold text-gray-400 dark:text-gray-500 mt-2 tracking-wide">
                Total Users: {TOTAL_USERS}
              </span>
            </div>
            <button
              onClick={() =>
                setActiveDemoIndex((p) => (p === barangays.length ? 0 : p + 1))
              }
              className="text-red-400 hover:text-red-600 transition-colors p-2 flex-shrink-0"
            >
              <Icons.ChevronRight />
            </button>
          </div>
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 mb-4 flex-shrink-0 min-h-[40px]">
            {!isLoading &&
              barangays.map((seg) => (
                <div
                  key={seg.name}
                  className="flex items-center gap-1.5 cursor-pointer"
                  onMouseEnter={() => setHoveredDemoSegment(seg.name)}
                  onMouseLeave={() => setHoveredDemoSegment(null)}
                >
                  <span
                    className="inline-block w-2.5 h-2.5 rounded-full flex-shrink-0 transition-transform duration-200"
                    style={{
                      backgroundColor: seg.color,
                      transform:
                        hoveredDemoSegment === seg.name
                          ? "scale(1.3)"
                          : "scale(1)",
                    }}
                  />
                  <span
                    className={`text-xs transition-colors duration-200 ${hoveredDemoSegment === seg.name ? "text-gray-900 dark:text-gray-50 font-bold" : "text-gray-600 dark:text-gray-400"}`}
                  >
                    {seg.name}
                  </span>
                </div>
              ))}
          </div>
          <div className="flex items-center justify-between mt-auto pt-2 flex-shrink-0">
            <div className="flex gap-1.5 flex-wrap">
              {!isLoading &&
                Array.from({ length: barangays.length + 1 }).map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveDemoIndex(i)}
                    className={`inline-block rounded-full transition-all duration-300 ${i === activeDemoIndex ? "w-2 h-2 bg-red-400" : "w-1.5 h-1.5 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600"}`}
                  />
                ))}
            </div>
            <Link
              href="/demographics"
              className="text-xs text-[#c83b4c] font-bold hover:text-red-700 transition-colors"
            >
              Expand
            </Link>
          </div>
        </div>

        {/* --- KPI TILE --- */}
        <div className="bg-white dark:bg-gray-900 rounded-xl p-6 border border-gray-100 dark:border-gray-700/50 shadow-sm flex flex-col h-full">
          <h2 className="text-base font-semibold text-gray-800 dark:text-gray-100 mb-4 flex-shrink-0">
            Key Performance Indicators
          </h2>

          {isLoading || !kpiData ? (
            <div className="flex flex-col gap-4 w-full animate-pulse flex-1">
              <div className="h-28 bg-gray-100 dark:bg-gray-800 rounded-xl mb-2"></div>
              <div className="grid grid-cols-2 gap-3 h-full">
                <div className="h-20 bg-gray-100 dark:bg-gray-800 rounded-lg"></div>
                <div className="h-20 bg-gray-100 dark:bg-gray-800 rounded-lg"></div>
                <div className="h-20 bg-gray-100 dark:bg-gray-800 rounded-lg"></div>
                <div className="h-20 bg-gray-100 dark:bg-gray-800 rounded-lg"></div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4 flex-1">
              <div className="bg-gradient-to-br from-[#f8f9fc] to-white dark:from-gray-800 dark:to-gray-800/80 p-5 rounded-xl border border-gray-100 dark:border-gray-700 flex flex-col md:flex-row gap-4 items-center justify-between shadow-sm">
                <div className="flex-1 w-full text-center md:text-left">
                  <div className="flex items-center justify-center md:justify-start gap-2 mb-1">
                    <div className="p-1.5 bg-red-100 dark:bg-red-500/20 rounded-md text-[#c83b4c] dark:text-red-400">
                      <Icons.TrendingUp />
                    </div>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400 font-semibold uppercase tracking-wider">
                      Avg. Active Users (7d)
                    </p>
                  </div>
                  <h3 className="text-4xl font-extrabold text-[#c83b4c] tracking-tight">
                    {kpiData.averageDailyActiveUsers.toLocaleString()}
                  </h3>
                </div>

                <div className="flex-1 w-full border-t md:border-t-0 md:border-l border-gray-100 dark:border-gray-700 pt-4 md:pt-0 md:pl-4">
                  <p className="text-[10px] text-gray-400 dark:text-gray-500 font-semibold uppercase tracking-wider mb-2 text-center md:text-left">
                    New Signups Trend
                  </p>
                  <MiniBarChart data={kpiData.weeklyTrend} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 flex-1">
                <div className="bg-[#f8f9fc] dark:bg-gray-800 p-4 rounded-lg border border-gray-100 dark:border-gray-700 flex flex-col justify-center hover:border-gray-200 dark:hover:border-gray-600 transition-colors">
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 font-medium mb-1">
                    Today's Active
                  </p>
                  <p className="text-xl font-bold text-gray-800 dark:text-gray-100">
                    {kpiData.dailyActiveUsers.toLocaleString()}
                  </p>
                </div>
                <div className="bg-[#f8f9fc] dark:bg-gray-800 p-4 rounded-lg border border-gray-100 dark:border-gray-700 flex flex-col justify-center hover:border-gray-200 dark:hover:border-gray-600 transition-colors">
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 font-medium mb-1">
                    Currently Online
                  </p>
                  <div className="flex items-center gap-2">
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500"></span>
                    </span>
                    <p className="text-xl font-bold text-gray-800 dark:text-gray-100">
                      {realTimeOnlineUsers.toLocaleString()}
                    </p>
                  </div>
                </div>
                <div className="bg-[#f8f9fc] dark:bg-gray-800 p-4 rounded-lg border border-gray-100 dark:border-gray-700 flex flex-col justify-center hover:border-gray-200 dark:hover:border-gray-600 transition-colors">
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 font-medium mb-1">
                    Total Users
                  </p>
                  <p className="text-xl font-bold text-gray-800 dark:text-gray-100">
                    {kpiData.totalUsers.toLocaleString()}
                  </p>
                </div>
                <div className="bg-[#f8f9fc] dark:bg-gray-800 p-4 rounded-lg border border-gray-100 dark:border-gray-700 flex flex-col justify-center hover:border-gray-200 dark:hover:border-gray-600 transition-colors">
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 font-medium mb-1">
                    New Signups (7d)
                  </p>
                  <p className="text-xl font-bold text-green-500">
                    +{kpiData.newUsersThisWeek.toLocaleString()}
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end mt-4 pt-3 border-t border-gray-50 dark:border-gray-700/50 flex-shrink-0">
            <Link
              href="/users"
              className="text-xs text-[#c83b4c] font-bold hover:text-red-700 transition-colors"
            >
              View all users
            </Link>
          </div>
        </div>

        {/* --- DYNAMIC 4TH TILE --- */}
        {isSuperAdmin ? (
          // --- ACTIVE USERS BY BARANGAY ---
          <div className="bg-white dark:bg-gray-900 rounded-xl p-6 border border-gray-100 dark:border-gray-700/50 shadow-sm flex flex-col h-full">
            <h2 className="text-base font-semibold text-gray-800 dark:text-gray-100 mb-1 flex-shrink-0">
              Active Users by Area
            </h2>
            <p className="text-sm font-medium text-gray-800 dark:text-gray-200 mb-4 border-b border-gray-100 dark:border-gray-700/50 pb-2 flex-shrink-0">
              Currently Online Locations
            </p>

            <div className="flex flex-col gap-3 flex-1 custom-scrollbar overflow-y-auto pr-1">
              {isLoading ? (
                <div className="flex flex-col gap-3 w-full">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-12 bg-gray-100 dark:bg-gray-800 rounded-lg animate-pulse"
                    ></div>
                  ))}
                </div>
              ) : activeBarangayList.length > 0 ? (
                activeBarangayList.map((brgy) => (
                  <div
                    key={brgy.name}
                    className="border border-gray-100 dark:border-gray-700/50 rounded-lg overflow-hidden flex-shrink-0"
                  >
                    <button
                      onClick={() =>
                        setExpandedBarangay(
                          expandedBarangay === brgy.name ? null : brgy.name,
                        )
                      }
                      className="w-full bg-[#f8f9fc] dark:bg-gray-800 p-3 flex items-center justify-between hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors outline-none"
                    >
                      <span className="text-sm font-bold text-gray-800 dark:text-gray-100">
                        {brgy.name}
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="text-[10px] font-bold text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-500/20 px-2 py-1 rounded-md tracking-wide uppercase">
                          {brgy.count} Active
                        </span>
                        <div
                          className={`text-gray-400 transition-transform duration-200 ${expandedBarangay === brgy.name ? "rotate-90" : ""}`}
                        >
                          <Icons.ChevronRight />
                        </div>
                      </div>
                    </button>

                    {expandedBarangay === brgy.name && (
                      <div className="p-3 bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-700/50 flex flex-col gap-2.5 max-h-40 overflow-y-auto custom-scrollbar">
                        {brgy.users.map((u) => (
                          <div key={u.id} className="flex items-center gap-2">
                            <span className="relative flex h-1.5 w-1.5 flex-shrink-0">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-green-500"></span>
                            </span>
                            <span className="text-xs text-gray-600 dark:text-gray-300 font-medium truncate">
                              {u.firstName && u.lastName
                                ? `${u.firstName} ${u.lastName}`
                                : u.email || "Unknown User"}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-gray-400 dark:text-gray-500 text-center py-6">
                  <p className="text-sm font-medium">No active users</p>
                  <p className="text-[11px] mt-1">
                    There is no one currently online.
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end mt-4 pt-3 border-t border-gray-50 dark:border-gray-700/50 flex-shrink-0">
              <Link
                href="/demographics"
                className="text-xs text-[#c83b4c] font-bold hover:text-red-700 transition-colors"
              >
                View all demographics
              </Link>
            </div>
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-900 rounded-xl p-6 border border-gray-100 dark:border-gray-700/50 shadow-sm flex flex-col h-full">
            <h2 className="text-base font-semibold text-gray-800 dark:text-gray-100 mb-1 flex-shrink-0">
              User Feedback
            </h2>
            <p className="text-sm font-medium text-gray-800 dark:text-gray-200 mb-4 border-b border-gray-100 dark:border-gray-700/50 pb-2 flex-shrink-0">
              Latest Feedback
            </p>
            <div className="flex flex-col gap-4 flex-1 custom-scrollbar overflow-y-auto">
              {isLoading ? (
                <div className="flex flex-col gap-4 w-full">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="border-b border-gray-50 dark:border-gray-700/50 pb-3 animate-pulse"
                    >
                      <div className="flex justify-between mb-2">
                        <div>
                          <div className="h-4 w-32 bg-gray-200 dark:bg-gray-800 rounded mb-1"></div>
                          <div className="h-3 w-20 bg-gray-200 dark:bg-gray-800 rounded"></div>
                        </div>
                        <div className="flex flex-col items-end gap-1.5">
                          <div className="h-3 w-16 bg-gray-200 dark:bg-gray-800 rounded"></div>
                        </div>
                      </div>
                      <div className="h-3 w-full bg-gray-200 dark:bg-gray-800 rounded mb-1.5"></div>
                    </div>
                  ))}
                </div>
              ) : displayFeedback.length > 0 ? (
                displayFeedback.map((f, i) => (
                  <div
                    key={i}
                    className="border-b border-gray-50 dark:border-gray-700/50 pb-3 last:border-0 last:pb-0 flex-shrink-0"
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <div>
                        <p className="text-sm font-bold text-gray-800 dark:text-gray-100">
                          {f.email}
                        </p>
                        <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                          {f.barangay}
                        </p>
                      </div>
                      <div className="flex flex-col items-end flex-shrink-0">
                        <span className="text-[11px] font-bold text-red-500">
                          {f.type}
                        </span>
                        <span className="text-[10px] text-gray-400 dark:text-gray-500 mt-0.5">
                          {f.date}
                        </span>
                        <Link
                          href={`/feedback?replyId=${f.id}`}
                          className="flex items-center gap-1 text-[10px] text-[#c83b4c] font-bold mt-1.5 hover:underline transition-colors"
                        >
                          <Icons.Reply /> Reply
                        </Link>
                      </div>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed line-clamp-2 mt-1">
                      {f.message}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  No pending feedback.
                </p>
              )}
            </div>
            <div className="flex items-center justify-end mt-4 pt-3 border-t border-gray-50 dark:border-gray-700/50 flex-shrink-0">
              <Link
                href="/feedback"
                className="text-xs text-[#c83b4c] font-bold hover:text-red-700 transition-colors"
              >
                Go to feedback
              </Link>
            </div>
          </div>
        )}
      </div>
    </AdminSessionGuard>
  );
}
