"use client";

import { useEffect, useState } from "react";
import { onAuthStateChanged, signInWithPopup, signOut, User } from "firebase/auth";
import { auth, googleProvider } from "@/lib/firebase";
import { Sidebar, NavSection } from "@/components/Sidebar";
import { Header } from "@/components/Header";
import { StatCard } from "@/components/StatCard";
import { TransportOverview } from "@/components/TransportOverview";
import { PaymentOverview } from "@/components/PaymentOverview";
import { RecentActivity } from "@/components/RecentActivity";
import { DEMO_SUMMARY_STATS } from "@/lib/demo-data";

const API_URL = "https://school-transport-api.jjegede78.workers.dev";

interface AdminProfile {
  uid: string;
  role: string;
  email: string;
  displayName: string;
  photoURL: string | null;
}

export default function Home() {
  const [initializing, setInitializing] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [adminProfile, setAdminProfile] = useState<AdminProfile | null>(null);
  const [currentSection, setCurrentSection] = useState<NavSection>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Verify Firebase token against Cloudflare Worker /api/me
  async function verifyWithBackend(user: User): Promise<AdminProfile> {
    const idToken = await user.getIdToken();

    if (!idToken) {
      throw new Error("Authentication token could not be obtained from Firebase.");
    }

    const response = await fetch(`${API_URL}/api/me`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
    });

    const data = await response.json();

    if (response.status === 200 && data.authenticated) {
      return {
        uid: data.uid,
        role: data.role,
        email: user.email || "",
        displayName: user.displayName || user.email?.split("@")[0] || "Administrator",
        photoURL: user.photoURL,
      };
    } else if (response.status === 401) {
      throw new Error("Your Firebase session was rejected. Please sign in again.");
    } else if (response.status === 403) {
      throw new Error(
        "Your Google account is authenticated, but is not authorised as an administrator."
      );
    } else if (response.status === 503) {
      throw new Error(
        "The server encountered an authentication or authorization configuration problem."
      );
    } else {
      throw new Error(`Server request failed with HTTP ${response.status}.`);
    }
  }

  // Listen to Firebase auth state changes on mount
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setAdminProfile(null);
        setInitializing(false);
        return;
      }

      try {
        const profile = await verifyWithBackend(user);
        setAdminProfile(profile);
        setError("");
      } catch (err: unknown) {
        console.error("Initial session verification failed:", err);
        if (err instanceof Error) {
          setError(err.message);
        } else {
          setError("Failed to verify administrator authorization.");
        }
        setAdminProfile(null);
      } finally {
        setInitializing(false);
      }
    });

    return () => unsubscribe();
  }, []);

  async function handleGoogleSignIn() {
    setLoading(true);
    setError("");

    try {
      const result = await signInWithPopup(auth, googleProvider);
      const profile = await verifyWithBackend(result.user);
      setAdminProfile(profile);
      setError("");
    } catch (err: unknown) {
      console.error("Administrator sign-in failed:", err);

      if (
        typeof err === "object" &&
        err !== null &&
        "code" in err &&
        err.code === "auth/popup-closed-by-user"
      ) {
        setError("Sign-in was cancelled. Please try again.");
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Unable to authenticate. Please try again.");
      }
      setAdminProfile(null);
    } finally {
      setLoading(false);
    }
  }

  async function handleSignOut() {
    try {
      await signOut(auth);
    } catch (err) {
      console.error("Sign out error:", err);
    } finally {
      setAdminProfile(null);
      setCurrentSection("overview");
      setError("");
    }
  }

  // 1. Initial Loading Screen
  if (initializing) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-900 text-lg font-bold text-white shadow-sm animate-pulse">
            ST
          </div>
          <p className="text-sm font-semibold text-slate-800">
            Checking administrator credentials...
          </p>
          <p className="mt-1 text-xs text-slate-500">
            School Transport Management Portal
          </p>
        </div>
      </main>
    );
  }

  // 2. Unauthenticated Screen (Sign-in form)
  if (!adminProfile) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
        <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
          <div className="mb-8 text-center">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-900 text-xl font-bold text-white shadow-md shadow-blue-900/20">
              ST
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              School Transport
            </h1>

            <p className="mt-1 text-sm font-medium text-blue-800">
              Management System
            </p>

            <p className="mt-5 text-sm leading-6 text-slate-500">
              Sign in with your authorised Google account to access the
              transport administration portal.
            </p>
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="flex w-full items-center justify-center gap-3 rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 shadow-xs"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <svg className="w-4 h-4 animate-spin text-slate-500" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                </svg>
                Verifying authorization...
              </span>
            ) : (
              <>
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                Continue with Google
              </>
            )}
          </button>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-lg bg-red-50 border border-red-200 p-3.5 text-center text-sm text-red-700"
            >
              <p className="font-semibold text-xs uppercase tracking-wider text-red-800 mb-0.5">
                Authentication Error
              </p>
              {error}
            </div>
          )}

          <p className="mt-6 text-center text-xs leading-5 text-slate-400">
            Access is restricted to authorised transport administrators.
            Authentication does not itself grant administrative permissions.
          </p>
        </section>
      </main>
    );
  }

  // 3. Authenticated Dashboard Interface
  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row">
      {/* Sidebar Navigation */}
      <Sidebar
        currentSection={currentSection}
        onSelectSection={setCurrentSection}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        adminEmail={adminProfile.email}
        adminName={adminProfile.displayName}
        adminRole={adminProfile.role}
        photoURL={adminProfile.photoURL}
        onSignOut={handleSignOut}
      />

      {/* Main Content Area */}
      <div className="flex-1 md:pl-64 flex flex-col min-w-0">
        {/* Top Header */}
        <Header
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          adminName={adminProfile.displayName}
          adminEmail={adminProfile.email}
          adminRole={adminProfile.role}
          photoURL={adminProfile.photoURL}
          onSignOut={handleSignOut}
        />

        {/* Dashboard Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl w-full mx-auto">
          {/* Welcome & Demo Notice Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white p-4 sm:p-5 rounded-xl border border-slate-200/80 shadow-xs">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                Welcome back, {adminProfile.displayName}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Here is your school transport operations overview for today.
              </p>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200">
                <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                Pilot Demo Scope
              </span>
            </div>
          </div>

          {/* Section Navigation Notice (if user switches from overview) */}
          {currentSection !== "overview" && (
            <div className="bg-blue-50 border border-blue-200 p-4 rounded-xl flex items-center justify-between">
              <div className="text-xs sm:text-sm text-blue-900">
                Viewing <span className="font-bold capitalize">{currentSection}</span> section in demonstration mode. Full interactive editing will be unlocked in Phase 2.
              </div>
              <button
                type="button"
                onClick={() => setCurrentSection("overview")}
                className="text-xs font-semibold text-blue-700 hover:text-blue-900 underline ml-3"
              >
                Back to Overview
              </button>
            </div>
          )}

          {/* Key Summary Metric Cards */}
          <section aria-label="Summary Statistics">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {DEMO_SUMMARY_STATS.map((stat) => (
                <StatCard key={stat.id} stat={stat} />
              ))}
            </div>
          </section>

          {/* Transport Operations Fleet & Route Allocation */}
          <section aria-label="Fleet and Route Allocation">
            <TransportOverview />
          </section>

          {/* Grid: Payment Overview and Recent Operational Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <PaymentOverview />
            </div>

            <div className="lg:col-span-1">
              <RecentActivity />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
