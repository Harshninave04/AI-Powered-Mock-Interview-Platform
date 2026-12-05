'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Loader2, Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { toast } from 'sonner';
import { createInterview } from '@/app/actions/interview';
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

const presets = [
  { jobPosition: 'Frontend Engineer', jobDesc: 'React, TypeScript, Next.js, CSS, web performance' },
  { jobPosition: 'Backend Engineer', jobDesc: 'Node.js, PostgreSQL, REST APIs, system design, AWS' },
  { jobPosition: 'Data Analyst', jobDesc: 'SQL, Python, pandas, dashboards, statistics' },
  { jobPosition: 'Product Manager', jobDesc: 'Roadmapping, user research, metrics, stakeholder management' },
];

const loadingSteps = ['Reading the role…', 'Calibrating to your experience…', 'Drafting questions…', 'Writing model answers…'];

const empty = { jobPosition: '', jobDesc: '', jobExperience: '' };

export function NewInterviewDialog({ trigger }) {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState(empty);
  const [error, setError] = useState('');
  const [pending, startTransition] = useTransition();
  const [stepIndex, setStepIndex] = useState(0);
  const router = useRouter();

  useEffect(() => {
    if (!pending) return setStepIndex(0);
    const id = setInterval(() => setStepIndex((i) => Math.min(i + 1, loadingSteps.length - 1)), 2200);
    return () => clearInterval(id);
  }, [pending]);

  const update = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));

  const onOpenChange = (next) => {
    if (pending) return; // don't close while generating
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
      const res = await createInterview(values);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      toast.success('Your interview is ready');
      router.push(`/dashboard/interview/${res.mockId}`);
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button>
            <Plus /> New interview
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New mock interview</DialogTitle>
          <DialogDescription>Tell us about the role. We’ll generate five questions matched to it.</DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {presets.map((p) => (
              <button
                key={p.jobPosition}
                type="button"
                disabled={pending}
                onClick={() => setValues((v) => ({ ...v, ...p }))}
                className="rounded-full border px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground disabled:opacity-50">
                {p.jobPosition}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            <Label htmlFor="jobPosition">Job position</Label>
            <Input
              id="jobPosition"
              required
              disabled={pending}
              placeholder="e.g. Full Stack Developer"
              value={values.jobPosition}
              onChange={update('jobPosition')}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="jobDesc">Job description / tech stack</Label>
            <Textarea
              id="jobDesc"
              required
              disabled={pending}
              rows={3}
              className="resize-none"
              placeholder="e.g. React, Node.js, PostgreSQL, AWS, Agile"
              value={values.jobDesc}
              onChange={update('jobDesc')}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="jobExperience">Years of experience</Label>
            <Input
              id="jobExperience"
              required
              disabled={pending}
              type="number"
              min={0}
              max={50}
              placeholder="e.g. 3"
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

          <div className="flex items-center justify-between gap-3 pt-1">
            <div className="h-5 overflow-hidden text-sm text-muted-foreground" aria-live="polite">
              <AnimatePresence mode="wait">
                {pending && (
                  <motion.span
                    key={stepIndex}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="block">
                    {loadingSteps[stepIndex]}
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="animate-spin" />}
              {pending ? 'Generating' : 'Create interview'}
              {!pending && <ArrowRight />}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
