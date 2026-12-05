import { DashboardHeader } from './_components/DashboardHeader';

// Server Actions invoked from these pages call Gemini (question generation,
// transcription, scoring), which can take longer than the default serverless timeout.
export const maxDuration = 60;

export default function DashboardLayout({ children }) {
  return (
    <div className="min-h-screen bg-muted/20">
      <DashboardHeader />
      <main className="container py-8 sm:py-10">{children}</main>
    </div>
  );
}
