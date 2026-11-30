"use client";

import React from "react";

interface HeaderProps {
  onOpenMobileMenu: () => void;
  adminName: string;
  adminEmail: string;
  adminRole: string;
  photoURL?: string | null;
  onSignOut: () => void;
}

export function Header({
  onOpenMobileMenu,
  adminName,
  adminEmail,
  adminRole,
  photoURL,
  onSignOut,
}: HeaderProps) {
  function formatRole(role: string): string {
    switch (role) {
      case "OWNER_ADMIN":
        return "Owner Admin";
      case "ADMIN":
        return "Administrator";
      case "TECH_MAINTENANCE":
        return "Technical Maintenance";
      default:
        return role;
    }
  }

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        {/* Mobile Hamburger Button */}
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 md:hidden focus:outline-none"
          aria-label="Open sidebar"
        >
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <div>
          <h1 className="text-lg font-bold text-slate-900 sm:text-xl">
            Transport Operations Overview
          </h1>
          <p className="hidden text-xs text-slate-500 sm:block">
            School Transport Management Portal • Live Operational Demo
          </p>
        </div>
      </div>

      {/* Header Right Profile & Action */}
      <div className="flex items-center gap-3">
        {/* Environment / Project Indicator */}
        <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-xs text-slate-600">
          <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
          <span>API Connected</span>
        </div>

        {/* Role Badge */}
        <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200">
          {formatRole(adminRole)}
        </span>

        {/* Profile Avatar & Sign Out */}
        <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
          {photoURL ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photoURL}
              alt={adminName || "Admin profile"}
              className="w-8 h-8 rounded-full border border-slate-200 object-cover"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-blue-900 text-white font-bold text-xs flex items-center justify-center uppercase">
              {(adminName || adminEmail || "A").slice(0, 2)}
            </div>
          )}

          <div className="hidden xl:block text-left">
            <p className="text-xs font-semibold text-slate-900 leading-tight">
              {adminName || "Administrator"}
            </p>
            <p className="text-[11px] text-slate-500 leading-tight">
              {adminEmail}
            </p>
          </div>

          <button
            type="button"
            onClick={onSignOut}
            className="ml-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-red-700 transition"
            title="Sign out of administration portal"
          >
            Sign Out
          </button>
        </div>
      </div>
    </header>
  );
}
