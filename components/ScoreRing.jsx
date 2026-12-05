'use client';

import { animate, motion, useMotionValue, useTransform } from 'framer-motion';
import { useEffect } from 'react';
import { cn, scoreTone } from '@/lib/utils';

const toneStroke = {
  success: 'stroke-success',
  warning: 'stroke-warning',
  destructive: 'stroke-destructive',
  muted: 'stroke-muted-foreground',
};

/** Animated circular score (0..10). */
export function ScoreRing({ score, size = 132, strokeWidth = 10, className }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const value = useMotionValue(0);
  const display = useTransform(value, (v) => v.toFixed(1));
  const offset = useTransform(value, (v) => circumference * (1 - v / 10));

  useEffect(() => {
    const controls = animate(value, score ?? 0, { duration: 1.2, ease: [0.22, 1, 0.36, 1] });
    return controls.stop;
  }, [score, value]);

  return (
    <div className={cn('relative inline-flex items-center justify-center', className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} strokeWidth={strokeWidth} className="fill-none stroke-muted" />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          className={cn('fill-none', toneStroke[scoreTone(score)])}
          strokeDasharray={circumference}
          style={{ strokeDashoffset: offset }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span className="font-mono text-3xl font-semibold tabular-nums tracking-tight">{display}</motion.span>
        <span className="text-xs text-muted-foreground">out of 10</span>
      </div>
    </div>
  );
}
