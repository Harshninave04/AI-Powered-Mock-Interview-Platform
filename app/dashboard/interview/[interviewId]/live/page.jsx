import { notFound } from 'next/navigation';
import { requirePageUser } from '@/lib/auth';
import { getInterview } from '@/lib/data';
import { LiveInterviewRoom } from '../_components/LiveInterviewRoom';

export const metadata = { title: 'Live interview' };

export default async function LiveInterviewPage({ params }) {
  const user = await requirePageUser();
  const interview = await getInterview(params.interviewId, user.email);
  if (!interview || interview.questions.length === 0) notFound();

  // Question text is deliberately not sent to the browser — the interviewer asks them.
  return (
    <LiveInterviewRoom
      mockId={interview.mockId}
      jobPosition={interview.jobPosition}
      questionCount={interview.questions.length}
    />
  );
}
