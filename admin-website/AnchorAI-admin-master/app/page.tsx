"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import MobileRestrictionModal from "@/components/MobileRestrictionModal";

// ── Constants ──────────────────────────────────────────────────────────────
const API_URL = "https://mrkbcn04-anchorai-backend.hf.space";
const CAPTCHA_API_URL = "https://mrkbcn04-captcha.hf.space";
const HF_API_TOKEN = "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";

// ── Icons ──────────────────────────────────────────────────────────────────
const EyeIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="w-4 h-4 text-gray-400"
  >
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
    <circle cx="12" cy="12" r="3"></circle>
  </svg>
);

const EyeOffIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="w-4 h-4 text-gray-400"
  >
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
    <line x1="1" y1="1" x2="23" y2="23"></line>
  </svg>
);

const ArrowRightIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="w-4 h-4"
  >
    <line x1="5" y1="12" x2="19" y2="12"></line>
    <polyline points="12 5 19 12 12 19"></polyline>
  </svg>
);

const SpinnerIcon = () => (
  <svg
    className="animate-spin w-4 h-4 text-inherit"
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
  >
    <circle
      className="opacity-25"
      cx="12"
      cy="12"
      r="10"
      stroke="currentColor"
      strokeWidth="4"
    ></circle>
    <path
      className="opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
    ></path>
  </svg>
);

