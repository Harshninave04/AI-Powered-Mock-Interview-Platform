import { ArrowRight, BarChart3, Calendar } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { formatDate, splitTags } from '@/lib/utils';
import { ScoreBadge } from './ScoreBadge';

export function InterviewCard({ interview }) {
  const { mockId, jobPosition, jobDesc, jobExperience, createdAt, questionCount, answeredCount, score } = interview;
  const progress = questionCount ? Math.round((answeredCount / questionCount) * 100) : 0;
  const started = answeredCount > 0;
  const complete = questionCount > 0 && answeredCount >= questionCount;
  const years = Number(jobExperience);

  return (
    <div className="group flex h-full flex-col rounded-xl border bg-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate font-semibold">{jobPosition || 'Untitled position'}</h3>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Calendar className="h-3.5 w-3.5" />
            {formatDate(createdAt)} · {years} {years === 1 ? 'year' : 'years'}
          </p>
        </div>
        <ScoreBadge score={score} />
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {splitTags(jobDesc, 3).map((tag) => (
          <span key={tag} className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
            {tag}
          </span>
        ))}
      </div>

      <div className="mt-auto pt-5">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            {answeredCount} of {questionCount} answered
          </span>
          <span className="font-mono">{progress}%</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} />
        </div>

        <div className="mt-4 flex gap-2">
          {started && (
            <Button variant="outline" size="sm" asChild className="flex-1">
              <Link href={`/dashboard/interview/${mockId}/feedback`}>
                <BarChart3 /> Feedback
              </Link>
            </Button>
          )}
          <Button variant={started ? 'secondary' : 'default'} size="sm" asChild className="flex-1">
            <Link href={`/dashboard/interview/${mockId}${started ? '/start' : ''}`}>
              {complete ? 'Practice again' : started ? 'Continue' : 'Start'} <ArrowRight />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
