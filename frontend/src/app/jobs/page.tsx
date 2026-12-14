"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { 
  Briefcase, 
  Plus, 
  Trash2, 
  Eye, 
  Loader2,
  Globe, 
  X 
} from "lucide-react";
import { jobsApi, JobResponse } from "@/lib/api";
import { ConfirmModal } from "@/components/ConfirmModal";
import { toast } from "react-toastify";

export default function JobsPage() {
  const [jobs, setJobs] = useState<JobResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedJob, setSelectedJob] = useState<JobResponse | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [confirmDeleteState, setConfirmDeleteState] = useState<{ id: number; title: string } | null>(null);



  useEffect(() => {
    let isMounted = true;
    jobsApi.list()
      .then((data) => {
        if (isMounted) {
          setJobs(data);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) {
          toast.error("Failed to fetch job descriptions.");
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleDelete = (id: number, title: string) => {
    setConfirmDeleteState({ id, title });
  };

  const handleExecuteDelete = async () => {
    if (!confirmDeleteState) return;
    const { id, title } = confirmDeleteState;

    setDeletingId(id);
    setConfirmDeleteState(null);
    try {
      await jobsApi.delete(id);
      setJobs((prev) => prev.filter((j) => j.id !== id));
      if (selectedJob?.id === id) {
        setSelectedJob(null);
      }
      toast.success(`Deleted "${title}" successfully.`);
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : "Failed to delete target job.";
      toast.error(errMsg);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Job Opportunities</h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Add job descriptions and discover how well your resume matches target requirements.
          </p>
        </div>
        <Link
          href="/jobs/new"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-purple-600 hover:bg-purple-700 text-white transition-colors shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add Job
        </Link>
      </div>

      {/* Loading State */}
      {isLoading ? (
        <div className="p-12 text-center flex flex-col items-center justify-center space-y-3 border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 shadow-sm">
          <Loader2 className="w-7 h-7 animate-spin text-purple-600" />
          <p className="text-xs text-slate-500">Loading target job descriptions...</p>
        </div>
      ) : jobs.length === 0 ? (
        /* Empty State */
        <div className="p-12 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 text-center flex flex-col items-center justify-center space-y-3">
          <div className="w-12 h-12 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center">
            <Briefcase className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">No jobs added yet</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
              Add a target job description to compare required skills, qualifications, and experience fit against your resume.
            </p>
          </div>
          <Link
            href="/jobs/new"
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-purple-600 hover:bg-purple-700 text-white transition-colors shadow-sm"
          >
            Add Job Description
          </Link>
        </div>
      ) : (
        /* Jobs Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {jobs.map((job) => (
            <div 
              key={job.id}
              className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                      <Briefcase className="w-5 h-5" />
                    </div>
                    <div className="truncate">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate" title={job.title}>
                        {job.title}
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        {job.company} • {job.location || "Remote"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Job Summary / Description */}
                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                  {job.description}
                </p>

                {/* Extracted Required Skills Badges */}
                <div className="space-y-1">
                  <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                    Required Skills ({job.parsed_requirements.required_skills.length})
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {job.parsed_requirements.required_skills.slice(0, 5).map((skill, idx) => (
                      <span 
                        key={idx}
                        className="px-2 py-0.5 rounded-lg bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 text-[11px] font-medium"
                      >
                        {skill}
                      </span>
                    ))}
                    {job.parsed_requirements.required_skills.length > 5 && (
                      <span className="px-1.5 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-400 text-[10px]">
                        +{job.parsed_requirements.required_skills.length - 5}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Card Actions */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <button
                  onClick={() => setSelectedJob(job)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/50 transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Inspect Job
                </button>
                <button
                  onClick={() => handleDelete(job.id, job.title)}
                  disabled={deletingId === job.id}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors disabled:opacity-50"
                  title="Delete target job"
                >
                  {deletingId === job.id ? (
                    <Loader2 className="w-4 h-4 animate-spin text-red-500" />
                  ) : (
                    <Trash2 className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Confirm Delete Job Modal */}
      <ConfirmModal
        isOpen={!!confirmDeleteState}
        onClose={() => setConfirmDeleteState(null)}
        onConfirm={handleExecuteDelete}
        title="Delete Job Description"
        message={`Are you sure you want to delete "${confirmDeleteState?.title || "this job description"}"? This action cannot be undone.`}
        confirmText="Delete Job"
        variant="danger"
      />

      {/* Inspect Job Requirements Modal */}
      {selectedJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-sm">
          <div className="relative w-full max-w-2xl max-h-[85vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-6">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    {selectedJob.title}
                  </h2>
                  <p className="text-xs text-slate-400">{selectedJob.company} • {selectedJob.location || "Remote"}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedJob(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="space-y-5 text-xs">
              {/* Job URL */}
              {selectedJob.job_url && (
                <a href={selectedJob.job_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-purple-600 hover:underline font-semibold">
                  <Globe className="w-3.5 h-3.5" />
                  View Original Job Posting
                </a>
              )}

              {/* Description */}
              <div className="space-y-1">
                <p className="font-semibold text-slate-700 dark:text-slate-300">Job Description</p>
                <p className="text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/40 p-3 rounded-xl border border-slate-100 dark:border-slate-800 leading-relaxed whitespace-pre-wrap max-h-40 overflow-y-auto">
                  {selectedJob.description}
                </p>
              </div>

              {/* Required Skills */}
              <div className="space-y-1.5">
                <p className="font-semibold text-slate-700 dark:text-slate-300">Required Skills</p>
                <div className="flex flex-wrap gap-1.5">
                  {selectedJob.parsed_requirements.required_skills.map((skill, idx) => (
                    <span key={idx} className="px-2.5 py-1 rounded-lg bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 font-medium">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              {/* Preferred Skills */}
              {selectedJob.parsed_requirements.preferred_skills.length > 0 && (
                <div className="space-y-1.5">
                  <p className="font-semibold text-slate-700 dark:text-slate-300">Preferred Skills</p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedJob.parsed_requirements.preferred_skills.map((skill, idx) => (
                      <span key={idx} className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex justify-end border-t border-slate-100 dark:border-slate-800 pt-4">
              <button
                onClick={() => setSelectedJob(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:opacity-90 transition-opacity"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
