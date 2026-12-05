'use client';

import { UserButton } from '@clerk/nextjs';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Logo } from '@/components/brand/Logo';
import { ModeToggle } from '@/components/ModeToggle';
import { cn } from '@/lib/utils';

const navItems = [
  { name: 'Interviews', href: '/dashboard', match: (p) => p === '/dashboard' || p.startsWith('/dashboard/interview') },
  { name: 'Question bank', href: '/dashboard/question', match: (p) => p.startsWith('/dashboard/question') },
];

export function DashboardHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-lg">
      <div className="container flex h-14 items-center gap-3 sm:gap-6">
        <Logo href="/dashboard" className="shrink-0 [&>span:last-child]:hidden sm:[&>span:last-child]:inline" />
        <nav className="flex h-full items-center gap-1">
          {navItems.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'relative flex h-full items-center whitespace-nowrap px-2 text-sm transition-colors sm:px-3',
                  active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
                )}>
                {item.name}
                {active && (
                  <motion.span
                    layoutId="nav-underline"
                    className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-foreground"
                    transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                  />
                )}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <ModeToggle />
          <div className="flex h-8 w-8 items-center justify-center">
            <UserButton afterSignOutUrl="/" />
          </div>
        </div>
      </div>
    </header>
  );
}
