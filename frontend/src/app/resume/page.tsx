"use client";

import { useEffect, useState } from "react";
import { 
  FileText, 
  Upload, 
  Trash2, 
  Eye, 
  Loader2, 
  User, 
  Mail, 
  Phone, 
  MapPin, 
  X
} from "lucide-react";
import { resumesApi, ResumeResponse } from "@/lib/api";
import { UploadResumeModal } from "@/components/UploadResumeModal";
import { ConfirmModal } from "@/components/ConfirmModal";
import { toast } from "react-toastify";

export default function ResumePage() {
  const [resumes, setResumes] = useState<ResumeResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedResume, setSelectedResume] = useState<ResumeResponse | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [confirmDeleteState, setConfirmDeleteState] = useState<{ id: number; filename: string } | null>(null);

  // Modal State
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);

  const fetchResumes = async () => {
    try {
      setIsLoading(true);
      const data = await resumesApi.list();
      setResumes(data);
    } catch {
      toast.error("Failed to fetch resumes.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    resumesApi.list()
      .then((data) => {
        if (isMounted) {
          setResumes(data);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) {
          toast.error("Failed to fetch resumes.");
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleExecuteDelete = async () => {
    if (!confirmDeleteState) return;
    const { id, filename } = confirmDeleteState;

    setDeletingId(id);
    setConfirmDeleteState(null);
    try {
      await resumesApi.delete(id);
      setResumes((prev) => prev.filter((r) => r.id !== id));
      if (selectedResume?.id === id) {
        setSelectedResume(null);
      }
      toast.success(`Deleted "${filename}" successfully.`);
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : "Failed to delete resume.";
      toast.error(errMsg);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Upload Modal */}
      <UploadResumeModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onSuccess={fetchResumes}
      />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Your Resumes</h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Upload and manage resumes used for AI-powered job matching and RAG evaluation.
          </p>
        </div>
        <button
          onClick={() => setIsUploadModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-purple-600 hover:bg-purple-700 text-white transition-colors shadow-sm self-start sm:self-auto"
        >
          <Upload className="w-3.5 h-3.5" />
          Upload Resume
        </button>
      </div>

      {/* Loading State */}
      {isLoading ? (
        <div className="p-12 text-center flex flex-col items-center justify-center space-y-3 border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 shadow-sm">
          <Loader2 className="w-7 h-7 animate-spin text-purple-600" />
          <p className="text-xs text-slate-500">Loading uploaded resumes...</p>
        </div>
      ) : resumes.length === 0 ? (
        /* Empty State */
        <div className="p-12 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 text-center flex flex-col items-center justify-center space-y-3">
          <div className="w-12 h-12 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">No resumes uploaded yet</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
              Upload your first resume to start analyzing your career fit and matching against target job descriptions.
            </p>
          </div>
          <button
            onClick={() => setIsUploadModalOpen(true)}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-purple-600 hover:bg-purple-700 text-white transition-colors shadow-sm"
          >
            Upload Resume
          </button>
        </div>
      ) : (
        /* Resumes Cards Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {resumes.map((resume) => (
            <div 
              key={resume.id}
              className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="truncate">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate" title={resume.filename}>
                        {resume.filename}
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        {new Date(resume.created_at).toLocaleDateString()} • {resume.page_count} {resume.page_count === 1 ? "page" : "pages"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Candidate Name / Info */}
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {resume.parsed_profile.name || "Candidate Profile"}
                  </p>
                  {resume.parsed_profile.summary && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {resume.parsed_profile.summary}
                    </p>
                  )}
                </div>

                {/* Extracted Skills Badges */}
                <div className="space-y-1">
                  <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Parsed Skills ({resume.parsed_profile.skills.length})</p>
                  <div className="flex flex-wrap gap-1">
                    {resume.parsed_profile.skills.slice(0, 5).map((skill, idx) => (
                      <span 
                        key={idx}
                        className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-medium"
                      >
                        {skill}
                      </span>
                    ))}
                    {resume.parsed_profile.skills.length > 5 && (
                      <span className="px-1.5 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-400 text-[10px]">
                        +{resume.parsed_profile.skills.length - 5}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Card Actions */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <button
                  onClick={() => setSelectedResume(resume)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/50 transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Inspect Profile
                </button>
                <button
                  onClick={() => setConfirmDeleteState({ id: resume.id, filename: resume.filename })}
                  disabled={deletingId === resume.id}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors disabled:opacity-50"
                  title="Delete resume"
                >
                  {deletingId === resume.id ? (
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

      {/* Confirm Delete Modal */}
      <ConfirmModal
        isOpen={!!confirmDeleteState}
        onClose={() => setConfirmDeleteState(null)}
        onConfirm={handleExecuteDelete}
        title="Delete Resume"
        message={`Are you sure you want to delete "${confirmDeleteState?.filename || "this resume"}"? This action cannot be undone.`}
        confirmText="Delete Resume"
        variant="danger"
      />

      {/* Inspect Profile Dialog Modal */}
      {selectedResume && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-sm">
          <div className="relative w-full max-w-2xl max-h-[85vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-6">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    {selectedResume.parsed_profile.name || "Candidate Profile"}
                  </h2>
                  <p className="text-xs text-slate-400">File: {selectedResume.filename}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedResume(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Profile Content */}
            <div className="space-y-5 text-xs">
              {/* Contact Info */}
              <div className="flex flex-wrap gap-4 text-slate-600 dark:text-slate-400">
                {selectedResume.parsed_profile.email && (
                  <span className="flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    {selectedResume.parsed_profile.email}
                  </span>
                )}
                {selectedResume.parsed_profile.phone && (
                  <span className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    {selectedResume.parsed_profile.phone}
                  </span>
                )}
                {selectedResume.parsed_profile.location && (
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {selectedResume.parsed_profile.location}
                  </span>
                )}
              </div>

              {/* Summary */}
              {selectedResume.parsed_profile.summary && (
                <div className="space-y-1">
                  <p className="font-semibold text-slate-700 dark:text-slate-300">Executive Summary</p>
                  <p className="text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/40 p-3 rounded-xl border border-slate-100 dark:border-slate-800 leading-relaxed">
                    {selectedResume.parsed_profile.summary}
                  </p>
                </div>
              )}

              {/* Skills */}
              <div className="space-y-1.5">
                <p className="font-semibold text-slate-700 dark:text-slate-300">Extracted Skills</p>
                <div className="flex flex-wrap gap-1.5">
                  {selectedResume.parsed_profile.skills.map((skill, idx) => (
                    <span key={idx} className="px-2.5 py-1 rounded-lg bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 font-medium">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              {/* Experience */}
              {selectedResume.parsed_profile.experience.length > 0 && (
                <div className="space-y-2">
                  <p className="font-semibold text-slate-700 dark:text-slate-300">Experience</p>
                  {selectedResume.parsed_profile.experience.map((exp, idx) => (
                    <div key={idx} className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20 space-y-1">
                      <div className="flex justify-between font-semibold text-slate-900 dark:text-slate-100">
                        <span>{exp.role}</span>
                        <span className="text-slate-400 font-normal">{exp.dates}</span>
                      </div>
                      <p className="text-slate-500">{exp.company}</p>
                      {exp.description && <p className="text-slate-600 dark:text-slate-300 pt-1 leading-relaxed">{exp.description}</p>}
                    </div>
                  ))}
                </div>
              )}

              {/* Education */}
              {selectedResume.parsed_profile.education.length > 0 && (
                <div className="space-y-2">
                  <p className="font-semibold text-slate-700 dark:text-slate-300">Education</p>
                  {selectedResume.parsed_profile.education.map((edu, idx) => (
                    <div key={idx} className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20 space-y-0.5">
                      <div className="flex justify-between font-semibold text-slate-900 dark:text-slate-100">
                        <span>{edu.degree} {edu.field ? `in ${edu.field}` : ""}</span>
                        <span className="text-slate-400 font-normal">{edu.dates}</span>
                      </div>
                      <p className="text-slate-500">{edu.institution}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex justify-end border-t border-slate-100 dark:border-slate-800 pt-4">
              <button
                onClick={() => setSelectedResume(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:opacity-90 transition-opacity"
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
