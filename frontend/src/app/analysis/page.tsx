"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { 
  BarChart3, 
  Sparkles, 
  Loader2, 
  FileText, 
  Briefcase, 
  ArrowRight, 
  X,
  Trash2
} from "lucide-react";
import { 
  analysisApi, 
  AnalysisResponse, 
  resumesApi, 
  jobsApi, 
  ResumeResponse, 
  JobResponse 
} from "@/lib/api";
import { toast } from "react-toastify";
import { AILoadingAnimation } from "@/components/AILoadingAnimation";
import { ConfirmModal } from "@/components/ConfirmModal";

export default function AnalysisPage() {
  const router = useRouter();

  const [analyses, setAnalyses] = useState<AnalysisResponse[]>([]);
  const [resumes, setResumes] = useState<ResumeResponse[]>([]);
  const [jobs, setJobs] = useState<JobResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Trigger Modal & Loading state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedResumeId, setSelectedResumeId] = useState<string>("");
  const [selectedJobId, setSelectedJobId] = useState<string>("");
  const [isTriggering, setIsTriggering] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        setIsLoading(true);
        const [analData, resData, jobData] = await Promise.all([
          analysisApi.list().catch(() => []),
          resumesApi.list().catch(() => []),
          jobsApi.list().catch(() => [])
        ]);
        setAnalyses(analData);
        setResumes(resData);
        setJobs(jobData);
        if (resData.length > 0) setSelectedResumeId(resData[0].id.toString());
        if (jobData.length > 0) setSelectedJobId(jobData[0].id.toString());
      } catch {
        toast.error("Failed to load analysis history.");
      } finally {
        setIsLoading(false);
      }
    }

    fetchData();
  }, []);

  const handleRunAnalysis = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedResumeId || !selectedJobId) {
      toast.warning("Please select both a resume and a target job description.");
      return;
    }

    setIsTriggering(true);
    setIsSuccess(false);

    try {
      // Direct call to real API endpoint with a minimum display delay (2.5s) for smooth UX
      const [result] = await Promise.all([
        analysisApi.create({
          resume_id: parseInt(selectedResumeId, 10),
          job_id: parseInt(selectedJobId, 10)
        }),
        new Promise((res) => setTimeout(res, 2500))
      ]);

      // Show brief success transition before redirecting
      setIsSuccess(true);
      await new Promise((res) => setTimeout(res, 700));

      toast.success("Analysis completed successfully!");
      setIsModalOpen(false);
      setIsTriggering(false);
      setIsSuccess(false);
      router.push(`/analysis/${result.id}`);
    } catch (err: unknown) {
      setIsTriggering(false);
      setIsSuccess(false);
      const errMsg = err instanceof Error ? err.message : "Failed to run analysis. Please try again.";
      toast.error(errMsg);
    }
  };

  const promptDeleteAnalysis = (e: React.MouseEvent, id: number) => {
    e.preventDefault();
    e.stopPropagation();
    setConfirmDeleteId(id);
  };

  const handleExecuteDeleteAnalysis = async () => {
    if (!confirmDeleteId) return;
    const id = confirmDeleteId;
    setConfirmDeleteId(null);

    setDeletingId(id);
    try {
      await analysisApi.delete(id);
      setAnalyses((prev) => prev.filter((a) => a.id !== id));
      toast.success("Analysis report deleted successfully.");
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : "Failed to delete analysis report.";
      toast.error(errMsg);
    } finally {
      setDeletingId(null);
    }
  };

  const getScoreBadge = (score: number) => {
    if (score >= 80) return "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800";
    if (score >= 65) return "bg-purple-50 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300 border-purple-200 dark:border-purple-800";
    return "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200 dark:border-amber-800";
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Resume Analysis Reports
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Evidence-based compatibility evaluations across skills, experience, education, ATS formatting, and projects.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-purple-600 hover:bg-purple-700 text-white transition-colors shadow-sm self-start sm:self-auto"
        >
          <Sparkles className="w-4 h-4" />
          Re-run Analysis
        </button>
      </div>

      {/* Loading State */}
      {isLoading ? (
        <div className="p-12 text-center flex flex-col items-center justify-center space-y-3 border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 shadow-sm">
          <Loader2 className="w-7 h-7 animate-spin text-purple-600" />
          <p className="text-xs text-slate-500">Loading analysis reports...</p>
        </div>
      ) : analyses.length === 0 ? (
        /* Empty State */
        <div className="p-12 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 text-center flex flex-col items-center justify-center space-y-3">
          <div className="w-12 h-12 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">No analyses generated yet</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
              Run your first compatibility analysis between an uploaded resume and target job to calculate fit scores.
            </p>
          </div>
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-purple-600 hover:bg-purple-700 text-white transition-colors shadow-sm"
          >
            Run Compatibility Analysis
          </button>
        </div>
      ) : (
        /* Analyses Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {analyses.map((anal) => (
            <div 
              key={anal.id}
              className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">
                    {new Date(anal.created_at).toLocaleDateString()}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${getScoreBadge(anal.overall_score)}`}>
                    {anal.overall_score}% {anal.result_json.score_label ? `(${anal.result_json.score_label})` : ""}
                  </span>
                </div>

                <div className="space-y-1">
                  <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Evaluation Context</p>
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                    <FileText className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                    <span>Resume ID: #{anal.resume_id}</span>
                  </div>
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                    <Briefcase className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    <span>Target Job ID: #{anal.job_id}</span>
                  </div>
                </div>

                {/* Score breakdown mini pills */}
                <div className="pt-1 flex flex-wrap gap-1 text-[10px]">
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    Skills: {anal.skill_score}%
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    Exp: {anal.experience_score}%
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    ATS: {anal.ats_score}%
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <button
                  onClick={(e) => promptDeleteAnalysis(e, anal.id)}
                  disabled={deletingId === anal.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors disabled:opacity-50"
                  title="Delete Analysis Report"
                >
                  {deletingId === anal.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="w-3.5 h-3.5" />
                  )}
                  <span>Delete</span>
                </button>
                <Link
                  href={`/analysis/${anal.id}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/50 transition-colors"
                >
                  View Full Report
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Run Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-sm">
          <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-purple-600" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Run Compatibility Analysis
                </h2>
              </div>
              <button
                onClick={() => !isTriggering && setIsModalOpen(false)}
                disabled={isTriggering}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isTriggering ? (
              <AILoadingAnimation isSuccess={isSuccess} />
            ) : (
              <form onSubmit={handleRunAnalysis} className="space-y-4 text-xs">
                <div className="space-y-1.5">
                  <label className="block font-semibold text-slate-700 dark:text-slate-300">
                    Select Resume *
                  </label>
                  {resumes.length > 0 ? (
                    <select
                      value={selectedResumeId}
                      onChange={(e) => setSelectedResumeId(e.target.value)}
                      disabled={isTriggering}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                    >
                      {resumes.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.filename} ({r.parsed_profile.name || "Candidate"})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <p className="text-red-500 italic">No uploaded resumes found. Please upload a PDF resume first.</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="block font-semibold text-slate-700 dark:text-slate-300">
                    Select Target Job *
                  </label>
                  {jobs.length > 0 ? (
                    <select
                      value={selectedJobId}
                      onChange={(e) => setSelectedJobId(e.target.value)}
                      disabled={isTriggering}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                    >
                      {jobs.map((j) => (
                        <option key={j.id} value={j.id}>
                          {j.title} at {j.company}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <p className="text-red-500 italic">No target jobs found. Please create a target job description first.</p>
                  )}
                </div>

                <div className="pt-3 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    disabled={isTriggering}
                    className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isTriggering || resumes.length === 0 || jobs.length === 0}
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-semibold shadow-sm disabled:opacity-50 transition-colors"
                  >
                    <Sparkles className="w-4 h-4" />
                    Run Analysis
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Confirm Delete Analysis Modal */}
      <ConfirmModal
        isOpen={!!confirmDeleteId}
        onClose={() => setConfirmDeleteId(null)}
        onConfirm={handleExecuteDeleteAnalysis}
        title="Delete Analysis Report"
        message="Are you sure you want to delete this compatibility analysis report? This action cannot be undone."
        confirmText="Delete Report"
        variant="danger"
      />
    </div>
  );
}

