import { CheckCircle2 } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';

const points = [
  'Questions tailored to your role, stack and seniority',
  'Answer out loud — transcribed and scored by AI',
  'Concrete feedback and model answers for every question',
];

export default function AuthLayout({ children }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-zinc-950 p-10 text-zinc-50 lg:flex">
        <div className="bg-dots absolute inset-0 opacity-40 invert" />
        <div className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-primary/30 blur-3xl" />
        <Logo className="relative [&>span:first-child]:bg-white [&>span:first-child]:text-zinc-950" />
        <div className="relative max-w-md">
          <h2 className="text-3xl font-semibold tracking-tight">Walk into your next interview already warmed up.</h2>
          <ul className="mt-8 space-y-4 text-sm text-zinc-300">
            {points.map((p) => (
              <li key={p} className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                {p}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative font-mono text-xs text-zinc-500">Powered by Google Gemini</p>
      </aside>
      <main className="flex flex-col items-center justify-center gap-8 p-6">
        <Logo className="lg:hidden" />
        {children}
      </main>
    </div>
  );
}
