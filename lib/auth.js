import 'server-only';
import { currentUser } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';

/** Returns the signed-in user's email + first name, or null. */
export async function getSessionUser() {
  const user = await currentUser();
  const email = user?.primaryEmailAddress?.emailAddress;
  if (!email) return null;
  return { email, firstName: user.firstName ?? null };
}

/** For pages: redirects to sign-in when there is no session. */
export async function requirePageUser() {
  const user = await getSessionUser();
  if (!user) redirect('/sign-in');
  return user;
}
