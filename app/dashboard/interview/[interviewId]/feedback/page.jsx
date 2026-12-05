import { ArrowLeft, BookOpenCheck, MessageSquareQuote, Mic, Plus, RotateCcw, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FadeIn } from '@/components/motion';
import { ScoreRing } from '@/components/ScoreRing';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { requirePageUser } from '@/lib/auth';
import { getInterview, getInterviewAnswers } from '@/lib/data';
import { average, formatDate, scoreLabel } from '@/lib/utils';
import { EmptyState } from '../../../_components/EmptyState';
import { ScoreBadge } from '../../../_components/ScoreBadge';

export const metadata = { title: 'Feedback' };

function Block({ icon: Icon, title, children, tone = 'muted' }) {
  const tones = {
    muted: 'bg-muted/50',
    primary: 'bg-primary/5 ring-1 ring-inset ring-primary/15',
  };
  return (
    <div className={`rounded-lg p-4 ${tones[tone]}`}>
      <h4 className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
        <Icon className="h-3.5 w-3.5" />
        {title}
      </h4>
      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-foreground/90">{children}</p>
    </div>
  );
}

export default async function FeedbackPage({ params }) {
  const user = await requirePageUser();
  const [interview, answers] = await Promise.all([
    getInterview(params.interviewId, user.email),
    getInterviewAnswers(params.interviewId, user.email),
  ]);
  if (!interview) notFound();

  const startHref = `/dashboard/interview/${interview.mockId}/start`;
  const back = (
    <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
      <ArrowLeft className="h-4 w-4" /> All interviews
    </Link>
  );

  if (answers.length === 0) {
    return (
      <div className="space-y-6">
        {back}
        <EmptyState
          icon={Mic}
          title="No answers yet"
          description="Answer at least one question in this interview to see your feedback here.">
          <Button asChild>
            <Link href={startHref}>Start interview</Link>
          </Button>
        </EmptyState>
      </div>
    );
  }

  // Merge questions with answers (in question order), including unanswered ones.
  const items = interview.questions.map((q) => ({
    question: q.Question,
    modelAnswer: q.Answer,
    answer: answers.find((a) => a.question === q.Question) ?? null,
  }));
  // Legacy answers whose question text no longer matches are still shown.
  for (const a of answers) {
    if (!items.some((i) => i.answer === a)) items.push({ question: a.question, modelAnswer: a.correctAns, answer: a });
  }

  const ratings = answers.map((a) => a.rating).filter((r) => r != null);
  const overall = average(ratings);
  const answered = items.filter((i) => i.answer).length;

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      {back}

      <FadeIn className="overflow-hidden rounded-2xl border bg-card">
        <div className="flex flex-col gap-8 p-6 sm:flex-row sm:items-center sm:p-8">
          <ScoreRing score={overall} />
          <div className="flex-1">
            <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Interview feedback</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">{interview.jobPosition}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {formatDate(interview.createdAt)} · {answered} of {interview.questions.length} questions answered
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Badge variant="outline">Overall: {scoreLabel(overall)}</Badge>
              {ratings.length > 1 && (
                <>
                  <Badge variant="outline">Best {Math.max(...ratings).toFixed(1)}</Badge>
                  <Badge variant="outline">Lowest {Math.min(...ratings).toFixed(1)}</Badge>
                </>
              )}
            </div>
          </div>
          <div className="flex gap-2 sm:flex-col">
            <Button asChild>
              <Link href={startHref}>
                <RotateCcw /> Practice again
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/dashboard">
                <Plus /> New interview
              </Link>
            </Button>
          </div>
        </div>
      </FadeIn>

      <FadeIn delay={0.1}>
        <h2 className="mb-3 text-sm font-medium text-muted-foreground">Question breakdown</h2>
        <Accordion type="multiple" defaultValue={['q-0']} className="space-y-3">
          {items.map((item, i) => (
            <AccordionItem key={i} value={`q-${i}`} className="overflow-hidden rounded-xl border bg-card px-5">
              <AccordionTrigger className="hover:no-underline">
                <span className="flex min-w-0 flex-1 items-start gap-4">
                  <span className="mt-0.5 font-mono text-xs text-muted-foreground">{String(i + 1).padStart(2, '0')}</span>
                  <span className="flex-1 text-sm font-medium leading-relaxed sm:text-[15px]">{item.question}</span>
                  {item.answer ? (
                    <ScoreBadge score={item.answer.rating} className="mt-0.5 shrink-0" />
                  ) : (
                    <Badge variant="muted" className="mt-0.5 shrink-0">
                      Not answered
                    </Badge>
                  )}
                </span>
              </AccordionTrigger>
              <AccordionContent className="space-y-3 pb-5">
                {item.answer && (
                  <>
                    <Block icon={MessageSquareQuote} title="Your answer">
                      {item.answer.userAns}
                    </Block>
                    <Block icon={Sparkles} title="Feedback" tone="primary">
                      {item.answer.feedback}
                    </Block>
                  </>
                )}
                {item.modelAnswer && (
                  <Block icon={BookOpenCheck} title="Model answer">
                    {item.modelAnswer}
                  </Block>
                )}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </FadeIn>
    </div>
  );
}
