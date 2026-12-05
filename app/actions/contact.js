'use server';

import { z } from 'zod';
import { getDb } from '@/lib/db';
import { Newsletter } from '@/lib/schema';
import { todayISO } from '@/lib/utils';

const contactInput = z.object({
  name: z.string().trim().min(1, 'Please enter your name').max(100),
  email: z.string().trim().email('Please enter a valid email').max(200),
  message: z.string().trim().min(5, 'Message is too short').max(2000),
});

export async function submitContact(input) {
  const parsed = contactInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  try {
    await getDb().insert(Newsletter).values({
      newName: parsed.data.name,
      newEmail: parsed.data.email,
      newMessage: parsed.data.message,
      createdAt: todayISO(),
    });
    return { ok: true };
  } catch (error) {
    console.error('submitContact failed', error);
    return { ok: false, error: 'Something went wrong. Please try again later.' };
  }
}
