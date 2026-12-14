"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { 
  Sparkles, 
  FileText, 
  Briefcase, 
  BarChart3, 
  ClipboardList, 
  Upload, 
  Plus, 
  ArrowRight, 
  Loader2,
  TrendingUp
} from "lucide-react";
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from "recharts";
import { 
  analysisApi, 
  AnalysisResponse, 
  resumesApi, 
  jobsApi, 
  applicationsApi,
  ResumeResponse, 
  JobResponse,
  ApplicationResponse 
} from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { UploadResumeModal } from "@/components/UploadResumeModal";
import { toast } from "react-toastify";

export default function Dashboard() {
  const router = useRouter();
  const { user } = useAuth();

  const [analyses, setAnalyses] = useState<AnalysisResponse[]>([]);
  const [resumes, setResumes] = useState<ResumeResponse[]>([]);
  const [jobs, setJobs] = useState<JobResponse[]>([]);
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Upload Resume Modal
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);

  // New Analysis Modal State
  const [isAnalysisModalOpen, setIsAnalysisModalOpen] = useState(false);
  const [selectedResumeId, setSelectedResumeId] = useState<string>("");
  const [selectedJobId, setSelectedJobId] = useState<string>("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const loadDashboardData = async () => {
    try {
      setIsLoading(true);
      const [analData, resData, jobData, appData] = await Promise.all([
        analysisApi.list().catch(() => []),
        resumesApi.list().catch(() => []),
        jobsApi.list().catch(() => []),
        applicationsApi.list().catch(() => [])
      ]);

      setAnalyses(analData);
      setResumes(resData);
      setJobs(jobData);
      setApplications(appData);

      if (resData.length > 0) setSelectedResumeId(resData[0].id.toString());
      if (jobData.length > 0) setSelectedJobId(jobData[0].id.toString());
    } catch {
      toast.error("Failed to sync dashboard data.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    Promise.all([
      analysisApi.list().catch(() => []),
      resumesApi.list().catch(() => []),
      jobsApi.list().catch(() => []),
      applicationsApi.list().catch(() => [])
    ]).then(([analData, resData, jobData, appData]) => {
      if (isMounted) {
        setAnalyses(analData);
        setResumes(resData);
        setJobs(jobData);
        setApplications(appData);
        if (resData.length > 0) setSelectedResumeId(resData[0].id.toString());
        if (jobData.length > 0) setSelectedJobId(jobData[0].id.toString());
        setIsLoading(false);
      }
    }).catch(() => {
      if (isMounted) setIsLoading(false);
    });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleRunAnalysis = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedResumeId || !selectedJobId) {
      toast.warning("Please select both a resume and a target job.");
      return;
    }

    setIsAnalyzing(true);
    const toastId = toast.loading("Processing AI compatibility analysis...");

    try {
      const result = await analysisApi.create({
        resume_id: parseInt(selectedResumeId, 10),
        job_id: parseInt(selectedJobId, 10)
      });
      
      toast.update(toastId, {
        render: "Analysis complete! Redirecting...",
        type: "success",
        isLoading: false,
        autoClose: 2000
      });
      setIsAnalysisModalOpen(false);
      router.push(`/analysis/${result.id}`);
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : "Analysis failed.";
      toast.update(toastId, {
        render: errMsg,
        type: "error",
        isLoading: false,
        autoClose: 4000
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Calculate real average score
  const avgMatchScore = analyses.length > 0
    ? Math.round(analyses.reduce((acc, a) => acc + a.overall_score, 0) / analyses.length)
    : 0;

  const latestAnalysis = analyses.length > 0 ? analyses[0] : null;

  // Chart data built from actual analyses or empty
  const trendData = analyses.slice().reverse().map((a, idx) => ({
    name: `Run #${idx + 1}`,
    score: a.overall_score,
    date: new Date(a.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric" })
  }));

  return (
    <div className="space-y-6">
      {/* Upload Resume Modal */}
      <UploadResumeModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onSuccess={loadDashboardData}
      />

      {/* New Analysis Trigger Modal */}
      {isAnalysisModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-sm">
          <div className="relative w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-6">
            <div className="flex items-start justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Run Compatibility Analysis</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Select an uploaded resume and target job description to run LangGraph evaluation.
                </p>
              </div>
              <button
                onClick={() => setIsAnalysisModalOpen(false)}
                disabled={isAnalyzing}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleRunAnalysis} className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Select Resume</label>
                {resumes.length > 0 ? (
                  <select
                    value={selectedResumeId}
                    onChange={(e) => setSelectedResumeId(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                  >
                    {resumes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.filename} ({new Date(r.created_at).toLocaleDateString()})
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="p-3 rounded-xl border border-dashed border-purple-200 dark:border-purple-900/40 bg-purple-50/50 text-purple-700 dark:text-purple-300 flex items-center justify-between">
                    <span>No resumes uploaded yet.</span>
                    <button
                      type="button"
                      onClick={() => {
                        setIsAnalysisModalOpen(false);
                        setIsUploadModalOpen(true);
                      }}
                      className="font-bold underline"
                    >
                      Upload Resume
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Select Target Job</label>
                {jobs.length > 0 ? (
                  <select
                    value={selectedJobId}
                    onChange={(e) => setSelectedJobId(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                  >
                    {jobs.map((j) => (
                      <option key={j.id} value={j.id}>
                        {j.title} at {j.company}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="p-3 rounded-xl border border-dashed border-purple-200 dark:border-purple-900/40 bg-purple-50/50 text-purple-700 dark:text-purple-300 flex items-center justify-between">
                    <span>No jobs added yet.</span>
                    <Link href="/jobs/new" className="font-bold underline">
                      Add Job
                    </Link>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAnalysisModalOpen(false)}
                  disabled={isAnalyzing}
                  className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isAnalyzing || resumes.length === 0 || jobs.length === 0}
                  className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-semibold flex items-center gap-2 disabled:opacity-50"
                >
                  {isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  {isAnalyzing ? "Analyzing..." : "Start Analysis"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Good morning, {user?.name || "Candidate"}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Here&apos;s an overview of your career matching activity and AI analysis metrics.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsUploadModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <Upload className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
            Upload Resume
          </button>
          <button
            onClick={() => setIsAnalysisModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-purple-600 hover:bg-purple-700 text-white transition-colors shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            New Analysis
          </button>
        </div>
      </div>

      {/* 4 Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Resumes Stat Card */}
        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Uploaded Resumes</span>
            <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">{resumes.length}</span>
            <Link href="/resume" className="text-xs text-purple-600 dark:text-purple-400 font-semibold hover:underline">
              View all →
            </Link>
          </div>
        </div>

        {/* Jobs Analyzed Stat Card */}
        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Target Jobs</span>
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400">
              <Briefcase className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">{jobs.length}</span>
            <Link href="/jobs" className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold hover:underline">
              Manage jobs →
            </Link>
          </div>
        </div>

        {/* Average Match Stat Card */}
        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Average Match</span>
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              {avgMatchScore > 0 ? `${avgMatchScore}%` : "—"}
            </span>
            <span className="text-xs text-slate-400">{analyses.length} total runs</span>
          </div>
        </div>

        {/* Applications Stat Card */}
        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Applications Tracked</span>
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400">
              <ClipboardList className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">{applications.length}</span>
            <Link href="/applications" className="text-xs text-blue-600 dark:text-blue-400 font-semibold hover:underline">
              Tracker →
            </Link>
          </div>
        </div>
      </div>

      {/* Main Two-Column Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (8 cols): Recent Analyses */}
        <div className="lg:col-span-8 space-y-6">
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                Recent Analyses
              </h2>
              <Link href="/analysis" className="text-xs text-purple-600 dark:text-purple-400 font-semibold hover:underline">
                View all ({analyses.length})
              </Link>
            </div>

            {isLoading ? (
              <div className="flex items-center justify-center py-12 text-slate-400 space-x-2">
                <Loader2 className="w-5 h-5 animate-spin text-purple-600" />
                <span className="text-xs">Loading analyses...</span>
              </div>
            ) : analyses.length === 0 ? (
              <div className="text-center py-10 space-y-3">
                <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
                  <BarChart3 className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">No analyses generated yet</p>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Choose an uploaded resume and target job to calculate your first AI compatibility score.
                  </p>
                </div>
                <button
                  onClick={() => setIsAnalysisModalOpen(true)}
                  className="px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-semibold hover:bg-purple-700 transition-colors"
                >
                  Generate First Analysis
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {analyses.slice(0, 5).map((a) => (
                  <div
                    key={a.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border border-slate-100 dark:border-slate-800 hover:border-purple-200 dark:hover:border-purple-900/50 hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 ${
                          a.overall_score >= 80
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                            : a.overall_score >= 65
                            ? "bg-purple-50 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300 border border-purple-200 dark:border-purple-800"
                            : "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                        }`}
                      >
                        {a.overall_score}%
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-white">
                          Analysis #{a.id} — {a.result_json.score_label || "Compatibility Run"}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          Evaluated on {new Date(a.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 self-end sm:self-center">
                      <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {a.result_json.score_label || "Match"}
                      </span>
                      <Link
                        href={`/analysis/${a.id}`}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-800 text-xs font-semibold transition-colors flex items-center gap-1"
                      >
                        Details <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Match Score Trends Chart Card */}
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Match Score Trends</h3>
            {trendData.length < 2 ? (
              <div className="text-center py-8 text-xs text-slate-400 space-y-1">
                <p className="font-semibold text-slate-600 dark:text-slate-300">Insufficient historical trend data</p>
                <p>Run at least 2 analyses to unlock score progress charts.</p>
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData}>
                    <defs>
                      <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#94a3b8" }} />
                    <YAxis domain={[0, 100]} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#94a3b8" }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#ffffff",
                        borderRadius: "12px",
                        border: "1px solid #e2e8f0",
                        fontSize: "12px",
                        boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1)"
                      }}
                    />
                    <Area type="monotone" dataKey="score" stroke="#7c3aed" strokeWidth={2.5} fillOpacity={1} fill="url(#scoreGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        {/* Right Column (4 cols): Career Match Overview Score Card */}
        <div className="lg:col-span-4 space-y-6">
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Career Match Overview</h3>

            <div className="text-center p-6 rounded-xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/30 space-y-1">
              <span className="text-4xl font-extrabold text-purple-700 dark:text-purple-300">
                {latestAnalysis ? `${latestAnalysis.overall_score}%` : "—"}
              </span>
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {latestAnalysis ? latestAnalysis.result_json.score_label || "Strong Match" : "No Analysis Yet"}
              </p>
              <p className="text-[11px] text-slate-500">
                {latestAnalysis ? "Latest LangGraph Compatibility Score" : "Run an analysis to view match breakdown."}
              </p>
            </div>

            {/* Score Component Progress Bars */}
            <div className="space-y-3.5 text-xs">
              <div className="space-y-1">
                <div className="flex justify-between font-medium">
                  <span className="text-slate-700 dark:text-slate-300">Skills Alignment (40%)</span>
                  <span className="font-bold text-slate-900 dark:text-white">{latestAnalysis ? `${latestAnalysis.skill_score}%` : "—"}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-purple-600 rounded-full transition-all"
                    style={{ width: `${latestAnalysis ? latestAnalysis.skill_score : 0}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between font-medium">
                  <span className="text-slate-700 dark:text-slate-300">Experience Alignment (25%)</span>
                  <span className="font-bold text-slate-900 dark:text-white">{latestAnalysis ? `${latestAnalysis.experience_score}%` : "—"}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-indigo-600 rounded-full transition-all"
                    style={{ width: `${latestAnalysis ? latestAnalysis.experience_score : 0}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between font-medium">
                  <span className="text-slate-700 dark:text-slate-300">ATS Keywords (15%)</span>
                  <span className="font-bold text-slate-900 dark:text-white">{latestAnalysis ? `${latestAnalysis.ats_score}%` : "—"}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 rounded-full transition-all"
                    style={{ width: `${latestAnalysis ? latestAnalysis.ats_score : 0}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between font-medium">
                  <span className="text-slate-700 dark:text-slate-300">Projects & Portfolio (10%)</span>
                  <span className="font-bold text-slate-900 dark:text-white">{latestAnalysis ? `${latestAnalysis.project_score}%` : "—"}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-blue-600 rounded-full transition-all"
                    style={{ width: `${latestAnalysis ? latestAnalysis.project_score : 0}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between font-medium">
                  <span className="text-slate-700 dark:text-slate-300">Education Alignment (10%)</span>
                  <span className="font-bold text-slate-900 dark:text-white">{latestAnalysis ? `${latestAnalysis.education_score}%` : "—"}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-amber-600 rounded-full transition-all"
                    style={{ width: `${latestAnalysis ? latestAnalysis.education_score : 0}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Quick AI Advice Notice */}
          <div className="p-5 rounded-2xl border border-purple-100 dark:border-purple-900/30 bg-purple-50/40 dark:bg-purple-950/20 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-purple-900 dark:text-purple-300">
              <Sparkles className="w-4 h-4 text-purple-600" /> AI Career Recommendation
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {latestAnalysis?.result_json.recommendations?.[0]?.suggested_improvement ||
                "Upload a resume and add target job descriptions to receive tailored ATS optimization suggestions."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
