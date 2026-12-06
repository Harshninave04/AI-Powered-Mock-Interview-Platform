'use client';

import { AnimatePresence, motion, useTransform } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Captions,
  CaptionsOff,
  Headphones,
  Loader2,
  Mic,
  MicOff,
  PhoneOff,
  RotateCcw,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { INTERVIEWER } from '@/lib/live-shared';
import { cn } from '@/lib/utils';
import { CameraTile } from './CameraTile';
import { InterviewerAvatar } from './InterviewerAvatar';
import { useLiveInterview } from './useLiveInterview';

const formatTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

function MicMeter({ level, muted }) {
  const width = useTransform(level, [0, 0.2], ['0%', '100%']);
  return (
    <div className="flex items-center gap-1.5 rounded-full bg-black/60 px-2 py-1 text-[11px] font-medium text-white backdrop-blur">
      {muted ? <MicOff className="h-3 w-3 text-red-400" /> : <Mic className="h-3 w-3" />}
      You
      {!muted && (
        <span className="h-1 w-8 overflow-hidden rounded-full bg-white/20">
          <motion.span className="block h-full rounded-full bg-emerald-400" style={{ width }} />
        </span>
      )}
    </div>
  );
}

function StageOverlay({ children }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-20 flex items-center justify-center bg-zinc-950/80 p-6 backdrop-blur-sm">
      <motion.div
        initial={{ y: 10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.05 }}
        className="max-w-sm text-center text-white">
        {children}
      </motion.div>
    </motion.div>
  );
}

