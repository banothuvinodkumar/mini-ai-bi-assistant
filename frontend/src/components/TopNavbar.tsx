"use client";

import { useState, useEffect, useRef } from "react";
import { 
  Bell, 
  Search, 
  CheckCircle2, 
  LogOut, 
  FileText, 
  Briefcase, 
  BarChart3, 
  ClipboardList, 
  X, 
  ArrowRight,
  Sun,
  Moon
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import Link from "next/link";
import { resumesApi, jobsApi, analysisApi, applicationsApi, ResumeResponse, JobResponse, AnalysisResponse, ApplicationResponse } from "@/lib/api";

export function TopNavbar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const isDarkMode = theme === "dark";

  const [resumes, setResumes] = useState<ResumeResponse[]>([]);
  const [jobs, setJobs] = useState<JobResponse[]>([]);
  const [analyses, setAnalyses] = useState<AnalysisResponse[]>([]);
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);

  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let isMounted = true;

    async function loadSearchIndexes() {
      try {
        const [rData, jData, aData, appData] = await Promise.all([
          resumesApi.list().catch(() => []),
          jobsApi.list().catch(() => []),
          analysisApi.list().catch(() => []),
          applicationsApi.list().catch(() => [])
        ]);

        if (!isMounted) return;
        setResumes(rData);
        setJobs(jData);
        setAnalyses(aData);
        setApplications(appData);
      } catch {
        // Fallback silently
      }
    }

    loadSearchIndexes();

    return () => {
      isMounted = false;
    };
  }, []);

  // Keyboard shortcut for Cmd/Ctrl + K focus
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        setIsSearchOpen(true);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsSearchOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const q = searchQuery.toLowerCase().trim();

  const matchedResumes = q ? resumes.filter((r) => r.filename.toLowerCase().includes(q) || (r.parsed_profile.name && r.parsed_profile.name.toLowerCase().includes(q))) : [];
  const matchedJobs = q ? jobs.filter((j) => j.title.toLowerCase().includes(q) || j.company.toLowerCase().includes(q)) : [];
  const matchedAnalyses = q ? analyses.filter((a) => a.id.toString().includes(q) || (a.result_json.score_label && a.result_json.score_label.toLowerCase().includes(q))) : [];
  const matchedApplications = q ? applications.filter((app) => app.company.toLowerCase().includes(q) || app.title.toLowerCase().includes(q)) : [];

  const totalResults = matchedResumes.length + matchedJobs.length + matchedAnalyses.length + matchedApplications.length;

  return (
    <header className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 flex items-center justify-between sticky top-0 z-30">
      {/* Global Live Interactive Search Bar */}
      <div ref={searchRef} className="relative max-w-md w-full">
        <div className="relative w-full">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            ref={inputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setIsSearchOpen(true);
            }}
            onFocus={() => setIsSearchOpen(true)}
            placeholder="Search resumes, jobs, analyses..."
            className="w-full pl-10 pr-14 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-colors"
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
            {searchQuery ? (
              <button
                onClick={() => setSearchQuery("")}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 bg-slate-200/60 dark:bg-slate-700/60 rounded border border-slate-300 dark:border-slate-600">
                ⌘K
              </kbd>
            )}
          </div>
        </div>

        {/* Global Live Search Results Dropdown Popover */}
        {isSearchOpen && searchQuery.trim().length > 0 && (
          <div className="absolute top-12 left-0 w-full bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xl p-4 space-y-3 z-50 max-h-96 overflow-y-auto">
            <div className="flex items-center justify-between text-xs border-b border-slate-100 dark:border-slate-800 pb-2">
              <span className="font-semibold text-slate-500 uppercase tracking-wider text-[11px]">Search Results ({totalResults})</span>
              <span className="text-[10px] text-purple-600 dark:text-purple-400 font-semibold">Live Query Engine</span>
            </div>

            {totalResults === 0 ? (
              <p className="text-xs text-slate-400 text-center py-4">No matching records found for &quot;{searchQuery}&quot;.</p>
            ) : (
              <div className="space-y-3 text-xs">
                {/* Resumes */}
                {matchedResumes.length > 0 && (
                  <div className="space-y-1">
                    <p className="font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1 text-[11px]">
                      <FileText className="w-3 h-3" /> Resumes ({matchedResumes.length})
                    </p>
                    {matchedResumes.slice(0, 3).map((r) => (
                      <Link
                        key={r.id}
                        href="/resume"
                        onClick={() => setIsSearchOpen(false)}
                        className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                      >
                        <span className="font-medium text-slate-800 dark:text-slate-200">{r.filename}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                      </Link>
                    ))}
                  </div>
                )}

                {/* Target Jobs */}
                {matchedJobs.length > 0 && (
                  <div className="space-y-1">
                    <p className="font-bold text-blue-600 dark:text-blue-400 flex items-center gap-1 text-[11px]">
                      <Briefcase className="w-3 h-3" /> Target Jobs ({matchedJobs.length})
                    </p>
                    {matchedJobs.slice(0, 3).map((j) => (
                      <Link
                        key={j.id}
                        href="/jobs"
                        onClick={() => setIsSearchOpen(false)}
                        className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                      >
                        <div>
                          <p className="font-medium text-slate-800 dark:text-slate-200">{j.title}</p>
                          <p className="text-[10px] text-slate-400">{j.company}</p>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                      </Link>
                    ))}
                  </div>
                )}

                {/* Analyses */}
                {matchedAnalyses.length > 0 && (
                  <div className="space-y-1">
                    <p className="font-bold text-purple-600 dark:text-purple-400 flex items-center gap-1 text-[11px]">
                      <BarChart3 className="w-3 h-3" /> Analyses ({matchedAnalyses.length})
                    </p>
                    {matchedAnalyses.slice(0, 3).map((a) => (
                      <Link
                        key={a.id}
                        href={`/analysis/${a.id}`}
                        onClick={() => setIsSearchOpen(false)}
                        className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                      >
                        <span className="font-medium text-slate-800 dark:text-slate-200">Analysis #{a.id} ({a.overall_score}%)</span>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                      </Link>
                    ))}
                  </div>
                )}

                {/* Applications */}
                {matchedApplications.length > 0 && (
                  <div className="space-y-1">
                    <p className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 text-[11px]">
                      <ClipboardList className="w-3 h-3" /> Applications ({matchedApplications.length})
                    </p>
                    {matchedApplications.slice(0, 3).map((app) => (
                      <Link
                        key={app.id}
                        href="/applications"
                        onClick={() => setIsSearchOpen(false)}
                        className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                      >
                        <span className="font-medium text-slate-800 dark:text-slate-200">{app.title} at {app.company} ({app.status})</span>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right User & Status Controls */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Backend Status Indicator */}
        <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 text-xs font-medium">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
          <span>API Active</span>
        </div>

        {/* Theme Toggle Button */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
        >
          {isDarkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
        </button>

        {/* Notifications Button */}
        <button className="relative p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
          <Bell className="w-4 h-4" />
          <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-purple-600"></span>
        </button>

        {/* Profile Avatar & User Info */}
        {user ? (
          <div className="flex items-center gap-3 pl-3 border-l border-slate-200 dark:border-slate-800">
            <div className="w-8 h-8 rounded-full bg-purple-600 flex items-center justify-center text-white font-bold text-xs">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div className="hidden md:block text-left">
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 leading-none">{user.name}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Candidate</p>
            </div>
            <button
              onClick={logout}
              title="Logout"
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 pl-3 border-l border-slate-200 dark:border-slate-800">
            <Link
              href="/login"
              className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-purple-600 hover:bg-purple-700 text-white transition-colors"
            >
              Get Started
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
