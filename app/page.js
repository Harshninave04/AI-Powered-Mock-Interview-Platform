import {
  ArrowRight,
  AudioLines,
  BookOpenCheck,
  Building2,
  FileText,
  Gauge,
  Github,
  ListChecks,
  Mic,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { Logo } from '@/components/brand/Logo';
import { ModeToggle } from '@/components/ModeToggle';
import { FadeIn } from '@/components/motion';
import { REPO_URL, SiteFooter } from '@/components/SiteFooter';
import { Button } from '@/components/ui/button';
import { ContactForm } from './_components/ContactForm';
import { HeroPreview } from './_components/HeroPreview';

const steps = [
  {
    icon: FileText,
    title: 'Describe the role',
    text: 'Paste the job title, tech stack and your years of experience. Gemini drafts five questions pitched at that exact level.',
  },
  {
    icon: Mic,
    title: 'Answer out loud',
    text: 'Turn on your camera, hit record and answer like it’s the real thing. Your speech is transcribed — edit it before submitting.',
  },
  {
    icon: Gauge,
    title: 'Review your feedback',
    text: 'Every answer is scored out of 10 with specific advice, alongside a model answer to compare against.',
  },
];

const features = [
  {
    icon: Sparkles,
    title: 'Role-tailored questions',
    text: 'Questions adapt to the job description, stack and seniority you provide.',
  },
  {
    icon: AudioLines,
    title: 'Voice-first answers',
    text: 'Record your answer and get an editable transcript — or simply type it.',
  },
  {
    icon: ListChecks,
    title: 'Scored, actionable feedback',
    text: 'A 1–10 score and concrete improvement tips for every single answer.',
  },
  {
    icon: BookOpenCheck,
    title: 'Model answers',
    text: 'See what a strong answer looks like right next to your own.',
  },
  {
    icon: Building2,
    title: 'Company question banks',
    text: 'Generate prep sets in the style of the company you’re targeting.',
  },
  {
    icon: ShieldCheck,
    title: 'Private by design',
    text: 'All AI and database calls run on the server. Your sessions are only visible to you.',
  },
];

const stack = ['Next.js 14', 'React', 'Google Gemini', 'Clerk Auth', 'Neon Postgres', 'Drizzle ORM', 'Tailwind CSS', 'Framer Motion'];

function SectionHeading({ eyebrow, title, text }) {
  return (
    <FadeIn className="mx-auto max-w-2xl text-center">
      <p className="font-mono text-xs uppercase tracking-widest text-primary">{eyebrow}</p>
      <h2 className="mt-3 text-balance text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h2>
      {text && <p className="mt-4 text-balance text-muted-foreground">{text}</p>}
    </FadeIn>
  );
}

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-transparent bg-background/70 backdrop-blur-lg supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center justify-between">
          <Logo />
          <nav className="hidden items-center gap-8 text-sm text-muted-foreground md:flex">
            <a href="#how-it-works" className="transition-colors hover:text-foreground">How it works</a>
            <a href="#features" className="transition-colors hover:text-foreground">Features</a>
            <a href="#contact" className="transition-colors hover:text-foreground">Contact</a>
          </nav>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" asChild>
              <a href={REPO_URL} target="_blank" rel="noopener noreferrer" aria-label="GitHub repository">
                <Github />
              </a>
            </Button>
            <ModeToggle />
            <Button size="sm" asChild className="ml-2">
              <Link href="/dashboard">Open app</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="bg-dots mask-fade-b absolute inset-0 -z-10 h-[560px]" />
          <div className="container pb-20 pt-16 text-center sm:pt-24">
            <FadeIn>
              <span className="inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1 text-xs font-medium text-muted-foreground shadow-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                AI interview coach powered by Google Gemini
              </span>
            </FadeIn>
            <FadeIn delay={0.05}>
              <h1 className="mx-auto mt-6 max-w-3xl text-balance text-4xl font-semibold tracking-tighter sm:text-6xl">
                Practice the interview <span className="text-muted-foreground">before it counts.</span>
              </h1>
            </FadeIn>
            <FadeIn delay={0.1}>
              <p className="mx-auto mt-6 max-w-xl text-balance text-lg text-muted-foreground">
                Role-specific questions, spoken answers on camera and instant, scored feedback — so you walk into the
                real one already warmed up.
              </p>
            </FadeIn>
            <FadeIn delay={0.15} className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button size="lg" asChild>
                <Link href="/dashboard">
                  Start a mock interview <ArrowRight />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <a href="#how-it-works">See how it works</a>
              </Button>
            </FadeIn>
            <div className="mt-16">
              <HeroPreview />
            </div>
          </div>
        </section>

        {/* Stack strip */}
        <section className="border-y bg-muted/30">
          <div className="container flex flex-wrap items-center justify-center gap-x-8 gap-y-3 py-6">
            <span className="text-xs font-medium uppercase tracking-widest text-muted-foreground">Built with</span>
            {stack.map((s) => (
              <span key={s} className="font-mono text-sm text-muted-foreground">
                {s}
              </span>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="scroll-mt-16 py-24">
          <div className="container">
            <SectionHeading
              eyebrow="How it works"
              title="From job description to feedback in minutes"
              text="A focused, three-step loop designed to feel like the real thing."
            />
            <div className="mt-14 grid gap-6 md:grid-cols-3">
              {steps.map((step, i) => (
                <FadeIn key={step.title} delay={i * 0.08} className="relative rounded-2xl border bg-card p-6">
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <step.icon className="h-5 w-5" />
                    </span>
                    <span className="font-mono text-sm text-muted-foreground">0{i + 1}</span>
                  </div>
                  <h3 className="mt-6 font-semibold">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.text}</p>
                </FadeIn>
              ))}
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-16 border-t bg-muted/30 py-24">
          <div className="container">
            <SectionHeading
              eyebrow="Features"
              title="Everything you need to prepare with intent"
              text="No generic question lists — every session is built around the role you are actually applying for."
            />
            <div className="mt-14 grid overflow-hidden rounded-2xl border bg-border sm:grid-cols-2 lg:grid-cols-3" style={{ gap: 1 }}>
              {features.map((f, i) => (
                <FadeIn key={f.title} delay={(i % 3) * 0.06} className="bg-card p-6 sm:p-8">
                  <f.icon className="h-5 w-5 text-primary" />
                  <h3 className="mt-4 font-semibold">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.text}</p>
                </FadeIn>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-24">
          <div className="container">
            <FadeIn className="relative overflow-hidden rounded-3xl bg-foreground px-6 py-16 text-center text-background sm:px-16">
              <div className="bg-dots absolute inset-0 opacity-20 invert dark:invert-0" />
              <h2 className="relative mx-auto max-w-xl text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
                Your next interview is closer than you think.
              </h2>
              <p className="relative mx-auto mt-4 max-w-md text-background/70">
                Run your first mock session in under two minutes. It’s free.
              </p>
              <Button size="lg" asChild className="relative mt-8 bg-background text-foreground hover:bg-background/90">
                <Link href="/dashboard">
                  Get started <ArrowRight />
                </Link>
              </Button>
            </FadeIn>
          </div>
        </section>

        {/* Contact */}
        <section id="contact" className="scroll-mt-16 border-t py-24">
          <div className="container grid gap-12 md:grid-cols-5">
            <FadeIn className="md:col-span-2">
              <p className="font-mono text-xs uppercase tracking-widest text-primary">Contact</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight">Get in touch</h2>
              <p className="mt-4 text-muted-foreground">
                Found a bug, have an idea, or want to collaborate? Send a message and I’ll get back to you.
              </p>
            </FadeIn>
            <FadeIn delay={0.08} className="rounded-2xl border bg-card p-6 sm:p-8 md:col-span-3">
              <ContactForm />
            </FadeIn>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
