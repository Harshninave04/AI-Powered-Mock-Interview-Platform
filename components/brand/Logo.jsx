import Link from 'next/link';
import { cn } from '@/lib/utils';

export function LogoMark({ className }) {
  return (
    <span
      className={cn(
        'inline-flex h-8 w-8 items-center justify-center rounded-lg bg-foreground text-background',
        className,
      )}>
      {/* Speech bubble with a sound wave: "an interview you speak through" */}
      <svg viewBox="0 0 24 24" fill="none" className="h-[18px] w-[18px]" aria-hidden="true">
        <path
          d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4 3v-3h0A2 2 0 0 1 4 15V6.5Z"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <path d="M9 9v3.5M12 7.75v6M15 9v3.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      </svg>
    </span>
  );
}

export function Logo({ href = '/', className }) {
  return (
    <Link href={href} className={cn('flex items-center gap-2.5 font-semibold tracking-tight', className)}>
      <LogoMark />
      <span>
        Mock Interview<span className="ml-1 font-mono text-xs font-medium text-primary">AI</span>
      </span>
    </Link>
  );
}
