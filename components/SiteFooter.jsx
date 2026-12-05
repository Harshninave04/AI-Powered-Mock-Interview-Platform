import { Github } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';

export const REPO_URL = 'https://github.com/Harshninave04/AI-Powered-Mock-Interview-Platform';

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="container flex flex-col items-center justify-between gap-4 py-8 text-sm text-muted-foreground sm:flex-row">
        <Logo className="text-foreground" />
        <p>Built with Next.js, Google Gemini, Clerk and Neon Postgres.</p>
        <a
          href={REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 transition-colors hover:text-foreground">
          <Github className="h-4 w-4" />
          Source code
        </a>
      </div>
    </footer>
  );
}
