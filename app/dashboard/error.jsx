'use client';

import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function DashboardError({ reset }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border bg-card px-6 py-20 text-center">
      <AlertTriangle className="h-8 w-8 text-warning" />
      <h2 className="mt-4 text-lg font-semibold">Something went wrong</h2>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        We couldn’t load this page. Check your connection and try again.
      </p>
      <Button variant="outline" className="mt-6" onClick={reset}>
        <RotateCcw /> Try again
      </Button>
    </div>
  );
}
