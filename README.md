# Mock Interview AI

Practice the interview before it counts. Describe a role, answer AI-generated questions **out loud** on camera, and get a **scored, specific critique** of every answer, alongside a model answer to compare against.

[Deep dive into the codebase](https://deepwiki.com/Harshninave04/AI-Powered-Mock-Interview-Platform)

## Features

- **Role-tailored interviews**: Gemini generates five questions matched to the job title, tech stack and years of experience.
- **Voice-first answers**: record in the browser; audio is transcribed by Gemini into an editable transcript before you submit (or just type).
- **Scored feedback**: every answer gets a 1–10 score, concrete improvement tips and a model answer.
- **Progress tracking**: dashboard with average/best scores and per-interview completion; resume an interview anytime and re-answer any question.
- **Company question banks**: generate study sets (technical, behavioural, system design, DSA, HR) in the style of a target company.
- **Polished UX**: minimal light/dark design, Framer Motion transitions that respect *reduce motion*, fully responsive.

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 14 (App Router, Server Components, Server Actions) |
| UI | Tailwind CSS, shadcn/ui (Radix primitives), Geist font, lucide icons |
| Motion | Framer Motion |
| Auth | Clerk |
| Database | Neon serverless Postgres + Drizzle ORM |
| AI | Google Gemini (structured JSON output + audio transcription) |
| Validation | Zod |

## Architecture

```
Browser (client components)                Server (Next.js)
───────────────────────────                ─────────────────────────────────────────
InterviewSession ── MediaRecorder ──audio──▶ transcribeRecording()  ─▶ Gemini (audio → text)
                 ── transcript ────────────▶ submitAnswer()          ─▶ Gemini (score + feedback)
NewInterviewDialog ────────────────────────▶ createInterview()       ─▶ Gemini (questions)
                                                     │
Server Components (dashboard, feedback) ◀── lib/data.js ── Drizzle ─▶ Neon Postgres
```

- **No secrets in the browser.** All database and Gemini calls run in Server Actions / Server Components (`app/actions/*`, `lib/*` are marked `server-only`).
- **Per-user authorization.** Every query is scoped to the signed-in Clerk user; interviews and feedback can’t be opened by others.
- **Reliable AI output.** Gemini is called with a JSON response schema, and results are validated before they are stored.
- Route protection lives in `middleware.js`; inputs are validated with Zod in each action.

```
app/
  page.js                       Landing page
  (auth)/                       Sign-in / sign-up
  actions/                      Server Actions (interview, questions, contact)
  dashboard/
    page.jsx                    Overview: stats + interviews
    interview/[interviewId]/    Lobby → start (live session) → feedback
    question/                   Company question bank
components/                     Design system (ui/, motion, ScoreRing, Logo)
lib/                            db, auth, data access, Gemini client, schema, utils
```

## Getting started

1. Clone and install

   ```bash
   git clone https://github.com/Harshninave04/AI-Powered-Mock-Interview-Platform
   cd AI-Powered-Mock-Interview-Platform
   npm install
   ```

2. Configure environment: copy `.env.example` to `.env.local` and fill in:

   | Variable | Where to get it |
   | --- | --- |
   | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | [Clerk dashboard](https://dashboard.clerk.com) |
   | `DATABASE_URL` | [Neon](https://neon.tech) connection string |
   | `GEMINI_API_KEY` | [Google AI Studio](https://aistudio.google.com/apikey) |
   | `GEMINI_MODEL` *(optional)* | Defaults to `gemini-2.5-flash` |

3. Create the tables, then run the app

   ```bash
   npm run db:push
   npm run dev
   ```

   Open http://localhost:3000.

Docker: `docker compose up --build` (see [README.Docker.md](README.Docker.md)).

## Contributing

Contributions are welcome. Fork the repo, create a branch, commit your changes and open a pull request.
