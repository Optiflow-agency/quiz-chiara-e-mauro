-- Post-event feedback questionnaire («Com'è andata?»): anonymous responses, separate from the map
-- questionnaire. A row holds no name, email, account, IP address or exact time: only the answers
-- and the day they arrived, so a response cannot be traced back to a person.
-- Written and read only server-side with the secret key (service role); no access for anon or
-- authenticated users.

create table public.event_feedback (
	id uuid primary key default gen_random_uuid(),
	-- Which event the response is about, e.g. 'h-farm-2026-11-21'.
	event text not null check (char_length(event) between 1 and 64),
	-- Version of the questions (src/lib/content/feedback.it.ts).
	version text not null check (char_length(version) between 1 and 16),
	-- { values: { question id: answer }, other: { question id: «Altro» text } }, validated by the app.
	answers jsonb not null check (jsonb_typeof(answers) = 'object' and pg_column_size(answers) < 32768),
	submitted_on date not null default current_date
);

create index event_feedback_event_idx on public.event_feedback (event, submitted_on);

alter table public.event_feedback enable row level security;

-- Privileges: nothing for public, anon or authenticated (no policies either); the server reads,
-- inserts and deletes with the secret key.
revoke all on public.event_feedback from public, anon, authenticated, service_role;
grant select, insert, delete on public.event_feedback to service_role;
