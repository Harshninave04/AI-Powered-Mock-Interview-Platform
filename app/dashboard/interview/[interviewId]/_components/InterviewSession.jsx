'use client';

import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  Mic,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { submitAnswer, transcribeRecording } from '@/app/actions/interview';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { cn, scoreLabel } from '@/lib/utils';
import { ScoreBadge } from '../../../_components/ScoreBadge';
import { CameraTile } from './CameraTile';
import { useRecorder } from './useRecorder';

const ease = [0.22, 1, 0.36, 1];
const formatTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

export function InterviewSession({ mockId, jobPosition, questions, initialResults }) {
  const [index, setIndex] = useState(() => {
    const firstUnanswered = questions.findIndex((_, i) => !initialResults[i]);
    return firstUnanswered === -1 ? 0 : firstUnanswered;
  });
  const [direction, setDirection] = useState(1);
  const [results, setResults] = useState(initialResults);
  const [draft, setDraft] = useState('');
  const [phase, setPhase] = useState('idle'); // idle | transcribing | evaluating
  const [retrying, setRetrying] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const recorder = useRecorder();

  const question = questions[index];
  const result = results[index];
  const answeredCount = Object.keys(results).length;
  const busy = phase !== 'idle' || recorder.isRecording;
  const showResult = result && !retrying;

  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  useEffect(() => stopSpeaking, [stopSpeaking]);

  const goTo = (next) => {
    if (next === index || next < 0 || next >= questions.length || busy) return;
    stopSpeaking();
    setDirection(next > index ? 1 : -1);
    setIndex(next);
    setDraft('');
    setRetrying(false);
  };

  const toggleSpeak = () => {
    if (!('speechSynthesis' in window)) {
      toast.error('Your browser does not support text-to-speech.');
      return;
    }
    if (speaking) return stopSpeaking();
    const utterance = new SpeechSynthesisUtterance(question);
    utterance.rate = 0.98;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
    setSpeaking(true);
  };

  const toggleRecording = async () => {
    if (recorder.isRecording) {
      const blob = await recorder.stop();
      if (!blob || blob.size === 0) return;
      setPhase('transcribing');
      const formData = new FormData();
      formData.append('audio', blob, 'answer');
      const res = await transcribeRecording(formData);
      setPhase('idle');
      if (!res.ok) return toast.error(res.error);
      if (!res.text) return toast.warning('We couldn’t hear anything. Try recording again.');
      setDraft((d) => (d ? `${d.trim()} ${res.text}` : res.text));
      return;
    }
    try {
      stopSpeaking();
      await recorder.start();
    } catch {
      toast.error('Microphone access was blocked. You can still type your answer.');
    }
  };

  const onSubmit = async () => {
    setPhase('evaluating');
    const res = await submitAnswer({ mockId, questionIndex: index, answer: draft });
    setPhase('idle');
    if (!res.ok) return toast.error(res.error);
    setResults((r) => ({ ...r, [index]: { rating: res.rating, feedback: res.feedback, answer: draft.trim() } }));
    setDraft('');
    setRetrying(false);
    toast.success('Answer saved and scored');
  };

  const isLast = index === questions.length - 1;
  const allAnswered = answeredCount === questions.length;

  return (
    <div className="mx-auto max-w-6xl">
      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href={`/dashboard/interview/${mockId}`}
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" /> {jobPosition}
          </Link>
        </div>
        <Button variant={allAnswered ? 'default' : 'outline'} size="sm" asChild>
          <Link
            href={`/dashboard/interview/${mockId}/feedback`}
            aria-disabled={answeredCount === 0}
            className={cn(answeredCount === 0 && 'pointer-events-none opacity-50')}>
            Finish & view feedback <ArrowRight />
          </Link>
        </Button>
      </div>

      {/* Progress */}
      <div className="mt-6 flex gap-1.5" role="tablist" aria-label="Questions">
        {questions.map((_, i) => (
          <button
            key={i}
            role="tab"
            aria-selected={i === index}
            aria-label={`Question ${i + 1}${results[i] ? ' (answered)' : ''}`}
            disabled={busy}
            onClick={() => goTo(i)}
            className="group flex-1 py-2 disabled:cursor-not-allowed">
            <span
              className={cn(
                'block h-1.5 rounded-full transition-colors',
                i === index ? 'bg-foreground' : results[i] ? 'bg-primary/60' : 'bg-muted group-hover:bg-muted-foreground/30',
              )}
            />
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        {/* Question + answer */}
        <div className="flex flex-col gap-4 lg:col-span-3">
          <div className="relative overflow-hidden rounded-xl border bg-card p-6 sm:p-8">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-muted-foreground">
                QUESTION {String(index + 1).padStart(2, '0')} / {String(questions.length).padStart(2, '0')}
              </span>
              <Button variant="ghost" size="sm" onClick={toggleSpeak} className="-mr-2 text-muted-foreground">
                {speaking ? <VolumeX /> : <Volume2 />}
                {speaking ? 'Stop' : 'Listen'}
              </Button>
            </div>
            <AnimatePresence mode="wait" custom={direction} initial={false}>
              <motion.h2
                key={index}
                custom={direction}
                initial={{ opacity: 0, x: direction * 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: direction * -24 }}
                transition={{ duration: 0.3, ease }}
                className="mt-4 text-balance text-xl font-medium leading-snug tracking-tight sm:text-2xl">
                {question}
              </motion.h2>
            </AnimatePresence>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {showResult ? (
              <motion.div
                key={`result-${index}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3, ease }}
                className="rounded-xl border bg-card p-6">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <Sparkles className="h-4 w-4 text-primary" />
                    AI feedback
                    <span className="text-muted-foreground">· {scoreLabel(result.rating)}</span>
                  </div>
                  <ScoreBadge score={result.rating} />
                </div>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{result.feedback}</p>
                {result.answer && (
                  <details className="group mt-4 rounded-lg bg-muted/50 px-4 py-3 text-sm">
                    <summary className="cursor-pointer select-none text-muted-foreground">Your answer</summary>
                    <p className="mt-2 whitespace-pre-line leading-relaxed">{result.answer}</p>
                  </details>
                )}
                <div className="mt-5 flex flex-wrap justify-between gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setRetrying(true)}>
                    <RotateCcw /> Answer again
                  </Button>
                  {!isLast ? (
                    <Button size="sm" onClick={() => goTo(index + 1)}>
                      Next question <ArrowRight />
                    </Button>
                  ) : (
                    <Button size="sm" asChild>
                      <Link href={`/dashboard/interview/${mockId}/feedback`}>
                        View full feedback <ArrowRight />
                      </Link>
                    </Button>
                  )}
                </div>
              </motion.div>
            ) : (
              <motion.div
                key={`answer-${index}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3, ease }}
                className="rounded-xl border bg-card p-4 sm:p-5">
                <label htmlFor="answer" className="text-sm font-medium">
                  Your answer
                </label>
                <div className="relative mt-2">
                  <Textarea
                    id="answer"
                    rows={6}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    disabled={phase !== 'idle'}
                    placeholder="Press record and answer out loud — your words will appear here. You can also type."
                    className="resize-none leading-relaxed"
                  />
                  <AnimatePresence>
                    {phase !== 'idle' && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 flex items-center justify-center gap-2 rounded-lg bg-background/80 text-sm text-muted-foreground backdrop-blur-[2px]">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        {phase === 'transcribing' ? 'Transcribing your answer…' : 'Evaluating your answer…'}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <span className="hidden text-xs text-muted-foreground sm:inline">
                    {draft.trim() ? `${draft.trim().split(/\s+/).length} words` : 'Tip: aim for 60–90 seconds'}
                  </span>
                  <div className="flex gap-2">
                    {/* Compact recorder for small screens (the large one sits below the camera) */}
                    <Button
                      variant={recorder.isRecording ? 'destructive' : 'outline'}
                      size="sm"
                      onClick={toggleRecording}
                      disabled={phase !== 'idle'}
                      className="lg:hidden">
                      {recorder.isRecording ? <Square className="fill-current" /> : <Mic />}
                      {recorder.isRecording ? formatTime(recorder.seconds) : 'Record'}
                    </Button>
                    {retrying && (
                      <Button variant="ghost" size="sm" onClick={() => setRetrying(false)} disabled={busy}>
                        Cancel
                      </Button>
                    )}
                    <Button size="sm" onClick={onSubmit} disabled={busy || draft.trim().length < 10}>
                      {phase === 'evaluating' ? <Loader2 className="animate-spin" /> : <Send />}
                      Submit answer
                    </Button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Camera + recorder */}
        <div className="flex flex-col gap-4 lg:col-span-2">
          <CameraTile className="aspect-[4/3]">
            <AnimatePresence>
              {recorder.isRecording && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 font-mono text-xs text-white backdrop-blur">
                  <motion.span
                    className="h-2 w-2 rounded-full bg-red-500"
                    animate={{ opacity: [1, 0.3, 1] }}
                    transition={{ duration: 1.2, repeat: Infinity }}
                  />
                  REC {formatTime(recorder.seconds)}
                </motion.div>
              )}
            </AnimatePresence>
          </CameraTile>

          <div className="flex flex-col items-center gap-3 rounded-xl border bg-card p-6">
            <div className="relative">
              {recorder.isRecording && (
                <motion.span
                  className="absolute inset-0 rounded-full bg-red-500/30"
                  animate={{ scale: [1, 1.5], opacity: [0.6, 0] }}
                  transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
                />
              )}
              <button
                type="button"
                onClick={toggleRecording}
                disabled={phase !== 'idle' || Boolean(showResult)}
                aria-label={recorder.isRecording ? 'Stop recording' : 'Start recording'}
                className={cn(
                  'relative flex h-16 w-16 items-center justify-center rounded-full text-white shadow-lg transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40',
                  recorder.isRecording ? 'bg-red-500 hover:bg-red-600' : 'bg-foreground text-background hover:scale-105',
                )}>
                {recorder.isRecording ? <Square className="h-5 w-5 fill-current" /> : <Mic className="h-6 w-6" />}
              </button>
            </div>
            <p className="text-center text-sm text-muted-foreground">
              {showResult
                ? 'Answered. Choose “Answer again” to try once more.'
                : recorder.isRecording
                  ? 'Recording… press stop when you’re done.'
                  : phase === 'transcribing'
                    ? 'Turning your speech into text…'
                    : draft
                      ? 'Review your transcript, then submit.'
                      : 'Press to start recording your answer.'}
            </p>
          </div>

          <div className="flex items-center justify-between">
            <Button variant="ghost" size="sm" onClick={() => goTo(index - 1)} disabled={index === 0 || busy}>
              <ArrowLeft /> Previous
            </Button>
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Check className="h-3.5 w-3.5" /> {answeredCount}/{questions.length} answered
            </span>
            <Button variant="ghost" size="sm" onClick={() => goTo(index + 1)} disabled={isLast || busy}>
              Next <ArrowRight />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
