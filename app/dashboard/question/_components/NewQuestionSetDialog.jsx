'use client';

import { Loader2, Plus, Sparkles } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { createQuestionSet } from '@/app/actions/questions';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

const types = ['Technical', 'Behavioral', 'System design', 'Coding / DSA', 'HR'];
const empty = { jobPosition: '', jobDesc: '', typeQuestion: 'Technical', company: '', jobExperience: '' };

export function NewQuestionSetDialog({ trigger }) {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState(empty);
  const [error, setError] = useState('');
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const update = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));

  const onOpenChange = (next) => {
    if (pending) return;
    setOpen(next);
    if (!next) {
      setValues(empty);
      setError('');
    }
  };

  const onSubmit = (e) => {
    e.preventDefault();
    setError('');
    startTransition(async () => {
      const res = await createQuestionSet(values);
      if (!res.ok) return setError(res.error);
      toast.success('Question set generated');
      router.push(`/dashboard/question/${res.id}`);
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button>
            <Plus /> New question set
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Generate a question set</DialogTitle>
          <DialogDescription>Eight questions with model answers, styled after your target company.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="qs-position">Job position</Label>
              <Input
                id="qs-position"
                required
                disabled={pending}
                placeholder="e.g. SDE II"
                value={values.jobPosition}
                onChange={update('jobPosition')}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="qs-company">Target company</Label>
              <Input
                id="qs-company"
                required
                disabled={pending}
                placeholder="e.g. Google"
                value={values.company}
                onChange={update('company')}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="qs-desc">Tech stack / description</Label>
            <Textarea
              id="qs-desc"
              required
              disabled={pending}
              rows={2}
              className="resize-none"
              placeholder="e.g. Java, distributed systems, Kubernetes"
              value={values.jobDesc}
              onChange={update('jobDesc')}
            />
          </div>
          <div className="space-y-2">
            <Label>Question type</Label>
            <div className="flex flex-wrap gap-2">
              {types.map((t) => (
                <button
                  key={t}
                  type="button"
                  disabled={pending}
                  onClick={() => setValues((v) => ({ ...v, typeQuestion: t }))}
                  className={cn(
                    'rounded-full border px-3 py-1 text-xs transition-colors',
                    values.typeQuestion === t
                      ? 'border-foreground bg-foreground text-background'
                      : 'text-muted-foreground hover:border-foreground/30 hover:text-foreground',
                  )}>
                  {t}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="qs-exp">Years of experience</Label>
            <Input
              id="qs-exp"
              required
              disabled={pending}
              type="number"
              min={0}
              max={50}
              placeholder="e.g. 2"
              value={values.jobExperience}
              onChange={update('jobExperience')}
              className="w-32"
            />
          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}

          <div className="flex justify-end">
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2 className="animate-spin" /> : <Sparkles />}
              {pending ? 'Generating…' : 'Generate questions'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
