import { ArrowLeft, Building2 } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FadeIn } from '@/components/motion';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { requirePageUser } from '@/lib/auth';
import { getQuestionSet } from '@/lib/data';
import { formatDate, splitTags } from '@/lib/utils';

export const metadata = { title: 'Question set' };

export default async function QuestionSetPage({ params }) {
  const user = await requirePageUser();
  const set = await getQuestionSet(params.id, user.email);
  if (!set) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <Link
        href="/dashboard/question"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Question bank
      </Link>

      <FadeIn>
        <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">{set.typeQuestion} questions</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">{set.jobPosition}</h1>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Badge variant="outline">
            <Building2 className="h-3 w-3" /> {set.company}
          </Badge>
          <Badge variant="outline">{set.jobExperience} yrs experience</Badge>
          {splitTags(set.jobDesc, 3).map((t) => (
            <Badge key={t} variant="muted">
              {t}
            </Badge>
          ))}
          <span className="text-xs text-muted-foreground">· {formatDate(set.createdAt)}</span>
        </div>
      </FadeIn>

      <FadeIn delay={0.08}>
        <Accordion type="multiple" className="space-y-3">
          {set.questions.map((q, i) => (
            <AccordionItem key={i} value={`q-${i}`} className="rounded-xl border bg-card px-5">
              <AccordionTrigger className="hover:no-underline">
                <span className="flex flex-1 items-start gap-4">
                  <span className="mt-0.5 font-mono text-xs text-muted-foreground">{String(i + 1).padStart(2, '0')}</span>
                  <span className="text-sm font-medium leading-relaxed sm:text-[15px]">{q.Question}</span>
                </span>
              </AccordionTrigger>
              <AccordionContent>
                <div className="ml-8 whitespace-pre-line rounded-lg bg-muted/50 p-4 leading-relaxed text-foreground/90">
                  {q.Answer}
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </FadeIn>
    </div>
  );
}
