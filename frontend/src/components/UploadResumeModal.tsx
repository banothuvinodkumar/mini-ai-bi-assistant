"use client";

import { useState, useRef } from "react";
import { X, UploadCloud, FileText } from "lucide-react";
import { toast } from "react-toastify";
import { resumesApi } from "@/lib/api";
import { AnalysisProcessingOverlay } from "@/components/AnalysisProcessingOverlay";

interface UploadResumeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function UploadResumeModal({ isOpen, onClose, onSuccess }: UploadResumeModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStep, setUploadStep] = useState<number>(0); // 0: Idle, 1 to 4
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type !== "application/pdf") {
        toast.warning("Please upload a valid PDF document.");
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.type !== "application/pdf") {
        toast.warning("Please upload a valid PDF document.");
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleUploadSubmit = async () => {
    if (!selectedFile) {
      toast.warning("Please select a PDF file first.");
      return;
    }

    setIsUploading(true);
    setUploadStep(1);

    try {
      // Animated Step Progression
      await new Promise((res) => setTimeout(res, 600));
      setUploadStep(2); // Extracting text

      await new Promise((res) => setTimeout(res, 700));
      setUploadStep(3); // Creating RAG embeddings

      const response = await resumesApi.upload(selectedFile);

      setUploadStep(4); // Synthesis & complete
      await new Promise((res) => setTimeout(res, 500));

      toast.success(`Resume "${response.filename}" uploaded & parsed successfully!`);
      
      if (onSuccess) {
        onSuccess();
      }
      
      setIsUploading(false);
      setSelectedFile(null);
      setUploadStep(0);
      onClose();
    } catch (err: unknown) {
      setIsUploading(false);
      setUploadStep(0);
      const errMsg = err instanceof Error ? err.message : "Failed to upload resume.";
      toast.error(errMsg);
    }
  };

  return (
    <>
      {/* Animated Processing Overlay */}
      <AnalysisProcessingOverlay
        isOpen={isUploading}
        step={uploadStep}
        resumeName={selectedFile?.name || "Resume.pdf"}
        jobTitle="AI Vector Indexing"
      />

      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-sm animate-fadeIn">
        <div className="relative w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">Upload Your Resume</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Upload your resume and let CareerMatch AI analyze your experience, skills, and career fit.
              </p>
            </div>
            <button
              onClick={onClose}
              disabled={isUploading}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Upload Drop Zone / File Preview */}
          {!selectedFile ? (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleFileDrop}
              onClick={() => fileInputRef.current?.click()}
              className="group cursor-pointer flex flex-col items-center justify-center p-8 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800 hover:border-purple-500 dark:hover:border-purple-500 bg-slate-50/50 dark:bg-slate-800/30 hover:bg-purple-50/30 dark:hover:bg-purple-950/20 transition-all text-center space-y-3"
            >
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept=".pdf"
                className="hidden"
              />
              <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center group-hover:scale-105 transition-transform shadow-sm">
                <UploadCloud className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Drag & drop your resume here
                </p>
                <p className="text-xs text-purple-600 dark:text-purple-400 font-medium mt-0.5">
                  or browse from your computer
                </p>
              </div>
              <p className="text-[11px] text-slate-400">PDF only · Maximum 10 MB</p>
            </div>
          ) : (
            <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-900/50 text-purple-600 dark:text-purple-300 flex items-center justify-center font-bold text-xs shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="truncate">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{selectedFile.name}</p>
                  <p className="text-xs text-slate-400">{(selectedFile.size / (1024 * 1024)).toFixed(2)} MB</p>
                </div>
              </div>
              {!isUploading && (
                <button
                  onClick={() => setSelectedFile(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-slate-200/60 dark:hover:bg-slate-700 transition-colors"
                  title="Remove file"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          )}

          {/* Actions Footer */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isUploading}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleUploadSubmit}
              disabled={!selectedFile || isUploading}
              className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-purple-600 hover:bg-purple-700 text-white transition-colors disabled:opacity-50 flex items-center gap-2 shadow-sm"
            >
              Analyze Resume
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
