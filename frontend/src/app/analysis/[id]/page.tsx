"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ArrowLeft, 
  Sparkles, 
  BarChart3, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  Code, 
  Briefcase, 
  FileText, 
  Search,
  BookOpen,
  GraduationCap,
  FolderGit2,
  Target,
  Trash2
} from "lucide-react";
import { analysisApi, AnalysisResponse, resumesApi, jobsApi, ResumeResponse, JobResponse } from "@/lib/api";
import { ConfirmModal } from "@/components/ConfirmModal";
import { toast } from "react-toastify";

export default function DetailedAnalysisPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const resolvedParams = use(params);
  const analysisId = parseInt(resolvedParams.id, 10);

  const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null);
  const [resume, setResume] = useState<ResumeResponse | null>(null);
  const [job, setJob] = useState<JobResponse | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"overview" | "skills" | "experience" | "ats" | "recommendations" | "sources">("overview");

  // RAG Search State
  const [ragQuery, setRagQuery] = useState("skills experience qualifications");
  const [ragResults, setRagResults] = useState<Array<{ id: string; content: string; metadata: Record<string, unknown>; score: number; citation: string }>>([]);
  const [isSearchingRag, setIsSearchingRag] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        setIsLoading(true);
        const analData = await analysisApi.get(analysisId);
        setAnalysis(analData);

        // Fetch related resume and job details
        const [resData, jobData] = await Promise.all([
          resumesApi.get(analData.resume_id).catch(() => null),
          jobsApi.get(analData.job_id).catch(() => null)
        ]);

        setResume(resData);
        setJob(jobData);
      } catch {
        toast.error("Failed to load analysis result.");
      } finally {
        setIsLoading(false);
      }
    }

    loadData();
  }, [analysisId]);

  const promptDeleteReport = () => {
    if (!analysis) return;
    setIsConfirmOpen(true);
  };

  const handleExecuteDeleteReport = async () => {
    if (!analysis) return;
    setIsConfirmOpen(false);

    setIsDeleting(true);
    try {
      await analysisApi.delete(analysis.id);
      toast.success("Analysis report deleted successfully.");
      router.push("/analysis");
    } catch (err: unknown) {
      setIsDeleting(false);
      const errMsg = err instanceof Error ? err.message : "Failed to delete analysis report.";
      toast.error(errMsg);
    }
  };

  const executeRagSearch = async (resumeId: number, query: string) => {
    if (!query.trim()) return;
    setIsSearchingRag(true);
    try {
      const results = await resumesApi.search(resumeId, query.trim());
      setRagResults(results);
    } catch {
      toast.error("Failed to search RAG chunks.");
    } finally {
      setIsSearchingRag(false);
    }
  };

  const handleRagSearch = () => {
    if (!analysis) return;
    executeRagSearch(analysis.resume_id, ragQuery);
  };

  if (isLoading) {
    return (
      <div className="p-12 text-center flex flex-col items-center justify-center space-y-3 border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 max-w-4xl mx-auto my-8 shadow-sm">
        <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
        <p className="text-xs font-semibold text-slate-500">Evaluating compatibility report graph...</p>
      </div>
    );
  }

  if (!analysis) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <Link href="/analysis" className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-600 hover:underline">
          <ArrowLeft className="w-4 h-4" /> Back to Analyses
        </Link>
        <div className="p-6 rounded-2xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-400 text-xs">
          Analysis report not found.
        </div>
      </div>
    );
  }

  const score = analysis.overall_score;
  const label = analysis.result_json.score_label || "Strong Match";

  const getScoreBadge = (s: number) => {
    if (s >= 80) return "text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800";
    if (s >= 65) return "text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/50 border-purple-200 dark:border-purple-800";
    return "text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800";
  };

  // Breakdown component definitions for animated render
  const breakdownItems = [
    {
      name: "Skills Alignment",
      weight: "40% Weight",
      score: analysis.skill_score,
      icon: Code,
      color: "from-purple-600 to-violet-600",
      trackColor: "bg-purple-100 dark:bg-purple-950/40",
      badge: "bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800",
    },
    {
      name: "Experience Alignment",
      weight: "25% Weight",
      score: analysis.experience_score,
      icon: Briefcase,
      color: "from-indigo-600 to-blue-600",
      trackColor: "bg-indigo-100 dark:bg-indigo-950/40",
      badge: "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800",
    },
    {
      name: "ATS Keywords",
      weight: "15% Weight",
      score: analysis.ats_score,
      icon: Target,
      color: "from-emerald-500 to-teal-600",
      trackColor: "bg-emerald-100 dark:bg-emerald-950/40",
      badge: "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
    },
    {
      name: "Projects & Portfolio",
      weight: "10% Weight",
      score: analysis.project_score,
      icon: FolderGit2,
      color: "from-blue-500 to-cyan-600",
      trackColor: "bg-blue-100 dark:bg-blue-950/40",
      badge: "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800",
    },
    {
      name: "Education Alignment",
      weight: "10% Weight",
      score: analysis.education_score,
      icon: GraduationCap,
      color: "from-amber-500 to-orange-600",
      trackColor: "bg-amber-100 dark:bg-amber-950/40",
      badge: "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800",
    },
  ];

  // SVG Gauge calculations
  const circumference = 2 * Math.PI * 52;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <Link href="/analysis" className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Resume Analysis Report
              </h1>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${getScoreBadge(score)}`}>
                {label} ({score}%)
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {resume ? resume.filename : "Resume"} vs {job ? `${job.title} at ${job.company}` : "Target Job"}
            </p>
          </div>
        </div>

        <button
          onClick={promptDeleteReport}
          disabled={isDeleting}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors disabled:opacity-50 self-start sm:self-auto"
        >
          {isDeleting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Trash2 className="w-4 h-4" />
          )}
          <span>Delete Report</span>
        </button>
      </div>

      {/* Official Score Disclaimer Banner */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-xs text-slate-600 dark:text-slate-300 flex items-start gap-3">
        <AlertCircle className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold text-slate-900 dark:text-white">ATS-Style Resume Compatibility Disclaimer</p>
          <p className="text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
            {analysis.result_json.disclaimer || "This score is an AI-generated compatibility estimate and does not represent an employer's actual ATS score or guarantee employment."}
          </p>
        </div>
      </div>

      {/* Score Header Card & Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Animated Circular Score Gauge Card (4 cols) */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="lg:col-span-4 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col items-center justify-center text-center space-y-4 shadow-sm"
        >
          <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">
            Overall Match Score
          </span>

          <div className="relative w-40 h-40 flex items-center justify-center">
            {/* Background Glow */}
            <div className="absolute inset-2 rounded-full bg-purple-500/10 blur-xl animate-pulse" />

            {/* Animated SVG Circle Ring */}
            <svg className="w-36 h-36 -rotate-90 transform" viewBox="0 0 120 120">
              <circle
                cx="60"
                cy="60"
                r="52"
                className="stroke-slate-100 dark:stroke-slate-800"
                strokeWidth="10"
                fill="transparent"
              />
              <motion.circle
                cx="60"
                cy="60"
                r="52"
                className="stroke-purple-600 dark:stroke-purple-500"
                strokeWidth="10"
                strokeLinecap="round"
                fill="transparent"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset }}
                transition={{ duration: 1.2, ease: "easeOut" }}
              />
            </svg>

            {/* Inner Ring Score Text */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center space-y-0.5">
              <motion.span
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.3 }}
                className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight"
              >
                {score}%
              </motion.span>
              <span className="text-[10px] font-bold text-purple-600 dark:text-purple-400 uppercase tracking-widest">
                {label}
              </span>
            </div>
          </div>

          <p className="text-xs text-slate-400 max-w-xs leading-relaxed">
            Evaluated by LangGraph agent compatibility graph
          </p>
        </motion.div>

        {/* Redesigned Animated Score Component Breakdown Panel (8 cols) */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="lg:col-span-8 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4 shadow-sm flex flex-col justify-between"
        >
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Score Component Breakdown</h2>
              <p className="text-[11px] text-slate-400">Evaluated weight distribution across candidate profile vector sections</p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-300 border border-purple-200/60 dark:border-purple-800">
              100% Total Model Weight
            </span>
          </div>
          
          <div className="space-y-3.5 text-xs">
            {breakdownItems.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.name}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.35, delay: 0.15 + idx * 0.08 }}
                  whileHover={{ x: 3 }}
                  className="p-3 rounded-2xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-800/30 space-y-2 hover:border-purple-200 dark:hover:border-purple-900/50 transition-colors"
                >
                  <div className="flex items-center justify-between font-semibold">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-7 h-7 rounded-xl flex items-center justify-center bg-gradient-to-r ${item.color} text-white shadow-sm shrink-0`}>
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-slate-800 dark:text-slate-200 font-bold">{item.name}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-200/60 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300">
                        {item.weight}
                      </span>
                    </div>

                    <span className={`px-2.5 py-0.5 rounded-lg text-xs font-extrabold border ${item.badge}`}>
                      {item.score}%
                    </span>
                  </div>

                  {/* Smooth Animated Width Bar */}
                  <div className={`w-full ${item.trackColor} h-2.5 rounded-full overflow-hidden p-0.5 border border-slate-200/40 dark:border-slate-700/30`}>
                    <motion.div
                      initial={{ width: "0%" }}
                      animate={{ width: `${item.score}%` }}
                      transition={{ duration: 1, delay: 0.3 + idx * 0.1, ease: "easeOut" }}
                      className={`h-full bg-gradient-to-r ${item.color} rounded-full shadow-sm`}
                    />
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      </div>

      {/* Navigation Tabs */}
      <div className="border-b border-slate-200 dark:border-slate-800">
        <nav className="flex space-x-6 overflow-x-auto text-xs font-semibold">
          {[
            { id: "overview", label: "Overview", icon: BarChart3 },
            { id: "skills", label: "Skill Matching", icon: Code },
            { id: "experience", label: "Experience", icon: Briefcase },
            { id: "ats", label: "ATS-Style Resume Analysis", icon: FileText },
            { id: "recommendations", label: "Recommendations", icon: Sparkles },
            { id: "sources", label: "Sources & Citations", icon: BookOpen }
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  const nextTab = tab.id as typeof activeTab;
                  setActiveTab(nextTab);
                  if (nextTab === "sources" && analysis && ragResults.length === 0) {
                    executeRagSearch(analysis.resume_id, ragQuery);
                  }
                }}
                className={`py-3 flex items-center gap-2 border-b-2 font-semibold transition-colors whitespace-nowrap ${
                  isActive
                    ? "border-purple-600 text-purple-600 dark:text-purple-400"
                    : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab Content Panels with Smooth AnimatePresence */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25 }}
          className="space-y-6"
        >
          {/* Tab 1: Overview */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2">
                  <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Matched Skills</span>
                  <p className="text-2xl font-bold text-slate-900 dark:text-white">{analysis.result_json.matched_skills.length}</p>
                  <p className="text-xs text-slate-400">Direct candidate evidence verified</p>
                </div>

                <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2">
                  <span className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider">Partial Skills</span>
                  <p className="text-2xl font-bold text-slate-900 dark:text-white">{analysis.result_json.partial_skills.length}</p>
                  <p className="text-xs text-slate-400">Implicit technical experience</p>
                </div>

                <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2">
                  <span className="text-xs font-semibold text-red-600 dark:text-red-400 uppercase tracking-wider">Missing Skills</span>
                  <p className="text-2xl font-bold text-slate-900 dark:text-white">{analysis.result_json.missing_skills.length}</p>
                  <p className="text-xs text-slate-400">Target job requirements to learn</p>
                </div>
              </div>

              {/* Quick Recommendations Preview */}
              <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Top Recommendations</h3>
                <div className="space-y-3">
                  {analysis.result_json.recommendations.slice(0, 2).map((rec, idx) => (
                    <div key={idx} className="p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/20 text-xs space-y-1">
                      <div className="flex items-center justify-between font-bold text-slate-900 dark:text-white">
                        <span>{rec.title}</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          rec.priority === "High" ? "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300" : "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
                        }`}>
                          {rec.priority} Priority
                        </span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-300">{rec.explanation}</p>
                      <p className="text-purple-600 dark:text-purple-400 font-semibold pt-1">Action: {rec.suggested_improvement}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Skills */}
          {activeTab === "skills" && (
            <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-6">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Skill Matching Analysis</h3>

              {/* Matched */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> Matched Skills ({analysis.result_json.matched_skills.length})
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {analysis.result_json.matched_skills.map((skill, idx) => (
                    <span key={idx} className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              {/* Partial */}
              {analysis.result_json.partial_skills.length > 0 && (
                <div className="space-y-2 pt-2">
                  <span className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4" /> Partial Skills ({analysis.result_json.partial_skills.length})
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {analysis.result_json.partial_skills.map((skill, idx) => (
                      <span key={idx} className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 text-xs font-semibold">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Missing */}
              <div className="space-y-2 pt-2">
                <span className="text-xs font-semibold text-red-600 dark:text-red-400 uppercase tracking-wider flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4" /> Missing Skills ({analysis.result_json.missing_skills.length})
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {analysis.result_json.missing_skills.length > 0 ? (
                    analysis.result_json.missing_skills.map((skill, idx) => (
                      <span key={idx} className="px-2.5 py-1 rounded-lg bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 text-xs font-semibold">
                        {skill}
                      </span>
                    ))
                  ) : (
                    <p className="text-xs text-slate-400 italic">No missing core technical skills detected!</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Tab 3: Experience */}
          {activeTab === "experience" && (
            <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Experience Alignment</h3>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 text-xs space-y-2">
                <div className="flex items-center justify-between font-bold text-slate-900 dark:text-white">
                  <span>Experience Score</span>
                  <span className="text-purple-600">{analysis.experience_score}%</span>
                </div>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  {analysis.result_json.experience_match.reasoning || "Work history alignment evaluated against target job description."}
                </p>
              </div>
            </div>
          )}

          {/* Tab 4: ATS */}
          {activeTab === "ats" && (
            <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">ATS-Style Resume Analysis</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/20 space-y-1">
                  <p className="font-semibold text-slate-800 dark:text-slate-200">Keyword Coverage</p>
                  <p className="text-2xl font-bold text-purple-600">{analysis.result_json.ats_analysis.keyword_coverage || 75}%</p>
                </div>
                <div className="p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/20 space-y-1">
                  <p className="font-semibold text-slate-800 dark:text-slate-200">Section Structure</p>
                  <p className="text-slate-600 dark:text-slate-300">{analysis.result_json.ats_analysis.section_structure || "Standard parseable headings"}</p>
                </div>
              </div>
            </div>
          )}

          {/* Tab 5: Recommendations */}
          {activeTab === "recommendations" && (
            <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Recommendations</h3>
              <div className="space-y-4">
                {analysis.result_json.recommendations.map((rec, idx) => (
                  <div key={idx} className="p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/20 text-xs space-y-2">
                    <div className="flex items-center justify-between font-bold text-slate-900 dark:text-white">
                      <span className="text-sm">{rec.title}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        rec.priority === "High" ? "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300" : "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
                      }`}>
                        {rec.priority} Priority
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{rec.explanation}</p>
                    <p className="text-slate-500"><strong className="text-slate-700 dark:text-slate-200">Why it matters:</strong> {rec.why_it_matters}</p>
                    <p className="text-purple-600 dark:text-purple-400 font-semibold pt-1">Suggested Action: {rec.suggested_improvement}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tab 6: Sources */}
          {activeTab === "sources" && (
            <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4 text-xs">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Sources & Citations</h3>
              
              <div className="flex gap-2">
                <input
                  type="text"
                  value={ragQuery}
                  onChange={(e) => setRagQuery(e.target.value)}
                  placeholder="Search resume sections..."
                  className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-slate-100"
                />
                <button
                  onClick={handleRagSearch}
                  disabled={isSearchingRag}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5"
                >
                  {isSearchingRag ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                  Search
                </button>
              </div>

              <div className="space-y-3">
                {ragResults.length > 0 ? (
                  ragResults.map((chunk, idx) => (
                    <div key={idx} className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/20 space-y-1">
                      <div className="flex items-center justify-between font-semibold text-purple-600 dark:text-purple-400">
                        <span>{chunk.citation}</span>
                        <span className="text-[10px] text-slate-400 font-normal">Score: {chunk.score}</span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed font-mono text-[11px] bg-white dark:bg-slate-900 p-2 rounded-lg border border-slate-100 dark:border-slate-800">
                        {chunk.content}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="text-slate-400 italic">No vector chunks retrieved for current query.</p>
                )}
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Confirm Delete Report Modal */}
      <ConfirmModal
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={handleExecuteDeleteReport}
        title="Delete Analysis Report"
        message="Are you sure you want to delete this compatibility analysis report? This action cannot be undone."
        confirmText="Delete Report"
        variant="danger"
        isLoading={isDeleting}
      />
    </div>
  );
}
