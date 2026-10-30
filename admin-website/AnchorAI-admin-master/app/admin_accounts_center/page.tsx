"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import AdminSessionGuard from "@/components/AdminSessionGuard";

// ── Constants ──────────────────────────────────────────────────────────────
const API_URL = "https://mrkbcn04-anchorai-backend.hf.space";
const HF_API_TOKEN = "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";

// ── Helper: Block any form of "SUPER ADMIN" ───────────────────────────────
const isForbiddenSuperAdminRole = (input: string) => {
  if (!input) return false;
  const lower = input.toLowerCase().trim();
  const stripped = lower.replace(/[^a-z]/g, "");
  return (
    stripped.includes("superadmin") ||
    (lower.includes("super") && lower.includes("admin"))
  );
};

// ── Helper: Generate Secure Password ───────────────────────────────────────
const generateSecurePassword = () => {
  const uppers = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const lowers = "abcdefghijklmnopqrstuvwxyz";
  const numbers = "0123456789";
  const specials = "!@#$%^&*()_+~`|}{[]:;?><,./-=";
  const all = uppers + lowers + numbers + specials;

  let pwd =
    uppers[Math.floor(Math.random() * uppers.length)] +
    lowers[Math.floor(Math.random() * lowers.length)] +
    numbers[Math.floor(Math.random() * numbers.length)] +
    specials[Math.floor(Math.random() * specials.length)];

  for (let i = 0; i < 8; i++) {
    pwd += all[Math.floor(Math.random() * all.length)];
  }

  return pwd
    .split("")
    .sort(() => 0.5 - Math.random())
    .join("");
};

// ── Portal Utility ─────────────────────────────────────────────────────────
function ClientPortal({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return createPortal(children, document.body);
}

// ── Icons ──────────────
const Icons = {
  Search: () => (
    <svg
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
      className="w-5 h-5"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M21 21l-4.35-4.35M16.65 10.35A6.3 6.3 0 1110.35 4a6.3 6.3 0 016.3 6.3z"
      />
    </svg>
  ),
  Filter: () => (
    <svg
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
      className="w-4 h-4"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
      />
    </svg>
  ),
  Eye: () => (
    <svg
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
      className="w-4 h-4"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
      />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
      />
    </svg>
  ),
  EyeOff: () => (
    <svg
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
      className="w-4 h-4"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"
      />
    </svg>
  ),
  Spinner: () => (
    <svg
      className="animate-spin w-4 h-4 text-white mx-auto"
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
  SpinnerDark: () => (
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
  MoreHorizontal: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-4 h-4"
    >
      <circle cx="12" cy="12" r="1.5" />
      <circle cx="19" cy="12" r="1.5" />
      <circle cx="5" cy="12" r="1.5" />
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
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
    </svg>
  ),
  Key: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-4 h-4"
    >
      <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" />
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
  Reactivate: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-4 h-4"
    >
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
      <polyline points="22 4 12 14.01 9 11.01"></polyline>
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
};

// ── Generic Modal Component ────────────────────────────────────────────────
const Modal = ({ isOpen, onClose, title, subtitle, children }: any) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-0">
      <div
        className="absolute inset-0 bg-gray-900/40 dark:bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden relative z-10 animate-in fade-in zoom-in-95 duration-200 border border-gray-100 dark:border-gray-800">
        <div className="px-8 py-6 border-b border-gray-100 dark:border-gray-800/60 bg-gray-50/50 dark:bg-gray-800/20">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-xl font-extrabold text-gray-900 dark:text-gray-100 tracking-tight">
                {title}
              </h3>
              {subtitle && (
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1.5">
                  {subtitle}
                </p>
              )}
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-full w-8 h-8 flex items-center justify-center transition-colors"
            >
              &times;
            </button>
          </div>
        </div>
        <div className="p-8">{children}</div>
      </div>
    </div>
  );
};

