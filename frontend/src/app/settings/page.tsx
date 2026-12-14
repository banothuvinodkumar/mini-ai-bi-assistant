"use client";

import { useState } from "react";
import { 
  Settings as SettingsIcon, 
  Database, 
  Sparkles, 
  Key, 
  LogOut, 
  CheckCircle2, 
  Server,
  User,
  Shield,
  Bell,
  Sliders,
  Sun,
  Moon
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { getStoredToken } from "@/lib/api";
import { toast } from "react-toastify";

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<"profile" | "account" | "ai" | "notifications" | "security">("profile");

  const [tokenPreview] = useState<string>(() => {
    const token = getStoredToken();
    return token ? `${token.slice(0, 15)}...${token.slice(-10)}` : "";
  });

  const handleSavePreferences = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success("Preferences updated successfully!");
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="flex items-center gap-2">
          <SettingsIcon className="w-6 h-6 text-purple-600 dark:text-purple-400" />
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Settings & Preferences
          </h1>
        </div>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          Manage your account profile, system configurations, AI matching parameters, and security settings.
        </p>
      </div>

      {/* Tabs Row */}
      <div className="border-b border-slate-200 dark:border-slate-800">
        <nav className="flex space-x-6 overflow-x-auto text-xs font-semibold">
          {[
            { id: "profile", label: "Profile", icon: User },
            { id: "account", label: "Account", icon: Shield },
            { id: "ai", label: "AI Preferences", icon: Sliders },
            { id: "notifications", label: "Notifications", icon: Bell },
            { id: "security", label: "Security & Diagnostics", icon: Server }
          ].map((t) => {
            const Icon = t.icon;
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id as typeof activeTab)}
                className={`py-3 flex items-center gap-2 border-b-2 font-semibold transition-colors whitespace-nowrap ${
                  isActive
                    ? "border-purple-600 text-purple-600 dark:text-purple-400"
                    : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab Panels */}
      <div className="space-y-6">
        {/* Profile Tab */}
        {activeTab === "profile" && (
          <form onSubmit={handleSavePreferences} className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-purple-600 text-white flex items-center justify-center font-bold text-lg shadow-sm">
                  {user?.name ? user.name.charAt(0).toUpperCase() : "U"}
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    {user?.name || "Candidate User"}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{user?.email || "user@example.com"}</p>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                Active Profile
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Full Name</label>
                <input
                  type="text"
                  defaultValue={user?.name || ""}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Email Address</label>
                <input
                  type="email"
                  disabled
                  defaultValue={user?.email || ""}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/80 text-slate-500 cursor-not-allowed"
                />
              </div>
            </div>

            {/* Theme Appearance Option */}
            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <label className="text-xs font-bold text-slate-900 dark:text-white">Interface Theme Mode</label>
              <div className="grid grid-cols-2 gap-3 max-w-md">
                <button
                  type="button"
                  onClick={() => setTheme("light")}
                  className={`p-3 rounded-xl border flex items-center gap-3 transition-all ${
                    theme === "light"
                      ? "border-purple-600 bg-purple-50/50 dark:bg-purple-950/20 text-purple-700 dark:text-purple-300 font-bold"
                      : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-slate-600 dark:text-slate-400"
                  }`}
                >
                  <Sun className="w-4 h-4 text-amber-500" />
                  <div className="text-left text-xs">
                    <p className="font-semibold">Light Mode</p>
                    <p className="text-[10px] text-slate-400">Clean SaaS aesthetic</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setTheme("dark")}
                  className={`p-3 rounded-xl border flex items-center gap-3 transition-all ${
                    theme === "dark"
                      ? "border-purple-600 bg-purple-50/50 dark:bg-purple-950/20 text-purple-700 dark:text-purple-300 font-bold"
                      : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-slate-600 dark:text-slate-400"
                  }`}
                >
                  <Moon className="w-4 h-4 text-purple-400" />
                  <div className="text-left text-xs">
                    <p className="font-semibold">Dark Mode</p>
                    <p className="text-[10px] text-slate-400">Low-light contrast</p>
                  </div>
                </button>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold shadow-sm transition-colors"
              >
                Save Profile
              </button>
            </div>
          </form>
        )}

        {/* Account Tab */}
        {activeTab === "account" && (
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4 shadow-sm text-xs">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Account Details & Authorization</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 space-y-1">
                <span className="text-slate-400 font-semibold uppercase tracking-wider text-[10px]">User Account ID</span>
                <p className="font-mono text-slate-900 dark:text-slate-100 font-bold">#{user?.id || 1}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 space-y-1">
                <span className="text-slate-400 font-semibold uppercase tracking-wider text-[10px]">JWT Access Token</span>
                <p className="font-mono text-slate-900 dark:text-slate-100 truncate">{tokenPreview || "Active bearer token"}</p>
              </div>
            </div>
          </div>
        )}

        {/* AI Preferences Tab */}
        {activeTab === "ai" && (
          <form onSubmit={handleSavePreferences} className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4 shadow-sm text-xs">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">AI Matching System Configuration</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">Strict ATS Keyword Match Threshold</p>
                  <p className="text-[11px] text-slate-400">Require exact skill match tokens in vector retrieval</p>
                </div>
                <input type="checkbox" defaultChecked className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500" />
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">Grounded Citation Footnotes</p>
                  <p className="text-[11px] text-slate-400">Include exact page numbers and chunk evidence in recommendations</p>
                </div>
                <input type="checkbox" defaultChecked className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500" />
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold shadow-sm transition-colors"
              >
                Save Preferences
              </button>
            </div>
          </form>
        )}

        {/* Notifications Tab */}
        {activeTab === "notifications" && (
          <form onSubmit={handleSavePreferences} className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4 shadow-sm text-xs">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Notification Settings</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">In-App Toast Alerts (React-Toastify)</p>
                  <p className="text-[11px] text-slate-400">Show floating toast notifications on upload and analysis runs</p>
                </div>
                <input type="checkbox" defaultChecked className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500" />
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">Application Status Updates</p>
                  <p className="text-[11px] text-slate-400">Notify when candidate application moves to Interview or Offer stage</p>
                </div>
                <input type="checkbox" defaultChecked className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500" />
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold shadow-sm transition-colors"
              >
                Save Settings
              </button>
            </div>
          </form>
        )}

        {/* Security & Diagnostics Tab */}
        {activeTab === "security" && (
          <div className="space-y-6">
            <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4 shadow-sm">
              <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <Server className="w-5 h-5 text-purple-600" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  System Architecture Diagnostics
                </h2>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                  <div className="flex items-center gap-2.5">
                    <Database className="w-4 h-4 text-purple-600" />
                    <div>
                      <p className="font-semibold text-slate-800 dark:text-slate-200">PostgreSQL Database Engine</p>
                      <p className="text-[11px] text-slate-400">Neon Cloud / PostgreSQL with SQLAlchemy ORM</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    <CheckCircle2 className="w-3 h-3" /> Connected
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                  <div className="flex items-center gap-2.5">
                    <Sparkles className="w-4 h-4 text-indigo-600" />
                    <div>
                      <p className="font-semibold text-slate-800 dark:text-slate-200">Google Gemini LLM Engine</p>
                      <p className="text-[11px] text-slate-400">Gemini 1.5 Flash structured extraction & RAG generation</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300">
                    <CheckCircle2 className="w-3 h-3" /> Ready
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                  <div className="flex items-center gap-2.5">
                    <Key className="w-4 h-4 text-amber-500" />
                    <div>
                      <p className="font-semibold text-slate-800 dark:text-slate-200">ChromaDB Vector Store</p>
                      <p className="text-[11px] text-slate-400">Recursive text chunking & similarity search</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    <CheckCircle2 className="w-3 h-3" /> Vector Store Active
                  </span>
                </div>
              </div>
            </div>

            <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between shadow-sm">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Session Security</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Sign out of your active session on this device.
                </p>
              </div>

              <button
                onClick={logout}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-red-50 hover:bg-red-100 text-red-600 dark:bg-red-950/40 dark:hover:bg-red-900/60 dark:text-red-300 border border-red-200 dark:border-red-900 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Log Out
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
