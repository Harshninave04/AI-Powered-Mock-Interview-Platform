import { ArrowUpRight, Building2, Library, Plus } from 'lucide-react';
import Link from 'next/link';
import { Stagger, StaggerItem } from '@/components/motion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { requirePageUser } from '@/lib/auth';
import { getQuestionSets } from '@/lib/data';
import { formatDate } from '@/lib/utils';
import { EmptyState } from '../_components/EmptyState';
import { PageHeader } from '../_components/PageHeader';
import { NewQuestionSetDialog } from './_components/NewQuestionSetDialog';

export const metadata = { title: 'Question bank' };

export default async function QuestionBankPage() {
  const user = await requirePageUser();
  const sets = await getQuestionSets(user.email);

  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Question bank"
        title="Prepare for a specific company"
        description="Generate study sets with model answers for any role, company and question type — then review them at your own pace.">
        <NewQuestionSetDialog />
      </PageHeader>

      {sets.length === 0 ? (
        <EmptyState
          icon={Library}
          title="No question sets yet"
          description="Generate your first set of company-specific questions with model answers.">
          <NewQuestionSetDialog
            trigger={
              <Button>
                <Plus /> Generate a question set
              </Button>
            }
          />
        </EmptyState>
      ) : (
        <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sets.map((set) => (
            <StaggerItem key={set.id}>
              <Link
                href={`/dashboard/question/${set.id}`}
                className="group flex h-full flex-col rounded-xl border bg-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate font-semibold">{set.jobPosition}</h3>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                      <Building2 className="h-3.5 w-3.5" /> {set.company}
                    </p>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground" />
                </div>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  <Badge variant="default">{set.typeQuestion}</Badge>
                  <Badge variant="muted">{set.count} questions</Badge>
                </div>
                <p className="mt-auto pt-5 text-xs text-muted-foreground">
                  {formatDate(set.createdAt)} · {set.jobExperience} yrs experience
                </p>
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      )}
    </div>
  );
}
