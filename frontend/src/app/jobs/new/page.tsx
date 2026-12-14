"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { 
  ArrowLeft, 
  Sparkles, 
  Loader2, 
  CheckCircle2, 
  CheckSquare, 
  Code
} from "lucide-react";
import { jobsApi, JobResponse } from "@/lib/api";
import { toast } from "react-toastify";

export default function NewJobPage() {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");
  const [location, setLocation] = useState("Remote");
  const [jobUrl, setJobUrl] = useState("");
  const [description, setDescription] = useState("");
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdJob, setCreatedJob] = useState<JobResponse | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim() || !company.trim() || !description.trim()) {
      toast.warning("Please fill in Job Title, Company Name, and Job Description.");
      return;
    }

    setIsSubmitting(true);
    const toastId = toast.loading("Saving job & extracting AI requirements...");

    try {
      const res = await jobsApi.create({
        title: title.trim(),
        company: company.trim(),
        location: location.trim() || "Remote",
        job_url: jobUrl.trim() || undefined,
        description: description.trim()
      });
      setCreatedJob(res);
      toast.update(toastId, {
        render: `Job "${res.title}" created successfully!`,
        type: "success",
        isLoading: false,
        autoClose: 3000
      });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : "Failed to parse and create job description.";
      toast.update(toastId, {
        render: errMsg,
        type: "error",
        isLoading: false,
        autoClose: 4000
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto py-2">
      {/* Back Link */}
      <div className="flex items-center gap-3">
        <Link 
          href="/jobs" 
          className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Add Job Opportunity
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Paste a job description to extract required skills, qualifications, and responsibilities.
          </p>
        </div>
      </div>

      {!createdJob ? (
        /* Form View */
        <form onSubmit={handleSubmit} className="p-6 sm:p-8 border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 space-y-5 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Job Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Senior Full Stack Engineer"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Company Name *
              </label>
              <input
                type="text"
                required
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. Acme Innovations"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-colors"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Location
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Remote / San Francisco, CA"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Job Posting URL (Optional)
              </label>
              <input
                type="url"
                value={jobUrl}
                onChange={(e) => setJobUrl(e.target.value)}
                placeholder="https://company.com/careers/job-id"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-colors"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Raw Job Description *
            </label>
            <textarea
              rows={7}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Paste the complete job description text here, including required skills, qualifications, and responsibilities..."
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-colors"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <Link
              href="/jobs"
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold transition-colors shadow-sm disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Parsing Requirements...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Save & Extract Requirements
                </>
              )}
            </button>
          </div>
        </form>
      ) : (
        /* Parsed Requirements Success Preview */
        <div className="space-y-6">
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
              <div>
                <p className="font-bold">Job Requirements Extracted Successfully!</p>
                <p className="mt-0.5">{createdJob.title} at {createdJob.company}</p>
              </div>
            </div>
            <button
              onClick={() => {
                setCreatedJob(null);
                setTitle("");
                setCompany("");
                setDescription("");
              }}
              className="px-3 py-1.5 font-semibold rounded-lg bg-white dark:bg-slate-900 border border-emerald-300 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100/50 transition-colors"
            >
              Add Another Job
            </button>
          </div>

          {/* Job Requirements Summary Card */}
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5 shadow-sm text-xs">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-3 space-y-1">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {createdJob.title}
              </h2>
              <p className="text-slate-500">
                {createdJob.company} • {createdJob.location || "Remote"}
              </p>
            </div>

            {/* Required Skills */}
            <div className="space-y-2">
              <p className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Code className="w-4 h-4 text-purple-600" />
                Required Skills ({createdJob.parsed_requirements.required_skills.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {createdJob.parsed_requirements.required_skills.map((skill, idx) => (
                  <span key={idx} className="px-2.5 py-1 rounded-lg bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 font-medium">
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            {/* Key Responsibilities */}
            {createdJob.parsed_requirements.responsibilities.length > 0 && (
              <div className="space-y-2">
                <p className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <CheckSquare className="w-4 h-4 text-purple-600" />
                  Key Responsibilities
                </p>
                <ul className="space-y-1 text-slate-600 dark:text-slate-300 list-disc list-inside">
                  {createdJob.parsed_requirements.responsibilities.map((resp, idx) => (
                    <li key={idx} className="leading-relaxed">{resp}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Navigation */}
          <div className="flex justify-between items-center pt-2">
            <Link
              href="/jobs"
              className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              View All Jobs
            </Link>
            <button
              onClick={() => router.push("/")}
              className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold shadow-sm transition-colors"
            >
              Go to Dashboard & Run Match
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
