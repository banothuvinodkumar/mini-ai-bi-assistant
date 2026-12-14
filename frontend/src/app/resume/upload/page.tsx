"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { 
  Upload, 
  ArrowLeft, 
  CheckCircle2, 
  Loader2, 
  Sparkles,
  FileText
} from "lucide-react";
import { resumesApi, ResumeResponse } from "@/lib/api";
import { toast } from "react-toastify";

export default function ResumeUploadPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedResume, setUploadedResume] = useState<ResumeResponse | null>(null);

  const handleFileSelect = (file: File) => {
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      toast.warning("Only PDF files (.pdf) are supported.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.warning(`File size exceeds 10 MB limit (${(file.size / (1024 * 1024)).toFixed(2)} MB).`);
      return;
    }
    setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setIsUploading(true);
    const toastId = toast.loading("Uploading and parsing resume PDF...");

    try {
      const res = await resumesApi.upload(selectedFile);
      setUploadedResume(res);
      toast.update(toastId, {
        render: `Uploaded "${res.filename}" successfully!`,
        type: "success",
        isLoading: false,
        autoClose: 3000
      });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : "Failed to upload and parse resume.";
      toast.update(toastId, {
        render: errMsg,
        type: "error",
        isLoading: false,
        autoClose: 4000
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-xl mx-auto py-4">
      {/* Back Link */}
      <Link 
        href="/resume" 
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-600 dark:text-purple-400 hover:underline"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Resumes
      </Link>

      {/* Main Upload Card */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center mx-auto">
            <Sparkles className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Upload Your Resume
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            Upload your resume PDF and let CareerMatch AI extract your skills, experience, and candidate profile.
          </p>
        </div>

        {!uploadedResume ? (
          <div className="space-y-5">
            {/* Dropzone Box */}
            <div
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={(e) => { e.preventDefault(); setIsDragging(false); }}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                if (e.dataTransfer.files && e.dataTransfer.files[0]) handleFileSelect(e.dataTransfer.files[0]);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`p-8 border-2 border-dashed rounded-xl text-center cursor-pointer transition-colors flex flex-col items-center justify-center space-y-3 ${
                selectedFile
                  ? "border-emerald-500 bg-emerald-50/20 dark:bg-emerald-950/20"
                  : isDragging
                  ? "border-purple-500 bg-purple-50/30 dark:bg-purple-950/30"
                  : "border-slate-200 dark:border-slate-800 hover:border-purple-500 bg-slate-50/50 dark:bg-slate-800/30"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) handleFileSelect(e.target.files[0]);
                }}
              />

              <div className="w-12 h-12 rounded-xl bg-purple-100 dark:bg-purple-900/50 text-purple-600 dark:text-purple-300 flex items-center justify-center">
                {selectedFile ? <FileText className="w-6 h-6" /> : <Upload className="w-6 h-6" />}
              </div>

              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {selectedFile ? selectedFile.name : "Drag & drop your PDF resume here"}
                </p>
                <p className="text-xs text-purple-600 dark:text-purple-400 font-medium mt-0.5">
                  {selectedFile ? `${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB` : "or browse from your computer"}
                </p>
              </div>
              <p className="text-[11px] text-slate-400">PDF only · Maximum 10 MB</p>
            </div>

            {/* "What We'll Analyze" */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 space-y-2 text-xs">
              <p className="font-bold text-slate-900 dark:text-white">What We&apos;ll Analyze</p>
              <div className="grid grid-cols-2 gap-2 text-slate-600 dark:text-slate-400 text-[11px]">
                <div>
                  <p className="font-semibold text-slate-800 dark:text-slate-200">• ATS Compatibility</p>
                  <p className="text-slate-400">Section & format parsing</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-800 dark:text-slate-200">• Keyword Alignment</p>
                  <p className="text-slate-400">Industry-specific skills</p>
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <button
              onClick={handleUpload}
              disabled={!selectedFile || isUploading}
              className="w-full py-3 px-4 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-semibold text-xs sm:text-sm shadow-sm transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analyzing Resume...
                </>
              ) : (
                "Analyze Resume"
              )}
            </button>
          </div>
        ) : (
          /* Success View */
          <div className="space-y-6 text-center py-4">
            <div className="w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>

            <div className="space-y-1">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Resume Analyzed Successfully
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Parsed candidate profile for {uploadedResume.parsed_profile.name || "Candidate"} with {uploadedResume.parsed_profile.skills.length} extracted skills.
              </p>
            </div>

            <div className="flex justify-center gap-3 pt-2">
              <Link
                href="/resume"
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold"
              >
                View Resumes List
              </Link>
              <button
                onClick={() => router.push("/")}
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold shadow-sm"
              >
                Go to Dashboard
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
