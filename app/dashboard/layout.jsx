import { DashboardHeader } from './_components/DashboardHeader';

export default function DashboardLayout({ children }) {
  return (
    <div className="min-h-screen bg-muted/20">
      <DashboardHeader />
      <main className="container py-8 sm:py-10">{children}</main>
    </div>
  );
}
