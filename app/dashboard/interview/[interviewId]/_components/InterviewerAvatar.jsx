'use client';

import { motion, useSpring, useTransform } from 'framer-motion';
import { INTERVIEWER } from '@/lib/live-shared';

/** Audio-reactive avatar: rings expand with the interviewer's voice. */
export function InterviewerAvatar({ level, speaking, size = 132 }) {
  const smooth = useSpring(level, { stiffness: 300, damping: 30, mass: 0.4 });
  const ring1 = useTransform(smooth, [0, 0.25], [1, 1.35]);
  const ring2 = useTransform(smooth, [0, 0.25], [1, 1.7]);
  const glow = useTransform(smooth, [0, 0.25], [0.15, 0.55]);

  return (
    <div className="relative flex items-center justify-center" style={{ width: size * 2, height: size * 2 }}>
      <motion.span
        className="absolute rounded-full bg-indigo-500/20"
        style={{ width: size, height: size, scale: ring2, opacity: glow }}
      />
      <motion.span
        className="absolute rounded-full bg-indigo-400/25"
        style={{ width: size, height: size, scale: ring1 }}
      />
      {!speaking && (
        <motion.span
          className="absolute rounded-full border border-white/10"
          style={{ width: size, height: size }}
          animate={{ scale: [1, 1.08, 1], opacity: [0.6, 0.2, 0.6] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}
      <div
        className="relative flex items-center justify-center rounded-full bg-gradient-to-br from-indigo-400 via-indigo-500 to-violet-600 text-white shadow-2xl shadow-indigo-950/50"
        style={{ width: size, height: size }}>
        <span className="text-4xl font-semibold tracking-tight">{INTERVIEWER.name[0]}</span>
      </div>
    </div>
  );
}
