'use client';

import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';

const ease = [0.22, 1, 0.36, 1];
const bars = [0.35, 0.7, 0.5, 0.9, 0.6, 0.4, 0.8, 0.55, 0.3, 0.65, 0.45, 0.75];

/** A stylised, animated mock of the interview room used as the hero visual. */
export function HeroPreview() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.8, delay: 0.25, ease }}
      className="relative mx-auto w-full max-w-4xl">
      <div className="absolute -inset-x-10 -top-10 -z-10 h-64 rounded-full bg-primary/20 blur-3xl dark:bg-primary/10" />
      <div className="overflow-hidden rounded-2xl border bg-card shadow-2xl shadow-black/5 dark:shadow-black/40">
        {/* window chrome */}
        <div className="flex items-center gap-2 border-b px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-muted-foreground/25" />
          <span className="h-2.5 w-2.5 rounded-full bg-muted-foreground/25" />
          <span className="h-2.5 w-2.5 rounded-full bg-muted-foreground/25" />
          <span className="ml-3 font-mono text-xs text-muted-foreground">Frontend Engineer · 3 yrs · React, TypeScript</span>
        </div>

        <div className="grid gap-4 p-4 md:grid-cols-5 md:p-6">
          {/* question */}
          <div className="flex flex-col rounded-xl border bg-background p-5 md:col-span-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-muted-foreground">QUESTION 02 / 05</span>
              <div className="flex gap-1">
                {[0, 1, 2, 3, 4].map((i) => (
                  <span key={i} className={`h-1.5 w-6 rounded-full ${i < 2 ? 'bg-primary' : 'bg-muted'}`} />
                ))}
              </div>
            </div>
            <p className="mt-4 text-left text-lg font-medium leading-snug tracking-tight">
              How would you diagnose and fix a React component that re-renders far more often than expected?
            </p>
            <div className="mt-auto pt-6">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 1.4, ease }}
                className="rounded-lg border bg-muted/40 p-3 text-left">
                <div className="flex items-center gap-2 text-xs font-medium">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  AI feedback
                  <span className="ml-auto rounded-full bg-success/10 px-2 py-0.5 font-mono text-success">8.5 / 10</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  Great use of the React Profiler and memoisation. Mention stable references from useCallback and
                  how context splits reduce unnecessary renders.
                </p>
              </motion.div>
            </div>
          </div>

          {/* camera */}
          <div className="relative flex min-h-[220px] flex-col justify-end overflow-hidden rounded-xl border bg-gradient-to-b from-zinc-800 to-zinc-950 p-4 md:col-span-2">
            <div className="absolute left-1/2 top-[38%] h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full bg-zinc-600/60" />
            <div className="absolute left-1/2 top-[78%] h-28 w-44 -translate-x-1/2 -translate-y-1/2 rounded-t-full bg-zinc-600/50" />
            <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-black/50 px-2 py-1 text-[11px] font-medium text-white backdrop-blur">
              <motion.span
                className="h-1.5 w-1.5 rounded-full bg-red-500"
                animate={{ opacity: [1, 0.3, 1] }}
                transition={{ duration: 1.4, repeat: Infinity }}
              />
              REC 01:24
            </div>
            <div className="relative flex h-10 items-center justify-center gap-1 rounded-lg bg-black/40 px-3 backdrop-blur">
              {bars.map((h, i) => (
                <motion.span
                  key={i}
                  className="w-1 rounded-full bg-white/80"
                  animate={{ height: [`${h * 60}%`, `${(1 - h) * 60 + 20}%`, `${h * 60}%`] }}
                  transition={{ duration: 1.1 + (i % 4) * 0.15, repeat: Infinity, ease: 'easeInOut' }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
