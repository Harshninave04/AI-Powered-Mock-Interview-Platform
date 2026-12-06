import { notFound } from 'next/navigation';
import { requirePageUser } from '@/lib/auth';
import { getInterview } from '@/lib/data';
import { LiveInterviewRoom } from '../_components/LiveInterviewRoom';

export const metadata = { title: 'Live interview' };

export default async function LiveInterviewPage({ params }) {
  const user = await requirePageUser();
  const interview = await getInterview(params.interviewId, user.email);
  if (!interview || interview.questions.length === 0) notFound();

  // Question text is only used to follow the interviewer's progress; it is never displayed.
  return (
    <LiveInterviewRoom
      mockId={interview.mockId}
      jobPosition={interview.jobPosition}
      questions={interview.questions.map((q) => q.Question)}
    />
  );
}
