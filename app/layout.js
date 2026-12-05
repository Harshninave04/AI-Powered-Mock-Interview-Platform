import { ClerkProvider } from '@clerk/nextjs';
import { GeistMono } from 'geist/font/mono';
import { GeistSans } from 'geist/font/sans';
import { Providers } from '@/components/Providers';
import './globals.css';

export const metadata = {
  title: {
    default: 'Mock Interview AI — Practice interviews with instant AI feedback',
    template: '%s · Mock Interview AI',
  },
  description:
    'Generate role-specific interview questions, answer out loud on camera, and get scored feedback on every answer — powered by Google Gemini.',
  openGraph: {
    title: 'Mock Interview AI',
    description: 'Practice the interview before it counts. Role-specific questions, spoken answers, instant AI feedback.',
    type: 'website',
  },
};

export const viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#09090b' },
  ],
};

const clerkAppearance = {
  variables: {
    colorPrimary: '#4f46e5',
    borderRadius: '0.65rem',
    fontFamily: 'var(--font-geist-sans)',
  },
  elements: {
    card: 'shadow-none border border-border',
  },
};

export default function RootLayout({ children }) {
  return (
    <ClerkProvider appearance={clerkAppearance}>
      <html lang="en" suppressHydrationWarning className={`${GeistSans.variable} ${GeistMono.variable}`}>
        <body className="min-h-screen font-sans">
          <Providers>{children}</Providers>
        </body>
      </html>
    </ClerkProvider>
  );
}
