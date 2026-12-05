import { Award, Layers, MessageSquareText, Plus, TrendingUp } from 'lucide-react';
import { Stagger, StaggerItem } from '@/components/motion';
import { Button } from '@/components/ui/button';
import { requirePageUser } from '@/lib/auth';
import { getDashboardData } from '@/lib/data';
import { EmptyState } from './_components/EmptyState';
import { InterviewCard } from './_components/InterviewCard';
import { NewInterviewDialog } from './_components/NewInterviewDialog';
import { PageHeader } from './_components/PageHeader';

export const metadata = { title: 'Interviews' };

function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <div className="rounded-xl border bg-card p-5">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Icon className="h-4 w-4" />
        {label}
      </div>
      <p className="mt-3 font-mono text-3xl font-semibold tabular-nums tracking-tight">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export default async function DashboardPage() {
  const user = await requirePageUser();
  const { interviews, stats } = await getDashboardData(user.email);

  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Dashboard"
        title={user.firstName ? `Welcome back, ${user.firstName}` : 'Welcome back'}
        description="Create a mock interview for any role, answer out loud and track how your scores improve.">
        <NewInterviewDialog />
      </PageHeader>

      <Stagger className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StaggerItem>
          <StatCard icon={Layers} label="Interviews" value={stats.total} />
        </StaggerItem>
        <StaggerItem>
          <StatCard icon={MessageSquareText} label="Answers given" value={stats.answered} />
        </StaggerItem>
        <StaggerItem>
          <StatCard
            icon={TrendingUp}
            label="Average score"
            value={stats.averageScore != null ? stats.averageScore.toFixed(1) : '—'}
            hint={stats.averageScore != null ? 'out of 10' : 'Answer a question to get scored'}
          />
        </StaggerItem>
        <StaggerItem>
          <StatCard icon={Award} label="Best interview" value={stats.best != null ? stats.best.toFixed(1) : '—'} />
        </StaggerItem>
      </Stagger>

      <section>
        <h2 className="mb-4 text-sm font-medium text-muted-foreground">Your interviews</h2>
        {interviews.length === 0 ? (
          <EmptyState
            icon={Layers}
            title="No interviews yet"
            description="Create your first mock interview — it takes about 20 seconds to generate.">
            <NewInterviewDialog
              trigger={
                <Button>
                  <Plus /> Create your first interview
                </Button>
              }
            />
          </EmptyState>
        ) : (
          <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {interviews.map((interview) => (
              <StaggerItem key={interview.mockId}>
                <InterviewCard interview={interview} />
              </StaggerItem>
            ))}
          </Stagger>
        )}
      </section>
    </div>
  );
}
