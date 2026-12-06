'use client';

import { motion } from 'framer-motion';
import { ArrowLeft, ArrowUpRight, AudioLines, Clock, Headphones, ListOrdered, Mic, PencilLine, Sparkles, Video } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { INTERVIEWER } from '@/lib/live-shared';
import { cn, splitTags } from '@/lib/utils';
import { CameraTile } from './CameraTile';

const tips = [
  { icon: Mic, text: 'Allow microphone access when your browser asks.' },
  { icon: Headphones, text: 'Use headphones for the live interview so the interviewer doesn’t hear herself.' },
  { icon: Video, text: 'Your camera is only shown to you — video is never recorded or uploaded.' },
  { icon: Sparkles, text: 'Every answer is scored from 1 to 10 with specific feedback and a model answer.' },
];

function ModeCard({ href, icon: Icon, title, badge, description, primary }) {
  return (
    <Link
      href={href}
      className={cn(
        'group relative flex flex-col rounded-xl border p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/5',
        primary ? 'border-primary/40 bg-primary/[0.04] ring-1 ring-primary/20' : 'bg-card',
      )}>
      <div className="flex items-center justify-between">
        <span
          className={cn(
            'flex h-9 w-9 items-center justify-center rounded-lg',
            primary ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground',
          )}>
          <Icon className="h-4 w-4" />
        </span>
        <ArrowUpRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground" />
      </div>
      <h3 className="mt-4 flex items-center gap-2 font-semibold">
        {title}
        {badge && <Badge>{badge}</Badge>}
      </h3>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
    </Link>
  );
}

export function InterviewLobby({ interview, answeredCount }) {
  const { mockId, jobPosition, jobDesc, jobExperience, questions } = interview;
  const minutes = questions.length * 2 + 2;

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
      <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> All interviews
      </Link>

      <div className="mt-6 flex flex-col gap-2">
        <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Get ready</p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{jobPosition}</h1>
        <div className="mt-1 flex flex-wrap gap-2">
          <Badge variant="outline">
            {jobExperience} {Number(jobExperience) === 1 ? 'year' : 'years'} experience
          </Badge>
          <Badge variant="outline">
            <ListOrdered className="h-3 w-3" /> {questions.length} questions
          </Badge>
          <Badge variant="outline">
            <Clock className="h-3 w-3" /> ~{minutes} min
          </Badge>
          {splitTags(jobDesc, 4).map((t) => (
            <Badge key={t} variant="muted">
              {t}
            </Badge>
          ))}
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-5">
        <div className="flex flex-col gap-4 lg:col-span-3">
          <div className="grid gap-4 sm:grid-cols-2">
            <ModeCard
              primary
              href={`/dashboard/interview/${mockId}/live`}
              icon={AudioLines}
              title="Live interview"
              badge="Recommended"
              description={`Talk with ${INTERVIEWER.name}, an AI interviewer, in real time. She listens, asks follow-ups and adapts — like the real thing.`}
            />
            <ModeCard
              href={`/dashboard/interview/${mockId}/start`}
              icon={PencilLine}
              title={answeredCount > 0 ? 'Continue practice' : 'Practice mode'}
              description="One question at a time. Record or type, review your transcript, and get feedback after every answer."
            />
          </div>
          <CameraTile className="aspect-[2/1]" />
        </div>

        <div className="rounded-xl border bg-card p-6 lg:col-span-2">
          <h2 className="font-semibold">Before you begin</h2>
          <ul className="mt-5 space-y-4">
            {tips.map((tip) => (
              <li key={tip.text} className="flex gap-3 text-sm text-muted-foreground">
                <tip.icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                {tip.text}
              </li>
            ))}
          </ul>
          <div className="mt-6 rounded-lg bg-muted/60 p-4 text-xs leading-relaxed text-muted-foreground">
            Find a quiet spot — background noise affects how well your answers are understood.
          </div>
        </div>
      </div>
    </motion.div>
  );
}
