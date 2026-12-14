"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Sparkles, CheckCircle2 } from "lucide-react";

interface AILoadingAnimationProps {
  isSuccess?: boolean;
}

export function AILoadingAnimation({ isSuccess = false }: AILoadingAnimationProps) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div className="flex flex-col items-center justify-center py-6 px-4 text-center space-y-5 bg-white dark:bg-slate-900 rounded-2xl">
      {/* Centered Orb Container */}
      <div className="relative flex items-center justify-center">
        {/* Subtle rotating outer ring */}
        {!isSuccess && (
          <motion.div
            className="absolute inset-0 -m-3 rounded-full border border-dashed border-purple-300 dark:border-purple-700/60"
            animate={shouldReduceMotion ? {} : { rotate: 360 }}
            transition={{ repeat: Infinity, duration: 12, ease: "linear" }}
          />
        )}

        {/* Pulsing AI Orb Container */}
        <motion.div
          className={`w-20 h-20 rounded-full flex items-center justify-center transition-colors duration-500 shadow-sm border ${
            isSuccess
              ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400"
              : "bg-purple-50 dark:bg-purple-950/60 border-purple-200/80 dark:border-purple-800/80 text-purple-600 dark:text-purple-400"
          }`}
          animate={
            isSuccess
              ? { scale: [0.95, 1.05, 1] }
              : shouldReduceMotion
              ? {}
              : { scale: [1, 1.06, 1] }
          }
          transition={{
            duration: isSuccess ? 0.35 : 2.5,
            repeat: isSuccess ? 0 : Infinity,
            ease: "easeInOut",
          }}
        >
          {isSuccess ? (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
            >
              <CheckCircle2 className="w-9 h-9 text-emerald-600 dark:text-emerald-400" />
            </motion.div>
          ) : (
            <motion.div
              animate={
                shouldReduceMotion
                  ? {}
                  : { rotate: [0, 5, -5, 0] }
              }
              transition={{
                duration: 4,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            >
              <Sparkles className="w-8 h-8 text-purple-600 dark:text-purple-400" />
            </motion.div>
          )}
        </motion.div>

        {/* Subtle floating sparkle indicators */}
        {!isSuccess && !shouldReduceMotion && (
          <>
            <motion.div
              className="absolute -top-1 -right-1 text-purple-400 dark:text-purple-300"
              animate={{ y: [-2, 2, -2], opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            >
              <Sparkles className="w-3.5 h-3.5" />
            </motion.div>
            <motion.div
              className="absolute -bottom-1 -left-1 text-indigo-400 dark:text-indigo-300"
              animate={{ y: [2, -2, 2], opacity: [0.4, 0.9, 0.4] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
            >
              <Sparkles className="w-3 h-3" />
            </motion.div>
          </>
        )}
      </div>

      {/* Typography */}
      <div className="space-y-1 max-w-sm">
        <h3 className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100">
          {isSuccess ? "Analysis Complete!" : "Analyzing your resume…"}
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          {isSuccess
            ? "Opening your compatibility report..."
            : "CareerMatch AI is comparing your resume with the selected job."}
        </p>
      </div>

      {/* Indeterminate loading bar */}
      {!isSuccess && (
        <div className="w-full max-w-xs h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden relative border border-slate-200/60 dark:border-slate-800">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-purple-500 to-indigo-600 w-1/3"
            animate={
              shouldReduceMotion
                ? { opacity: [0.4, 1, 0.4] }
                : { x: ["-100%", "300%"] }
            }
            transition={{
              duration: 1.8,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        </div>
      )}
    </div>
  );
}
