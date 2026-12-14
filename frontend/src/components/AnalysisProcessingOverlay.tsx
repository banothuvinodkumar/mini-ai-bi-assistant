"use client";

import { motion } from "framer-motion";
import { Sparkles, CheckCircle2, Cpu, FileText, Target, BrainCircuit } from "lucide-react";

interface AnalysisProcessingOverlayProps {
  isOpen: boolean;
  step: number; // 1 to 5
  resumeName?: string;
  jobTitle?: string;
}

const STEPS = [
  { id: 1, label: "Extracting PDF Text & Structure Validation", icon: FileText },
  { id: 2, label: "RAG Vector Store Retrieval & Excerpt Indexing", icon: Cpu },
  { id: 3, label: "Evaluating Skills, Experience & Education Matrix", icon: Target },
  { id: 4, label: "Calculating ATS Keyword Density & Format Alignment", icon: FileText },
  { id: 5, label: "Finalizing LangGraph Agent Compatibility Report", icon: BrainCircuit },
];

export function AnalysisProcessingOverlay({
  isOpen,
  step,
  resumeName = "Uploaded Resume.pdf",
  jobTitle = "Target Position",
}: AnalysisProcessingOverlayProps) {
  if (!isOpen) return null;

  const progressPercent = Math.min(step * 20, 100);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
        className="relative w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-8 space-y-6 text-center"
      >
        {/* Animated AI Radar Scanner Beam Header */}
        <div className="relative w-24 h-24 mx-auto flex items-center justify-center">
          {/* Rotating Pulse Outer Glow Ring */}
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
            className="absolute inset-0 rounded-full border-2 border-dashed border-purple-500/50 dark:border-purple-400/50"
          />
          <motion.div
            animate={{ scale: [1, 1.15, 1], opacity: [0.3, 0.7, 0.3] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            className="absolute inset-2 rounded-full bg-purple-500/20 blur-md"
          />
          <div className="relative w-16 h-16 rounded-2xl bg-purple-600 text-white flex items-center justify-center shadow-xl shadow-purple-500/30">
            <Sparkles className="w-8 h-8 animate-pulse" />
          </div>
        </div>

        <div className="space-y-1">
          <h3 className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Analyzing Compatibility
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto truncate">
            {resumeName} vs <span className="font-semibold text-purple-600 dark:text-purple-400">{jobTitle}</span>
          </p>
        </div>

        {/* Smooth Animated Progress Bar */}
        <div className="space-y-2">
          <div className="flex justify-between items-center text-xs font-bold">
            <span className="text-purple-600 dark:text-purple-400 uppercase tracking-wider text-[11px]">
              AI Agent Processing
            </span>
            <span className="text-slate-900 dark:text-white font-mono">{progressPercent}%</span>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden p-0.5 border border-slate-200/50 dark:border-slate-700/50">
            <motion.div
              initial={{ width: "0%" }}
              animate={{ width: `${progressPercent}%` }}
              transition={{ duration: 0.4, ease: "easeInOut" }}
              className="h-full bg-gradient-to-r from-purple-600 via-indigo-600 to-violet-500 rounded-full shadow-sm"
            />
          </div>
        </div>

        {/* Multi-Node Step Pipeline Checklist */}
        <div className="space-y-2.5 pt-2 text-left">
          {STEPS.map((s) => {
            const Icon = s.icon;
            const isCompleted = step > s.id;
            const isCurrent = step === s.id;

            return (
              <motion.div
                key={s.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: s.id * 0.05 }}
                className={`flex items-center justify-between p-3 rounded-2xl border text-xs transition-colors ${
                  isCompleted
                    ? "bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/40 text-emerald-900 dark:text-emerald-300"
                    : isCurrent
                    ? "bg-purple-50/60 dark:bg-purple-950/30 border-purple-300 dark:border-purple-800 text-purple-900 dark:text-purple-200 shadow-sm"
                    : "bg-slate-50/40 dark:bg-slate-800/30 border-slate-100 dark:border-slate-800 text-slate-400"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${
                      isCompleted
                        ? "bg-emerald-500 text-white"
                        : isCurrent
                        ? "bg-purple-600 text-white"
                        : "bg-slate-200 dark:bg-slate-800 text-slate-400"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <span className="font-semibold text-xs">{s.label}</span>
                </div>

                {isCompleted ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                ) : isCurrent ? (
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                    className="w-4 h-4 rounded-full border-2 border-purple-600 border-t-transparent shrink-0"
                  />
                ) : (
                  <span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-700 shrink-0" />
                )}
              </motion.div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}
