"use client";

import React, { useState, useEffect } from "react";
import AdminSessionGuard from "@/components/AdminSessionGuard";

interface AdminData {
  accountId: string;
  userName: string;
  firstName: string;
  lastName: string;
  position: string;
  dateCreated: string;
}

export default function AdminProfilePage() {
  const [adminData, setAdminData] = useState<AdminData | null>(null);

  useEffect(() => {
    const stored = sessionStorage.getItem("adminData");

    if (stored) {
      try {
        setAdminData(JSON.parse(stored));
      } catch {
        setAdminData(null);
      }
    }
  }, []);

  const lastLoginDate = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <AdminSessionGuard>
      <div className="p-6 md:p-10 max-w-4xl mx-auto w-full flex-col min-h-[80vh] relative">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-50">
            Admin Information
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Manage your personal information and account settings.
          </p>
        </div>

        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm p-6 md:p-8 flex flex-col gap-8">
          {/* Highlighted Position Section - The Star of the Page (Balanced) */}
          <div className="flex flex-col items-center justify-center p-6 bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-gray-100 dark:border-gray-700">
            <span className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-2">
              Role / Position
            </span>
            <span className="text-2xl md:text-3xl font-extrabold text-[#bc3243] text-center tracking-tight">
              {adminData?.position ?? "—"}
            </span>
          </div>

          {/* Admin Details Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-2">
            <div className="flex flex-col gap-1.5 border-b border-gray-100 dark:border-gray-700 pb-3">
              <span className="text-[11px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                First Name
              </span>
              <span className="text-base font-semibold text-gray-800 dark:text-gray-100">
                {adminData?.firstName ?? "—"}
              </span>
            </div>

            <div className="flex flex-col gap-1.5 border-b border-gray-100 dark:border-gray-700 pb-3">
              <span className="text-[11px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                Last Name
              </span>
              <span className="text-base font-semibold text-gray-800 dark:text-gray-100">
                {adminData?.lastName ?? "—"}
              </span>
            </div>

            <div className="flex flex-col gap-1.5 border-b border-gray-100 dark:border-gray-700 pb-3">
              <span className="text-[11px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                Username
              </span>
              <span className="text-base font-semibold text-gray-800 dark:text-gray-100">
                {adminData?.userName ?? "—"}
              </span>
            </div>

            <div className="flex flex-col gap-1.5 border-b border-gray-100 dark:border-gray-700 pb-3">
              <span className="text-[11px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                Account ID
              </span>
              <span className="text-base font-semibold text-gray-800 dark:text-gray-100">
                {adminData?.accountId ?? "—"}
              </span>
            </div>

            <div className="flex flex-col gap-1.5 border-b border-gray-100 dark:border-gray-700 pb-3 md:col-span-2">
              <span className="text-[11px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                Last Login Date
              </span>
              <span className="text-base font-semibold text-gray-800 dark:text-gray-100">
                {lastLoginDate}
              </span>
            </div>
          </div>
        </div>
      </div>
    </AdminSessionGuard>
  );
}