export function LiveInterviewRoom({ mockId, jobPosition, questions }) {
  const questionCount = questions.length;
  const live = useLiveInterview({ mockId, questions });
  const { status, speaker, transcript, questionIndex } = live;
  const [captions, setCaptions] = useState(true);
  const router = useRouter();
  const scrollRef = useRef(null);

  const inCall = status === 'live' || status === 'reconnecting';
  const lastLine = transcript[transcript.length - 1];

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [transcript]);

  useEffect(() => {
    if (status === 'done' && live.result?.answered > 0) router.push(`/dashboard/interview/${mockId}/feedback`);
  }, [status, live.result, mockId, router]);

  const speakerLabel =
    status === 'reconnecting'
      ? 'Reconnecting…'
      : speaker === 'interviewer'
        ? 'Speaking'
        : speaker === 'candidate'
          ? 'Listening'
          : inCall
            ? 'Listening'
            : '';

  return (
    <div className="mx-auto max-w-6xl">
      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/dashboard/interview/${mockId}`}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> {jobPosition}
        </Link>
        <div className="flex items-center gap-3">
          {inCall && (
            <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 font-mono text-xs">
              <motion.span
                className="h-2 w-2 rounded-full bg-red-500"
                animate={{ opacity: [1, 0.3, 1] }}
                transition={{ duration: 1.4, repeat: Infinity }}
              />
              LIVE {formatTime(live.elapsed)}
            </span>
          )}
          <div className="hidden items-center gap-1 sm:flex" aria-label="Interview progress">
            {Array.from({ length: questionCount }).map((_, i) => (
              <span
                key={i}
                className={cn(
                  'h-1.5 w-6 rounded-full transition-colors duration-500',
                  i < questionIndex ? 'bg-primary/60' : i === questionIndex ? 'bg-foreground' : 'bg-muted',
                )}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* Stage */}
        <div className="lg:col-span-2">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 sm:aspect-video">
            <div className="bg-dots absolute inset-0 opacity-[0.15] invert" />
            <div className="absolute -top-24 left-1/2 h-64 w-96 -translate-x-1/2 rounded-full bg-indigo-600/20 blur-3xl" />

            {/* Interviewer */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pb-10">
              <div className="scale-75 sm:scale-100">
                <InterviewerAvatar level={live.outputLevel} speaking={speaker === 'interviewer'} />
              </div>
              <div className="-mt-6 text-center text-white sm:-mt-4">
                <p className="font-medium">{INTERVIEWER.name}</p>
                <p className="text-xs text-zinc-400">
                  {INTERVIEWER.title}
                  {speakerLabel && (
                    <>
                      {' · '}
                      <span className={speaker === 'interviewer' ? 'text-indigo-300' : ''}>{speakerLabel}</span>
                    </>
                  )}
                </p>
              </div>
            </div>

            {/* Question chip */}
            <AnimatePresence>
              {inCall && (
                <motion.span
                  key={questionIndex}
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="absolute left-4 top-4 rounded-full bg-white/10 px-3 py-1 font-mono text-[11px] text-zinc-300 backdrop-blur">
                  {questionIndex < 0 ? 'INTRODUCTION' : `QUESTION ${questionIndex + 1} / ${questionCount}`}
                </motion.span>
              )}
            </AnimatePresence>

            {/* Candidate picture-in-picture */}
            <div className="absolute right-3 top-3 z-10 w-28 sm:right-4 sm:top-4 sm:w-44">
              <CameraTile compact className="aspect-video border-zinc-700 shadow-xl">
                <div className="absolute bottom-1.5 left-1.5">
                  <MicMeter level={live.inputLevel} muted={live.muted} />
                </div>
              </CameraTile>
            </div>

            {/* Captions */}
            <AnimatePresence>
              {captions && inCall && lastLine?.text && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-x-4 bottom-4 z-10 flex justify-center">
                  <p className="max-w-2xl rounded-lg bg-black/70 px-4 py-2 text-center text-sm leading-relaxed text-white backdrop-blur">
                    <span className="mr-2 text-xs font-medium uppercase tracking-wider text-zinc-400">
                      {lastLine.role === 'interviewer' ? INTERVIEWER.name : 'You'}
                    </span>
                    {lastLine.text.length > 220 ? `…${lastLine.text.slice(-220)}` : lastLine.text}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* State overlays */}
            <AnimatePresence>
              {status === 'idle' && (
                <StageOverlay key="idle">
                  <h2 className="text-xl font-semibold tracking-tight">{INTERVIEWER.name} is ready when you are</h2>
                  <p className="mt-2 text-sm text-zinc-400">
                    A live, spoken interview. Talk naturally — you can interrupt, ask her to repeat, or ask for clarification.
                  </p>
                  <p className="mt-4 inline-flex items-center gap-2 text-xs text-zinc-400">
                    <Headphones className="h-4 w-4" /> Headphones recommended
                  </p>
                  <div className="mt-6">
                    <Button size="lg" onClick={live.start} className="bg-white text-zinc-950 hover:bg-white/90">
                      Join interview <ArrowRight />
                    </Button>
                  </div>
                </StageOverlay>
              )}
              {status === 'connecting' && (
                <StageOverlay key="connecting">
                  <Loader2 className="mx-auto h-6 w-6 animate-spin text-zinc-300" />
                  <p className="mt-3 text-sm text-zinc-300">Connecting you to {INTERVIEWER.name}…</p>
                </StageOverlay>
              )}
              {status === 'ending' && (
                <StageOverlay key="ending">
                  <Loader2 className="mx-auto h-6 w-6 animate-spin text-zinc-300" />
                  <h2 className="mt-3 font-semibold">Scoring your interview</h2>
                  <p className="mt-1 text-sm text-zinc-400">Reviewing each answer against the role. This takes a few seconds.</p>
                </StageOverlay>
              )}
              {status === 'done' && !(live.result?.answered > 0) && (
                <StageOverlay key="empty">
                  <h2 className="font-semibold">The call ended before any answers</h2>
                  <p className="mt-1 text-sm text-zinc-400">There was nothing to score yet. Join again whenever you’re ready.</p>
                  <Button onClick={live.start} className="mt-5 bg-white text-zinc-950 hover:bg-white/90">
                    <RotateCcw /> Start again
                  </Button>
                </StageOverlay>
              )}
              {(status === 'error' || status === 'finalize-error') && (
                <StageOverlay key="error">
                  <AlertTriangle className="mx-auto h-6 w-6 text-amber-400" />
                  <p className="mt-3 text-sm text-zinc-200">{live.error}</p>
                  <div className="mt-5 flex flex-wrap justify-center gap-2">
                    {status === 'finalize-error' ? (
                      <Button onClick={live.retryFinalize} className="bg-white text-zinc-950 hover:bg-white/90">
                        <RotateCcw /> Retry scoring
                      </Button>
                    ) : (
                      <>
                        {transcript.some((t) => t.role === 'candidate') && (
                          <Button onClick={live.retryFinalize} className="bg-white text-zinc-950 hover:bg-white/90">
                            Score what I answered
                          </Button>
                        )}
                        <Button onClick={live.start} variant="outline" className="border-zinc-700 bg-transparent text-white hover:bg-white/10 hover:text-white">
                          <RotateCcw /> Try again
                        </Button>
                      </>
                    )}
                    <Button asChild variant="ghost" className="text-zinc-300 hover:bg-white/10 hover:text-white">
                      <Link href={`/dashboard/interview/${mockId}/start`}>Use practice mode</Link>
                    </Button>
                  </div>
                </StageOverlay>
              )}
            </AnimatePresence>
          </div>

          {/* Controls */}
          <div className="mt-4 flex items-center justify-center gap-3">
            <Button
              variant={live.muted ? 'destructive' : 'outline'}
              size="icon"
              className="h-12 w-12 rounded-full"
              onClick={live.toggleMute}
              disabled={!inCall}
              aria-label={live.muted ? 'Unmute microphone' : 'Mute microphone'}>
              {live.muted ? <MicOff /> : <Mic />}
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-12 w-12 rounded-full"
              onClick={() => setCaptions((c) => !c)}
              aria-label={captions ? 'Hide captions' : 'Show captions'}>
              {captions ? <Captions /> : <CaptionsOff />}
            </Button>
            <Button variant="destructive" className="h-12 rounded-full px-6" onClick={live.end} disabled={!inCall}>
              <PhoneOff /> End interview
            </Button>
          </div>
        </div>

        {/* Transcript */}
        <aside className="flex max-h-[32rem] flex-col rounded-2xl border bg-card lg:max-h-none">
          <div className="flex items-center justify-between border-b px-5 py-3">
            <h2 className="text-sm font-medium">Transcript</h2>
            <span className="font-mono text-xs text-muted-foreground">
              {questionIndex < 0 ? 'Intro' : `Q${questionIndex + 1}/${questionCount}`}
            </span>
          </div>
          <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-5 py-4 lg:h-0 lg:min-h-full">
            {transcript.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">The conversation will appear here as you talk.</p>
            ) : (
              transcript.map((line, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>
                  <p
                    className={cn(
                      'text-xs font-medium',
                      line.role === 'interviewer' ? 'text-primary' : 'text-muted-foreground',
                    )}>
                    {line.role === 'interviewer' ? INTERVIEWER.name : 'You'}
                  </p>
                  <p className="mt-0.5 text-sm leading-relaxed">{line.text}</p>
                </motion.div>
              ))
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
