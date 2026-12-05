import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

/** Date stamp stored in the `createdAt` varchar columns (YYYY-MM-DD). */
export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

/** "2026-12-05" -> "Dec 5, 2026". Falls back to the raw value. */
export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/**
 * Normalises the AI-generated question JSON stored in the database.
 * Older rows were produced by free-form prompts, so they may be an array,
 * an object wrapping an array, or use lowercase keys.
 * Always returns [{ Question, Answer }].
 */
export function parseQuestions(raw) {
  let data = raw;
  if (typeof raw === 'string') {
    try {
      data = JSON.parse(raw.replace(/```json|```/g, '').trim());
    } catch {
      return [];
    }
  }
  if (data && !Array.isArray(data) && typeof data === 'object') {
    data = Object.values(data).find(Array.isArray) ?? [];
  }
  if (!Array.isArray(data)) return [];
  return data
    .map((item) => ({
      Question: String(item?.Question ?? item?.question ?? '').trim(),
      Answer: String(item?.Answer ?? item?.answer ?? '').trim(),
    }))
    .filter((item) => item.Question);
}

/** Accepts 7, "7", "7/10", "7.5 out of 10" and returns a number in 0..10 (or null). */
export function normalizeRating(value) {
  const n = parseFloat(String(value ?? '').match(/\d+(\.\d+)?/)?.[0]);
  if (Number.isNaN(n)) return null;
  return Math.max(0, Math.min(10, n));
}

export function average(numbers) {
  const valid = numbers.filter((n) => typeof n === 'number' && !Number.isNaN(n));
  if (valid.length === 0) return null;
  return valid.reduce((a, b) => a + b, 0) / valid.length;
}

/** Visual tone for a 0..10 score. */
export function scoreTone(score) {
  if (score == null) return 'muted';
  if (score >= 8) return 'success';
  if (score >= 5) return 'warning';
  return 'destructive';
}

export function scoreLabel(score) {
  if (score == null) return 'Not scored';
  if (score >= 8) return 'Strong';
  if (score >= 6) return 'Solid';
  if (score >= 4) return 'Developing';
  return 'Needs work';
}

/** "React, Node.js, AWS" -> ["React", "Node.js", "AWS"] */
export function splitTags(text, max = 4) {
  return String(text ?? '')
    .split(/[,;\n|]/)
    .map((t) => t.trim())
    .filter((t) => t && t.length <= 28)
    .slice(0, max);
}