export default function LoginPage() {
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState("");
  const [errors, setErrors] = useState({ username: "", password: "" });
  const [isRestrictedAccount, setIsRestrictedAccount] = useState(false);

  // ── Support Modal States ──────────────────────────────────────────────────
  const [isSupportModalOpen, setIsSupportModalOpen] = useState(false);
  const [captchaData, setCaptchaData] = useState<{
    sessionId: string;
    bgImage: string;
    pieceImage: string;
  } | null>(null);
  const [sliderPosition, setSliderPosition] = useState(0);
  const [isCaptchaLoading, setIsCaptchaLoading] = useState(false);

  const [supportForm, setSupportForm] = useState({
    email: "",
    username: "",
    fullName: "",
    position: "",
    message: "",
  });
  const [supportFormStatus, setSupportFormStatus] = useState({
    loading: false,
    success: false,
    error: "",
  });

  // ── Form Submission ──────────────────────────────────────────────────────
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    let isValid = true;
    const newErrors = { username: "", password: "" };

    if (!username.trim()) {
      newErrors.username = "Username is required";
      isValid = false;
    }
    if (!password.trim()) {
      newErrors.password = "Password is required";
      isValid = false;
    }

    setErrors(newErrors);
    setApiError("");
    setIsRestrictedAccount(false);

    if (!isValid) return;

    setIsLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/admin-login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({
          userName: username.trim(),
          passWord: password.trim(),
        }),
      });

      const contentType = response.headers.get("content-type");
      const isJson = contentType && contentType.includes("application/json");
      const data = isJson ? await response.json() : null;

      if (!response.ok) {
        if (
          response.status === 403 &&
          data?.message?.toLowerCase().includes("restricted")
        ) {
          setIsRestrictedAccount(true);
        } else {
          setApiError(data?.message || "Invalid username or password.");
        }
        setIsLoading(false);
        return;
      }

      if (!data) {
        setApiError("Unexpected server response. Please try again.");
        setIsLoading(false);
        return;
      }

      if (typeof window !== "undefined") {
        sessionStorage.setItem("adminData", JSON.stringify(data.admin));
      }
      sessionStorage.setItem("justLoggedIn", "true");
      router.push("/dashboard");
    } catch (error) {
      console.error("❌ Admin login error:", error);
      setApiError("Unable to connect to the server. Please try again.");
      setIsLoading(false);
    }
  };

  // ── Captcha Logic ────────────────────────────────────────────────────────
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

  const openSupportModal = () => {
    setSupportForm((prev) => ({ ...prev, username: username.trim() }));
    setIsSupportModalOpen(true);
    fetchNewCaptcha();
  };

  const handleSupportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!captchaData) {
      setSupportFormStatus({
        loading: false,
        success: false,
        error: "Security check is still loading. Please wait.",
      });
      return;
    }

    if (sliderPosition === 0) {
      setSupportFormStatus({
        loading: false,
        success: false,
        error: "Please solve the puzzle to verify you are human.",
      });
      return;
    }

    setSupportFormStatus({ loading: true, success: false, error: "" });

    try {
      const response = await fetch(`${API_URL}/api/admin/support-request`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({
          ...supportForm,
          captcha_session_id: captchaData.sessionId,
          captcha_user_x: sliderPosition,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setSupportFormStatus({ loading: false, success: true, error: "" });
        setSupportForm({
          email: "",
          username: username.trim(),
          fullName: "",
          position: "",
          message: "",
        });
        setTimeout(() => setIsSupportModalOpen(false), 3500);
      } else {
        setSupportFormStatus({
          loading: false,
          success: false,
          error: data.error || "Request failed. Pattern or position incorrect.",
        });
        fetchNewCaptcha();
      }
    } catch (error) {
      setSupportFormStatus({
        loading: false,
        success: false,
        error: "Network error. Please try again.",
      });
      fetchNewCaptcha();
    }
  };

  return (
    <>
      <MobileRestrictionModal />
      <div className="fixed inset-0 z-[100] flex w-full h-screen bg-white font-sans overflow-hidden">
        <style
          dangerouslySetInnerHTML={{
            __html: `
            @keyframes float-1 {
              0%, 100% { transform: translateY(0px) translateX(0px); }
              50% { transform: translateY(-20px) translateX(10px); }
            }
            @keyframes float-2 {
              0%, 100% { transform: translateY(0px) scale(1); }
              50% { transform: translateY(20px) scale(1.05); }
            }
            @keyframes float-3 {
              0%, 100% { transform: translateY(0px) translateX(0px); }
              50% { transform: translateY(-15px) translateX(-15px); }
            }
            .animate-float-1 { animation: float-1 7s ease-in-out infinite; }
            .animate-float-2 { animation: float-2 9s ease-in-out infinite; }
            .animate-float-3 { animation: float-3 11s ease-in-out infinite; }
          `,
          }}
        />

        {/* ── Left Red Panel ── */}
        <div className="relative hidden md:flex flex-col items-center justify-center w-5/12 bg-[#bc3243] overflow-hidden text-white">
          <div className="absolute top-[-5%] right-[10%] w-48 h-48 bg-white/10 rounded-full animate-float-1" />
          <div className="absolute top-[20%] left-[25%] w-10 h-10 bg-white/10 rounded-full animate-float-2" />
          <div className="absolute bottom-[35%] right-[25%] w-20 h-20 bg-white/10 rounded-full animate-float-3" />
          <div className="absolute bottom-[15%] left-[20%] w-16 h-16 bg-white/10 rounded-full animate-float-1" />
          <div className="absolute bottom-[-5%] left-[30%] w-32 h-32 bg-white/10 rounded-full animate-float-2" />
          <div className="absolute top-[35%] left-[-10%] w-40 h-40 bg-white/10 rounded-full animate-float-3" />

          <div className="relative z-10 flex flex-col items-center text-center px-8">
            <Image
              src="/images/anchorai-high-resolution-logo-transparent.png"
              alt="AnchorAI Logo"
              width={350}
              height={80}
              priority
              className="w-72 md:w-80 h-auto"
            />
            <p className="mt-4 text-white/90 font-medium tracking-wide">
              Admin Control Center
            </p>
          </div>
        </div>

        {/* ── Right White Panel (Form) ── */}
        <div className="flex flex-col items-center justify-center w-full md:w-7/12 p-8 lg:p-24 bg-white h-screen">
          <div className="w-full max-w-[380px]">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-gray-800">Welcome Back</h2>
              <p className="text-sm text-gray-500 mt-2">
                Sign in to your admin account
              </p>
            </div>

            {/* ── Standard API Error Banner ── */}
            {apiError && !isRestrictedAccount && (
              <div className="mb-5 px-4 py-3 rounded-md bg-red-50 border border-red-200 flex items-start gap-2">
                <svg
                  className="w-4 h-4 text-red-500 mt-0.5 shrink-0"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                    clipRule="evenodd"
                  />
                </svg>
                <p className="text-sm text-red-600 leading-tight">{apiError}</p>
              </div>
            )}

            {/* ── Restricted Account Error Banner ── */}
            {isRestrictedAccount && (
              <div className="mb-5 px-4 py-3 rounded-md bg-red-50 border border-red-200 flex items-start gap-2">
                <svg
                  className="w-4 h-4 text-red-500 mt-0.5 shrink-0"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                    clipRule="evenodd"
                  />
                </svg>
                <p className="text-sm text-red-600 leading-tight">
                  Account is restricted. Please contact{" "}
                  <button
                    onClick={openSupportModal}
                    className="font-semibold underline hover:text-[#bc3243] transition-colors"
                  >
                    Super Admin for assistance.
                  </button>
                </p>
              </div>
            )}

            <form onSubmit={handleLogin} className="flex flex-col gap-4">
              {/* Username Input */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                  Username
                </label>
                <input
                  type="text"
                  placeholder="Enter your username"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (errors.username) setErrors({ ...errors, username: "" });
                    if (apiError) setApiError("");
                    if (isRestrictedAccount) setIsRestrictedAccount(false);
                  }}
                  disabled={isLoading}
                  className={`w-full px-4 py-2.5 rounded-md border text-sm outline-none transition-colors bg-white disabled:opacity-60 disabled:cursor-not-allowed ${
                    errors.username
                      ? "border-red-500"
                      : "border-gray-300 focus:border-[#bc3243]"
                  }`}
                />
                {errors.username && (
                  <span className="text-xs text-red-500 mt-1">
                    {errors.username}
                  </span>
                )}
              </div>

              {/* Password Input */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errors.password)
                        setErrors({ ...errors, password: "" });
                      if (apiError) setApiError("");
                      if (isRestrictedAccount) setIsRestrictedAccount(false);
                    }}
                    disabled={isLoading}
                    className={`w-full px-4 py-2.5 pr-12 rounded-md border text-sm outline-none transition-colors bg-white disabled:opacity-60 disabled:cursor-not-allowed ${
                      errors.password
                        ? "border-red-500"
                        : "border-gray-300 focus:border-[#bc3243]"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={isLoading}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-gray-100 rounded-md transition-colors disabled:opacity-60"
                  >
                    {showPassword ? <EyeIcon /> : <EyeOffIcon />}
                  </button>
                </div>
                {errors.password && (
                  <span className="text-xs text-red-500 mt-1">
                    {errors.password}
                  </span>
                )}
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="mt-4 w-full bg-[#bc3243] hover:bg-[#a32b39] disabled:opacity-70 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-md text-sm transition-colors flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <>
                    <SpinnerIcon /> Signing in...
                  </>
                ) : (
                  <>
                    Sign In <ArrowRightIcon />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* ── Admin Support Request Modal (Resized & Desktop Responsive) ── */}
      {isSupportModalOpen && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm transition-opacity overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-md sm:max-w-lg shadow-2xl overflow-hidden my-auto max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-gray-100 flex justify-between items-center bg-[#bc3243]/5 shrink-0">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-gray-900">
                  Admin Support Request
                </h2>
                <p className="text-xs text-gray-500">
                  Submit a secure ticket to the Super Admin.
                </p>
              </div>
              <button
                onClick={() => setIsSupportModalOpen(false)}
                className="text-gray-400 hover:text-gray-700 transition-colors p-1"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            {/* Modal Form Content */}
            <div className="p-4 sm:p-5 overflow-y-auto flex-1">
              <form onSubmit={handleSupportSubmit} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                      Email Associated
                    </label>
                    <input
                      type="email"
                      required
                      value={supportForm.email}
                      onChange={(e) =>
                        setSupportForm({
                          ...supportForm,
                          email: e.target.value,
                        })
                      }
                      className="w-full px-3 py-1.5 rounded-md border border-gray-300 focus:border-[#bc3243] text-xs outline-none transition-colors"
                      placeholder="admin@anchorai.site"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                      Username
                    </label>
                    <input
                      type="text"
                      required
                      value={supportForm.username}
                      onChange={(e) =>
                        setSupportForm({
                          ...supportForm,
                          username: e.target.value,
                        })
                      }
                      className="w-full px-3 py-1.5 rounded-md border border-gray-300 text-xs outline-none bg-gray-50 text-gray-600"
                      placeholder="Your username"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={supportForm.fullName}
                      onChange={(e) =>
                        setSupportForm({
                          ...supportForm,
                          fullName: e.target.value,
                        })
                      }
                      className="w-full px-3 py-1.5 rounded-md border border-gray-300 focus:border-[#bc3243] text-xs outline-none transition-colors"
                      placeholder="e.g. John Doe"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                      Position
                    </label>
                    <input
                      type="text"
                      required
                      value={supportForm.position}
                      onChange={(e) =>
                        setSupportForm({
                          ...supportForm,
                          position: e.target.value,
                        })
                      }
                      className="w-full px-3 py-1.5 rounded-md border border-gray-300 focus:border-[#bc3243] text-xs outline-none transition-colors"
                      placeholder="e.g. System Analyst"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                    Request Message
                  </label>
                  <textarea
                    required
                    value={supportForm.message}
                    onChange={(e) =>
                      setSupportForm({
                        ...supportForm,
                        message: e.target.value,
                      })
                    }
                    rows={2}
                    className="w-full px-3 py-1.5 rounded-md border border-gray-300 focus:border-[#bc3243] text-xs outline-none transition-colors resize-none"
                    placeholder="Describe your request..."
                  />
                </div>

                {/* Compact Security Verification */}
                <div className="bg-gray-50 p-3 rounded-xl border border-gray-200 flex flex-col items-center">
                  <div className="w-full flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                      Security Verification
                    </span>
                    <button
                      type="button"
                      onClick={fetchNewCaptcha}
                      disabled={isCaptchaLoading}
                      className="text-[10px] font-bold text-[#bc3243] hover:text-[#a32b39] flex items-center gap-1 transition-colors"
                    >
                      {isCaptchaLoading ? (
                        <SpinnerIcon />
                      ) : (
                        <svg
                          className="w-3 h-3"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                          />
                        </svg>
                      )}{" "}
                      Refresh Puzzle
                    </button>
                  </div>

                  <div className="relative w-[240px] h-[110px] bg-gray-200 rounded-lg overflow-hidden shadow-inner flex items-center justify-center">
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
                            left: `${(sliderPosition / 260) * 208}px`,
                            top: "38px",
                            transform: `rotate(${(sliderPosition / 260) * 360}deg)`,
                          }}
                          className="absolute w-[32px] h-[32px] select-none pointer-events-none z-10 drop-shadow-[0_4px_8px_rgba(0,0,0,0.6)] rounded-full border border-white/30"
                        />
                      </>
                    ) : (
                      <span className="text-xs text-gray-400 flex items-center gap-2">
                        <SpinnerIcon /> Loading security puzzle...
                      </span>
                    )}
                  </div>

                  <div className="w-[240px] mt-2">
                    <div className="flex justify-between text-[9px] text-gray-500 mb-1 font-bold uppercase tracking-wider">
                      <span>Drag to align pattern</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="260"
                      value={sliderPosition}
                      onChange={(e) =>
                        setSliderPosition(Number(e.target.value))
                      }
                      className="w-full accent-[#bc3243] cursor-pointer h-1.5 bg-gray-200 rounded-lg appearance-none"
                    />
                  </div>
                </div>

                {supportFormStatus.success && (
                  <div className="p-2 bg-green-50 border border-green-200 text-green-700 text-xs font-medium rounded-md text-center">
                    Support request sent successfully!
                  </div>
                )}
                {supportFormStatus.error && (
                  <div className="p-2 bg-red-50 border border-red-200 text-red-600 text-xs font-medium rounded-md text-center">
                    {supportFormStatus.error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={supportFormStatus.loading}
                  className="w-full bg-[#bc3243] hover:bg-[#a32b39] text-white font-semibold py-2.5 rounded-md text-xs transition-colors flex items-center justify-center gap-2 disabled:opacity-70 shadow-md"
                >
                  {supportFormStatus.loading ? (
                    <>
                      <SpinnerIcon /> Sending Request...
                    </>
                  ) : (
                    "Submit Support Request"
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