// ── Super Admin Management View ────────────────────────────────────────────
function SuperAdminDashboard({ adminData }: { adminData: any }) {
  const [admins, setAdmins] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // View Controls
  const [activeTab, setActiveTab] = useState<"active" | "archived">("active");
  const [searchTerm, setSearchTerm] = useState("");
  const [positionFilter, setPositionFilter] = useState("All");

  // Action Menu State (Triple Dots)
  const [actionMenuState, setActionMenuState] = useState<{
    id: string;
    x: number;
    y: number;
    admin: any;
    isUpwards?: boolean;
  } | null>(null);

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [isConfirmPasswordModalOpen, setIsConfirmPasswordModalOpen] =
    useState(false);
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [isArchiveModalOpen, setIsArchiveModalOpen] = useState(false);

  const [selectedAdmin, setSelectedAdmin] = useState<any>(null);

  // Error handling
  const [positionError, setPositionError] = useState("");
  const [addError, setAddError] = useState("");
  const [editError, setEditError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Forms state
  const [addForm, setAddForm] = useState({
    email: "",
    userName: "",
    firstName: "",
    lastName: "",
    position: "",
    passWord: "",
  });
  const [editForm, setEditForm] = useState({
    email: "",
    userName: "",
    firstName: "",
    lastName: "",
    position: "",
  });
  const [newPassword, setNewPassword] = useState("");

  const fetchAdmins = async () => {
    try {
      setIsLoading(true);
      const res = await fetch(`${API_URL}/api/super-admin/admins`, {
        headers: {
          Authorization: `Bearer ${HF_API_TOKEN}`,
          "Cache-Control": "no-cache",
        },
      });
      const data = await res.json();
      if (data.success) {
        setAdmins(data.admins);
      }
    } catch (err) {
      console.error("Failed to fetch admins:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAdmins();
  }, []);

  // Listen to scrolls to close the action dropdown cleanly
  useEffect(() => {
    const handleScroll = () => {
      if (actionMenuState) {
        setActionMenuState(null);
      }
    };
    window.addEventListener("scroll", handleScroll, true);
    return () => window.removeEventListener("scroll", handleScroll, true);
  }, [actionMenuState]);

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError("");

    if (isForbiddenSuperAdminRole(addForm.position)) {
      setPositionError(
        "Super Admin accounts cannot be created here. They must be provisioned directly in the database.",
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/api/super-admin/admins`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({
          ...addForm,
          adminAccountId: adminData?.accountId,
          adminUserName: adminData?.userName,
          adminPosition: adminData?.position,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setAddError(data.error || "Failed to create account.");
      } else {
        setIsAddModalOpen(false);
        setPositionError("");
        setAddError("");
        fetchAdmins();
        setAddForm({
          email: "",
          userName: "",
          firstName: "",
          lastName: "",
          position: "",
          passWord: "",
        });
      }
    } catch (err) {
      console.error(err);
      setAddError("A server error occurred. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditError("");

    if (!selectedAdmin) return;
    if (isForbiddenSuperAdminRole(editForm.position)) {
      setPositionError(
        "Assigning the Super Admin role is restricted to direct database configuration.",
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(
        `${API_URL}/api/super-admin/admins/${selectedAdmin._id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${HF_API_TOKEN}`,
          },
          body: JSON.stringify({
            ...editForm,
            adminAccountId: adminData?.accountId,
            adminUserName: adminData?.userName,
            adminPosition: adminData?.position,
          }),
        },
      );

      const data = await res.json();

      if (!res.ok) {
        setEditError(data.error || "Failed to update account.");
      } else {
        setIsEditModalOpen(false);
        setPositionError("");
        setEditError("");
        fetchAdmins();
      }
    } catch (err) {
      console.error(err);
      setEditError("A server error occurred. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChangePassword = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!selectedAdmin) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(
        `${API_URL}/api/super-admin/admins/${selectedAdmin._id}/password`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${HF_API_TOKEN}`,
          },
          body: JSON.stringify({
            newPassword,
            adminAccountId: adminData?.accountId,
            adminUserName: adminData?.userName,
            adminPosition: adminData?.position,
          }),
        },
      );
      if (res.ok) {
        setIsPasswordModalOpen(false);
        setIsConfirmPasswordModalOpen(false);
        setNewPassword("");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!selectedAdmin) return;
    setIsSubmitting(true);
    const newStatus =
      selectedAdmin.status === "active" ? "restricted" : "active";
    try {
      const res = await fetch(
        `${API_URL}/api/super-admin/admins/${selectedAdmin._id}/status`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${HF_API_TOKEN}`,
          },
          body: JSON.stringify({
            status: newStatus,
            adminAccountId: adminData?.accountId,
            adminUserName: adminData?.userName,
            adminPosition: adminData?.position,
          }),
        },
      );
      if (res.ok) {
        setIsStatusModalOpen(false);
        fetchAdmins();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleArchiveAccount = async () => {
    if (!selectedAdmin) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(
        `${API_URL}/api/super-admin/admins/${selectedAdmin._id}/status`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${HF_API_TOKEN}`,
          },
          body: JSON.stringify({
            status: "archived",
            adminAccountId: adminData?.accountId,
            adminUserName: adminData?.userName,
            adminPosition: adminData?.position,
          }),
        },
      );
      if (res.ok) {
        setIsArchiveModalOpen(false);
        fetchAdmins();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const uniquePositions = [
    "All",
    ...Array.from(new Set(admins.map((a) => a.position).filter(Boolean))),
  ];

  const filteredAdmins = admins.filter((admin) => {
    if (activeTab === "active" && admin.status === "archived") return false;
    if (activeTab === "archived" && admin.status !== "archived") return false;

    const searchLower = searchTerm.toLowerCase();
    const matchesSearch =
      admin.userName?.toLowerCase().includes(searchLower) ||
      admin.email?.toLowerCase().includes(searchLower) ||
      admin.firstName?.toLowerCase().includes(searchLower) ||
      admin.lastName?.toLowerCase().includes(searchLower) ||
      admin.accountId?.toLowerCase().includes(searchLower);

    if (!matchesSearch) return false;
    if (positionFilter !== "All" && admin.position !== positionFilter)
      return false;
    return true;
  });

  const isAddPositionInvalid = isForbiddenSuperAdminRole(addForm.position);
  const isEditPositionInvalid = isForbiddenSuperAdminRole(editForm.position);

  return (
    <div className="bg-white dark:bg-gray-900 rounded-2xl p-8 border border-gray-100 dark:border-gray-800 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.1)] w-full min-h-[500px] relative">
      {/* ── Floating Action Menu (Triple Dots Dropdown) ── */}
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
            className="fixed z-[110] bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-600 py-1 flex flex-col animate-in fade-in zoom-in-95 duration-150 cursor-default min-w-[160px]"
            style={{
              left: actionMenuState.x,
              ...(actionMenuState.isUpwards
                ? { bottom: window.innerHeight - actionMenuState.y }
                : { top: actionMenuState.y }),
            }}
          >
            {/* Always Available Action (if not archived) */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                setSelectedAdmin(actionMenuState.admin);
                setNewPassword(generateSecurePassword());
                setShowPassword(false);
                setIsPasswordModalOpen(true);
                setActionMenuState(null);
              }}
              className="flex items-center gap-2 w-full px-4 py-2.5 text-[11px] font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white transition-colors"
            >
              <Icons.Key /> Reset Password
            </button>

            {/* Condition: Not Self AND Not attempting to edit a Super Admin role AND Not Archived */}
            {actionMenuState.admin.accountId !== adminData?.accountId &&
              !isForbiddenSuperAdminRole(
                actionMenuState.admin.position || "",
              ) && (
                <>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedAdmin(actionMenuState.admin);
                      setPositionError("");
                      setEditError("");
                      setEditForm({
                        firstName: actionMenuState.admin.firstName,
                        lastName: actionMenuState.admin.lastName,
                        userName: actionMenuState.admin.userName,
                        email: actionMenuState.admin.email || "",
                        position: actionMenuState.admin.position,
                      });
                      setIsEditModalOpen(true);
                      setActionMenuState(null);
                    }}
                    className="flex items-center gap-2 w-full px-4 py-2.5 text-[11px] font-bold text-gray-700 dark:text-gray-200 hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-blue-600 transition-colors"
                  >
                    <Icons.PencilEdit /> Edit Details
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedAdmin(actionMenuState.admin);
                      setIsStatusModalOpen(true);
                      setActionMenuState(null);
                    }}
                    className={`flex items-center gap-2 w-full px-4 py-2.5 text-[11px] font-bold transition-colors ${
                      actionMenuState.admin.status === "active"
                        ? "text-gray-700 dark:text-gray-200 hover:bg-orange-50 dark:hover:bg-orange-900/20 hover:text-orange-600"
                        : "text-gray-700 dark:text-gray-200 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 hover:text-emerald-600"
                    }`}
                  >
                    {actionMenuState.admin.status === "active" ? (
                      <Icons.Restrict />
                    ) : (
                      <Icons.Reactivate />
                    )}
                    {actionMenuState.admin.status === "active"
                      ? "Restrict Access"
                      : "Reactivate Access"}
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedAdmin(actionMenuState.admin);
                      setIsArchiveModalOpen(true);
                      setActionMenuState(null);
                    }}
                    className="flex items-center gap-2 w-full px-4 py-2.5 text-[11px] font-bold text-gray-700 dark:text-gray-200 hover:bg-rose-50 dark:hover:bg-rose-900/20 hover:text-rose-600 transition-colors"
                  >
                    <Icons.Archive /> Archive Account
                  </button>
                </>
              )}
          </div>
        </ClientPortal>
      )}
      {/* ──────────────────────────────────────────────────────── */}

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight">
            Admin Control Panel
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Supervise and manage system administrative accounts.
          </p>
        </div>
        <button
          onClick={() => {
            setPositionError("");
            setAddError("");
            setShowPassword(false);
            setAddForm({ ...addForm, passWord: generateSecurePassword() });
            setIsAddModalOpen(true);
          }}
          className="bg-[#bc3243] hover:bg-[#9d2937] text-white px-5 py-2.5 rounded-lg text-sm font-bold transition-all shadow-md shadow-red-500/20 flex items-center gap-2"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M12 4v16m8-8H4"
            ></path>
          </svg>
          Register New Admin
        </button>
      </div>

      <div className="flex border-b border-gray-200 dark:border-gray-800 mb-6">
        <button
          onClick={() => setActiveTab("active")}
          className={`pb-3 px-6 text-sm font-bold transition-colors ${activeTab === "active" ? "border-b-2 border-[#bc3243] text-[#bc3243] dark:text-red-400" : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"}`}
        >
          Active Accounts
        </button>
        <button
          onClick={() => setActiveTab("archived")}
          className={`pb-3 px-6 text-sm font-bold transition-colors ${activeTab === "archived" ? "border-b-2 border-[#bc3243] text-[#bc3243] dark:text-red-400" : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"}`}
        >
          Archived Accounts
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="flex-1 relative">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gray-400">
            <Icons.Search />
          </div>
          <input
            type="text"
            placeholder="Search by username, email, name, or account ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-[#bc3243]/20 focus:border-[#bc3243] outline-none transition-all text-sm dark:text-white"
          />
        </div>
        <div className="relative min-w-[200px]">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gray-400">
            <Icons.Filter />
          </div>
          <select
            value={positionFilter}
            onChange={(e) => setPositionFilter(e.target.value)}
            className="w-full pl-10 pr-10 py-2.5 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-[#bc3243]/20 focus:border-[#bc3243] outline-none transition-all text-sm dark:text-white appearance-none"
          >
            {uniquePositions.map((pos) => (
              <option key={pos} value={pos}>
                {pos}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-gray-50 dark:bg-gray-800/50 text-gray-500 dark:text-gray-400 font-bold uppercase text-[10px] tracking-wider">
            <tr>
              <th className="px-6 py-4">Account ID</th>
              <th className="px-6 py-4">Credentials</th>
              <th className="px-6 py-4">Position</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {isLoading ? (
              <tr>
                <td colSpan={5} className="text-center py-12">
                  <Icons.SpinnerDark />
                </td>
              </tr>
            ) : filteredAdmins.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-12 text-gray-500">
                  {searchTerm !== ""
                    ? "No accounts match your search."
                    : "No accounts found in this category."}
                </td>
              </tr>
            ) : (
              filteredAdmins.map((admin) => (
                <tr
                  key={admin._id}
                  className={`hover:bg-gray-50/50 dark:hover:bg-gray-800/20 transition-colors ${actionMenuState?.id === admin._id ? "bg-red-50/30 dark:bg-red-900/10" : ""}`}
                >
                  <td className="px-6 py-4 font-mono text-xs text-gray-500 dark:text-gray-400">
                    {admin.accountId}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="font-bold text-gray-900 dark:text-gray-100">
                        {admin.userName}
                      </span>
                      <span className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        {admin.email || "No email"} • {admin.firstName}{" "}
                        {admin.lastName}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-bold ${admin.position?.toLowerCase().includes("super") ? "bg-purple-50 text-purple-700 dark:bg-purple-900/20 dark:text-purple-400 border border-purple-100 dark:border-purple-800/30" : "bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400 border border-blue-100 dark:border-blue-800/30"}`}
                    >
                      {admin.position || "Admin"}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold ${admin.status === "active" ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800/30" : admin.status === "restricted" ? "bg-orange-50 text-orange-700 dark:bg-orange-900/20 dark:text-orange-400 border border-orange-100 dark:border-orange-800/30" : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400 border border-gray-200 dark:border-gray-700"}`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${admin.status === "active" ? "bg-emerald-500" : admin.status === "restricted" ? "bg-orange-500" : "bg-gray-500"}`}
                      ></span>
                      {admin.status?.toUpperCase()}
                    </span>
                  </td>
                  <td className="px-6 py-4 flex gap-2 justify-center items-center">
                    {admin.accountId === adminData?.accountId && (
                      <span className="bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 font-bold px-2 py-1.5 rounded-md text-[10px] tracking-wider">
                        YOU
                      </span>
                    )}

                    {admin.status !== "archived" && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (actionMenuState?.id === admin._id) {
                            setActionMenuState(null);
                          } else {
                            const rect =
                              e.currentTarget.getBoundingClientRect();
                            const spaceBelow = window.innerHeight - rect.bottom;
                            setActionMenuState({
                              id: admin._id,
                              admin,
                              x: rect.right - 160,
                              y:
                                spaceBelow < 250
                                  ? rect.top - 4
                                  : rect.bottom + 4,
                              isUpwards: spaceBelow < 250,
                            });
                          }
                        }}
                        className="inline-flex items-center justify-center p-1.5 rounded-lg border transition-all text-gray-500 hover:text-[#bc3243] hover:bg-red-50 dark:hover:bg-red-900/20 border-gray-200 dark:border-gray-700 hover:border-[#bc3243]/30"
                        title="Actions"
                      >
                        <Icons.MoreHorizontal />
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setPositionError("");
          setAddError("");
        }}
        title="Register Administrator"
        subtitle="Create a new administrative account."
      >
        <form onSubmit={handleAddAdmin} className="flex flex-col gap-5">
          {addError && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 px-4 py-2.5 rounded-xl text-sm font-semibold">
              {addError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                First Name <span className="text-red-500">*</span>
              </label>
              <input
                required
                type="text"
                className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl outline-none text-sm dark:text-white"
                value={addForm.firstName}
                onChange={(e) =>
                  setAddForm({ ...addForm, firstName: e.target.value })
                }
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Last Name <span className="text-red-500">*</span>
              </label>
              <input
                required
                type="text"
                className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl outline-none text-sm dark:text-white"
                value={addForm.lastName}
                onChange={(e) =>
                  setAddForm({ ...addForm, lastName: e.target.value })
                }
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Email Address <span className="text-red-500">*</span>
            </label>
            <input
              required
              type="email"
              placeholder="admin@anchorai.site"
              className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl outline-none text-sm dark:text-white"
              value={addForm.email}
              onChange={(e) =>
                setAddForm({ ...addForm, email: e.target.value })
              }
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Username <span className="text-red-500">*</span>
            </label>
            <input
              required
              type="text"
              className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl outline-none text-sm dark:text-white"
              value={addForm.userName}
              onChange={(e) =>
                setAddForm({ ...addForm, userName: e.target.value })
              }
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Position <span className="text-red-500">*</span>
            </label>
            <input
              required
              type="text"
              list="admin-positions"
              className={`w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800/50 border rounded-xl outline-none text-sm dark:text-white ${isAddPositionInvalid || positionError ? "border-red-500 focus:ring-2 focus:ring-red-500/20" : "border-gray-200 dark:border-gray-700"}`}
              value={addForm.position}
              onChange={(e) => {
                setAddForm({ ...addForm, position: e.target.value });
                if (positionError) setPositionError("");
              }}
            />
            <datalist id="admin-positions">
              <option value="System Analyst Specialist" />
              <option value="Programmer Specialist" />
              <option value="Project Manager" />
              <option value="Thesis Advisor" />
              <option value="Admin" />
            </datalist>
            {(isAddPositionInvalid || positionError) && (
              <p className="text-xs text-red-500 font-semibold mt-1">
                {positionError ||
                  "Super Admin role cannot be assigned here. It must be created directly inside the database."}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              System Generated Password
            </label>
            <div className="relative">
              <input
                readOnly
                type={showPassword ? "text" : "password"}
                className="w-full pl-4 pr-12 py-2.5 bg-gray-100 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl outline-none text-sm dark:text-gray-300 font-mono text-gray-600 cursor-not-allowed select-all"
                value={addForm.passWord}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors p-1"
              >
                {showPassword ? <Icons.EyeOff /> : <Icons.Eye />}
              </button>
            </div>
            <p className="text-[10px] text-gray-500 mt-0.5">
              Secure credential will be emailed upon provision.
            </p>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || isAddPositionInvalid}
            className="w-full bg-[#bc3243] hover:bg-[#9d2937] disabled:opacity-50 disabled:cursor-not-allowed text-white py-3 rounded-xl font-bold mt-4 shadow-md transition-all flex items-center justify-center"
          >
            {isSubmitting ? <Icons.Spinner /> : "Provision Account"}
          </button>
        </form>
      </Modal>

      <Modal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setPositionError("");
          setEditError("");
        }}
        title="Edit Administrator"
        subtitle={`Updating records for @${selectedAdmin?.userName}`}
      >
        <form onSubmit={handleEditAdmin} className="flex flex-col gap-5">
          {editError && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 px-4 py-2.5 rounded-xl text-sm font-semibold">
              {editError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                First Name
              </label>
              <input
                required
                type="text"
                className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl outline-none text-sm dark:text-white"
                value={editForm.firstName}
                onChange={(e) =>
                  setEditForm({ ...editForm, firstName: e.target.value })
                }
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Last Name
              </label>
              <input
                required
                type="text"
                className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl outline-none text-sm dark:text-white"
                value={editForm.lastName}
                onChange={(e) =>
                  setEditForm({ ...editForm, lastName: e.target.value })
                }
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Email Address
            </label>
            <input
              required
              type="email"
              className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl outline-none text-sm dark:text-white"
              value={editForm.email}
              onChange={(e) =>
                setEditForm({ ...editForm, email: e.target.value })
              }
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Username
            </label>
            <input
              required
              type="text"
              className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl outline-none text-sm dark:text-white"
              value={editForm.userName}
              onChange={(e) =>
                setEditForm({ ...editForm, userName: e.target.value })
              }
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Position
            </label>
            <input
              required
              type="text"
              list="admin-positions"
              className={`w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800/50 border rounded-xl outline-none text-sm dark:text-white ${isEditPositionInvalid || positionError ? "border-red-500 focus:ring-2 focus:ring-red-500/20" : "border-gray-200 dark:border-gray-700"}`}
              value={editForm.position}
              onChange={(e) => {
                setEditForm({ ...editForm, position: e.target.value });
                if (positionError) setPositionError("");
              }}
            />
            {(isEditPositionInvalid || positionError) && (
              <p className="text-xs text-red-500 font-semibold mt-1">
                {positionError ||
                  "Super Admin role cannot be assigned here. It must be configured directly inside the database."}
              </p>
            )}
          </div>
          <button
            type="submit"
            disabled={isSubmitting || isEditPositionInvalid}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white py-3 rounded-xl font-bold mt-4 shadow-md transition-all flex items-center justify-center"
          >
            {isSubmitting ? <Icons.Spinner /> : "Save Changes"}
          </button>
        </form>
      </Modal>

      <Modal
        isOpen={isPasswordModalOpen}
        onClose={() => setIsPasswordModalOpen(false)}
        title="Reset Password"
        subtitle={`Generate a new secure credential for @${selectedAdmin?.userName}`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setIsConfirmPasswordModalOpen(true);
          }}
          className="flex flex-col gap-5"
        >
          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              System Generated Password
            </label>
            <div className="relative">
              <input
                readOnly
                type={showPassword ? "text" : "password"}
                className="w-full pl-4 pr-12 py-2.5 bg-gray-100 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl outline-none text-sm dark:text-gray-300 font-mono text-gray-600 cursor-not-allowed select-all"
                value={newPassword}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors p-1"
              >
                {showPassword ? <Icons.EyeOff /> : <Icons.Eye />}
              </button>
            </div>
            <p className="text-[10px] text-gray-500 mt-0.5">
              The new credential will be immediately emailed to the admin.
            </p>
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-[#bc3243] hover:bg-[#9d2937] text-white py-3 rounded-xl font-bold mt-2 shadow-md transition-all flex items-center justify-center"
          >
            {isSubmitting ? <Icons.Spinner /> : "Enforce New Password"}
          </button>
        </form>
      </Modal>

      <Modal
        isOpen={isConfirmPasswordModalOpen}
        onClose={() => setIsConfirmPasswordModalOpen(false)}
        title="Confirm Password Change"
      >
        <div className="flex flex-col gap-6">
          <div className="p-4 bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-700 rounded-xl flex items-start gap-4">
            <div>
              <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                Are you sure you want to enforce the new password for{" "}
                <span className="font-bold text-gray-900 dark:text-white">
                  @{selectedAdmin?.userName}
                </span>
                ?
              </p>
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button
              onClick={() => setIsConfirmPasswordModalOpen(false)}
              className="px-5 py-2.5 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl font-bold transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={() => handleChangePassword()}
              disabled={isSubmitting}
              className="px-5 py-2.5 text-sm text-white rounded-xl font-bold transition-all shadow-md flex items-center justify-center min-w-[120px] bg-[#bc3243] hover:bg-[#9d2937] shadow-red-500/20"
            >
              {isSubmitting ? <Icons.Spinner /> : "Confirm Change"}
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={isStatusModalOpen}
        onClose={() => setIsStatusModalOpen(false)}
        title="Confirm Status Change"
      >
        <div className="flex flex-col gap-6">
          <div className="p-4 bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-700 rounded-xl flex items-start gap-4">
            <div
              className={`p-2 rounded-full mt-0.5 ${selectedAdmin?.status === "active" ? "bg-orange-100 text-orange-600 dark:bg-orange-900/30" : "bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30"}`}
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                ></path>
              </svg>
            </div>
            <div>
              <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                You are about to{" "}
                <b>
                  {selectedAdmin?.status === "active"
                    ? "restrict"
                    : "reactivate"}
                </b>{" "}
                the system privileges for{" "}
                <span className="font-bold text-gray-900 dark:text-white">
                  @{selectedAdmin?.userName}
                </span>
                .
              </p>
              {selectedAdmin?.status === "active" && (
                <p className="text-xs text-orange-600 mt-1">
                  This user will be immediately logged out and blocked from
                  logging into the dashboard.
                </p>
              )}
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button
              onClick={() => setIsStatusModalOpen(false)}
              className="px-5 py-2.5 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl font-bold transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleToggleStatus}
              disabled={isSubmitting}
              className={`px-5 py-2.5 text-sm text-white rounded-xl font-bold transition-all shadow-md flex items-center justify-center min-w-[120px] ${selectedAdmin?.status === "active" ? "bg-orange-600 hover:bg-orange-700 shadow-orange-500/20" : "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/20"}`}
            >
              {isSubmitting ? <Icons.Spinner /> : "Confirm Change"}
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={isArchiveModalOpen}
        onClose={() => setIsArchiveModalOpen(false)}
        title="Archive Administrator Account"
      >
        <div className="flex flex-col gap-6">
          <div className="p-4 bg-rose-50 dark:bg-rose-900/10 border border-rose-100 dark:border-rose-900/30 rounded-xl flex items-start gap-4">
            <div className="p-2 rounded-full mt-0.5 bg-rose-100 text-rose-600 dark:bg-rose-900/30">
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
            </div>
            <div>
              <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                You are about to permanently archive the account for{" "}
                <span className="font-bold text-gray-900 dark:text-white">
                  @{selectedAdmin?.userName}
                </span>
                .
              </p>
              <p className="text-xs text-rose-600 mt-2 font-medium">
                Warning: The account will be kept in the database but completely
                disabled from logging in. This action effectively deletes their
                system access permanently.
              </p>
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button
              onClick={() => setIsArchiveModalOpen(false)}
              className="px-5 py-2.5 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl font-bold transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleArchiveAccount}
              disabled={isSubmitting}
              className="px-5 py-2.5 text-sm text-white rounded-xl font-bold transition-all shadow-md flex items-center justify-center min-w-[120px] bg-rose-600 hover:bg-rose-700 shadow-rose-500/20"
            >
              {isSubmitting ? <Icons.Spinner /> : "Yes, Archive Account"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default function AdminAccountsCenterPage() {
  const [adminData, setAdminData] = useState<any>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    const stored = sessionStorage.getItem("adminData");
    if (stored) setAdminData(JSON.parse(stored));
    setIsInitializing(false);
  }, []);

  if (isInitializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white dark:bg-gray-900">
        <Icons.SpinnerDark />
      </div>
    );
  }

  return (
    <AdminSessionGuard>
      <SuperAdminDashboard adminData={adminData} />
    </AdminSessionGuard>
  );
}
