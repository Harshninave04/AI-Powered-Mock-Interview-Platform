'use client';

import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, ListOrdered, Mic, PencilLine, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { splitTags } from '@/lib/utils';
import { CameraTile } from './CameraTile';

const tips = [
  { icon: Mic, text: 'Press record and answer out loud, as you would in a real interview.' },
  { icon: PencilLine, text: 'Your answer is transcribed — fix anything before you submit it.' },
  { icon: Sparkles, text: 'Each answer is scored from 1 to 10 with specific feedback.' },
  { icon: CheckCircle2, text: 'Answer in any order. You can re-answer a question at any time.' },
];

export function InterviewLobby({ interview, answeredCount }) {
  const { mockId, jobPosition, jobDesc, jobExperience, questions } = interview;
  const minutes = questions.length * 2;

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
        <div className="rounded-xl border bg-card p-6 lg:col-span-2">
          <h2 className="font-semibold">How this works</h2>
          <ul className="mt-5 space-y-4">
            {tips.map((tip) => (
              <li key={tip.text} className="flex gap-3 text-sm text-muted-foreground">
                <tip.icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                {tip.text}
              </li>
            ))}
          </ul>
          <div className="mt-6 rounded-lg bg-muted/60 p-4 text-xs leading-relaxed text-muted-foreground">
            Allow microphone access when prompted. Find a quiet spot — background noise affects transcription.
          </div>
        </div>

        <div className="flex flex-col gap-4 lg:col-span-3">
          <CameraTile className="aspect-video" />
          <Button size="lg" asChild className="w-full sm:ml-auto sm:w-auto">
            <Link href={`/dashboard/interview/${mockId}/start`}>
              {answeredCount > 0 ? 'Continue interview' : 'Start interview'} <ArrowRight />
            </Link>
          </Button>
        </div>
      </div>
    </motion.div>
  );
}
