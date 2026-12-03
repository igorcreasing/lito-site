-- =====================================================================
-- LITO — Esquema do banco (Supabase / PostgreSQL)
-- Gerado a partir de base44/entities/*.jsonc. Rode no SQL Editor do Supabase.
-- =====================================================================

create table if not exists public.profiles (
  id text primary key,
  email text,
  full_name text,
  role text default 'user',
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text,
  created_by_id text
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid()::text and role = 'admin');
$$;

create or replace function public.touch_updated_date() returns trigger language plpgsql as $$
begin new.updated_date = now(); return new; end $$;


-- Achievement
create table if not exists public.achievement (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default (auth.jwt()->>'email'),
  created_by_id text default auth.uid()::text,
  "name" text,
  "description" text,
  "icon" text,
  "category" text,
  "requirement_type" text,
  "requirement_value" double precision,
  "xp_reward" double precision
);
create trigger trg_achievement_touch before update on public.achievement for each row execute function public.touch_updated_date();
create index if not exists achievement_created_by_id_idx on public.achievement(created_by_id);
alter table public.achievement enable row level security;
create policy "achievement_read" on public.achievement for select to anon, authenticated using (true);
create policy "achievement_create" on public.achievement for insert to authenticated with check ((public.is_admin()));
create policy "achievement_update" on public.achievement for update to authenticated using ((public.is_admin())) with check ((public.is_admin()));
create policy "achievement_delete" on public.achievement for delete to authenticated using ((public.is_admin()));

-- Comment
create table if not exists public.comment (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default (auth.jwt()->>'email'),
  created_by_id text default auth.uid()::text,
  "post_id" text,
  "content" text,
  "author_name" text,
  "author_photo_url" text
);
create trigger trg_comment_touch before update on public.comment for each row execute function public.touch_updated_date();
create index if not exists comment_created_by_id_idx on public.comment(created_by_id);
create index if not exists comment_post_id_idx on public.comment(post_id);
alter table public.comment enable row level security;
create policy "comment_read" on public.comment for select to anon, authenticated using (true);
create policy "comment_create" on public.comment for insert to authenticated with check ((created_by_id = auth.uid()::text));
create policy "comment_update" on public.comment for update to authenticated using ((created_by_id = auth.uid()::text)) with check ((created_by_id = auth.uid()::text));
create policy "comment_delete" on public.comment for delete to authenticated using ((created_by_id = auth.uid()::text));

-- ConversationClear
create table if not exists public.conversation_clear (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default (auth.jwt()->>'email'),
  created_by_id text default auth.uid()::text,
  "other_user_id" text,
  "cleared_at" timestamptz
);
create trigger trg_conversation_clear_touch before update on public.conversation_clear for each row execute function public.touch_updated_date();
create index if not exists conversation_clear_created_by_id_idx on public.conversation_clear(created_by_id);
alter table public.conversation_clear enable row level security;
create policy "conversation_clear_read" on public.conversation_clear for select to authenticated using ((created_by_id = auth.uid()::text));
create policy "conversation_clear_create" on public.conversation_clear for insert to authenticated with check ((created_by_id = auth.uid()::text));
create policy "conversation_clear_update" on public.conversation_clear for update to authenticated using ((created_by_id = auth.uid()::text)) with check ((created_by_id = auth.uid()::text));
create policy "conversation_clear_delete" on public.conversation_clear for delete to authenticated using ((created_by_id = auth.uid()::text));

-- CutScore
create table if not exists public.cut_score (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default (auth.jwt()->>'email'),
  created_by_id text default auth.uid()::text,
  "institution" text,
  "course" text,
  "modality" text,
  "year" double precision,
  "score" double precision,
  "state" text,
  "source" text,
  "source_url" text
);
create trigger trg_cut_score_touch before update on public.cut_score for each row execute function public.touch_updated_date();
create index if not exists cut_score_created_by_id_idx on public.cut_score(created_by_id);
alter table public.cut_score enable row level security;
create policy "cut_score_read" on public.cut_score for select to anon, authenticated using (true);
create policy "cut_score_create" on public.cut_score for insert to authenticated with check ((public.is_admin()));
create policy "cut_score_update" on public.cut_score for update to authenticated using ((public.is_admin())) with check ((public.is_admin()));
create policy "cut_score_delete" on public.cut_score for delete to authenticated using ((public.is_admin()));

-- Essay
create table if not exists public.essay (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default (auth.jwt()->>'email'),
  created_by_id text default auth.uid()::text,
  "theme_id" text,
  "theme_title" text,
  "content" text,
  "thesis" text,
  "argument_1" text,
  "argument_2" text,
  "intervention" text,
  "status" text default 'draft',
  "feedback" text,
  "competency_scores" text,
  "estimated_score" double precision,
  "word_count" double precision
);
create trigger trg_essay_touch before update on public.essay for each row execute function public.touch_updated_date();
create index if not exists essay_created_by_id_idx on public.essay(created_by_id);
alter table public.essay enable row level security;
create policy "essay_read" on public.essay for select to authenticated using ((created_by_id = auth.uid()::text));
create policy "essay_create" on public.essay for insert to authenticated with check ((created_by_id = auth.uid()::text));
create policy "essay_update" on public.essay for update to authenticated using ((created_by_id = auth.uid()::text)) with check ((created_by_id = auth.uid()::text));
create policy "essay_delete" on public.essay for delete to authenticated using ((created_by_id = auth.uid()::text));

-- EssayTheme
create table if not exists public.essay_theme (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default (auth.jwt()->>'email'),
  created_by_id text default auth.uid()::text,
  "title" text,
  "description" text,
  "motivational_texts" text,
  "axis" text,
  "level" text,
  "recommended_repertoire" text,
  "concepts" text,
  "order" double precision default 0
);
create trigger trg_essay_theme_touch before update on public.essay_theme for each row execute function public.touch_updated_date();
create index if not exists essay_theme_created_by_id_idx on public.essay_theme(created_by_id);
alter table public.essay_theme enable row level security;
create policy "essay_theme_read" on public.essay_theme for select to anon, authenticated using (true);
create policy "essay_theme_create" on public.essay_theme for insert to authenticated with check ((public.is_admin()));
create policy "essay_theme_update" on public.essay_theme for update to authenticated using ((public.is_admin())) with check ((public.is_admin()));
create policy "essay_theme_delete" on public.essay_theme for delete to authenticated using ((public.is_admin()));

-- Flashcard
create table if not exists public.flashcard (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default (auth.jwt()->>'email'),
  created_by_id text default auth.uid()::text,
  "subject_id" text,
  "front" text,
  "back" text,
  "difficulty" text default 'medio'
);
create trigger trg_flashcard_touch before update on public.flashcard for each row execute function public.touch_updated_date();
create index if not exists flashcard_created_by_id_idx on public.flashcard(created_by_id);
create index if not exists flashcard_subject_id_idx on public.flashcard(subject_id);
alter table public.flashcard enable row level security;
create policy "flashcard_read" on public.flashcard for select to anon, authenticated using (true);
create policy "flashcard_create" on public.flashcard for insert to authenticated with check ((public.is_admin()));
create policy "flashcard_update" on public.flashcard for update to authenticated using ((public.is_admin())) with check ((public.is_admin()));
create policy "flashcard_delete" on public.flashcard for delete to authenticated using ((public.is_admin()));

-- Friendship
create table if not exists public.friendship (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default (auth.jwt()->>'email'),
  created_by_id text default auth.uid()::text,
  "user_a_id" text,
  "user_b_id" text,
  "user_a_name" text,
  "user_b_name" text,
  "user_a_photo_url" text,
  "user_b_photo_url" text
);
create trigger trg_friendship_touch before update on public.friendship for each row execute function public.touch_updated_date();
create index if not exists friendship_created_by_id_idx on public.friendship(created_by_id);
alter table public.friendship enable row level security;
create policy "friendship_read" on public.friendship for select to authenticated using (((user_a_id = auth.uid()::text) or (user_b_id = auth.uid()::text)));
create policy "friendship_create" on public.friendship for insert to authenticated with check ((public.is_admin()));
create policy "friendship_update" on public.friendship for update to authenticated using (((user_a_id = auth.uid()::text) or (user_b_id = auth.uid()::text))) with check (((user_a_id = auth.uid()::text) or (user_b_id = auth.uid()::text)));
create policy "friendship_delete" on public.friendship for delete to authenticated using (((user_a_id = auth.uid()::text) or (user_b_id = auth.uid()::text)));

-- FriendshipRequest
create table if not exists public.friendship_request (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default (auth.jwt()->>'email'),
  created_by_id text default auth.uid()::text,
  "from_user_id" text,
  "from_name" text,
  "from_photo_url" text,
  "to_user_id" text,
  "to_name" text,
  "to_photo_url" text,
  "status" text default 'pending'
);
create trigger trg_friendship_request_touch before update on public.friendship_request for each row execute function public.touch_updated_date();
create index if not exists friendship_request_created_by_id_idx on public.friendship_request(created_by_id);
alter table public.friendship_request enable row level security;
create policy "friendship_request_read" on public.friendship_request for select to authenticated using (((from_user_id = auth.uid()::text) or (to_user_id = auth.uid()::text)));
create policy "friendship_request_create" on public.friendship_request for insert to authenticated with check ((from_user_id = auth.uid()::text));
create policy "friendship_request_update" on public.friendship_request for update to authenticated using (((from_user_id = auth.uid()::text) or (to_user_id = auth.uid()::text))) with check (((from_user_id = auth.uid()::text) or (to_user_id = auth.uid()::text)));
create policy "friendship_request_delete" on public.friendship_request for delete to authenticated using (((from_user_id = auth.uid()::text) or (to_user_id = auth.uid()::text)));

-- GemTransaction
create table if not exists public.gem_transaction (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default (auth.jwt()->>'email'),
  created_by_id text default auth.uid()::text,
  "kind" text,
  "amount" double precision,
  "reason" text,
  "item_title" text,
  "date" timestamptz,
  "balance_after" double precision
);
create trigger trg_gem_transaction_touch before update on public.gem_transaction for each row execute function public.touch_updated_date();
create index if not exists gem_transaction_created_by_id_idx on public.gem_transaction(created_by_id);
alter table public.gem_transaction enable row level security;
create policy "gem_transaction_read" on public.gem_transaction for select to authenticated using ((created_by_id = auth.uid()::text));
create policy "gem_transaction_create" on public.gem_transaction for insert to authenticated with check ((created_by_id = auth.uid()::text));
create policy "gem_transaction_update" on public.gem_transaction for update to authenticated using ((created_by_id = auth.uid()::text)) with check ((created_by_id = auth.uid()::text));
create policy "gem_transaction_delete" on public.gem_transaction for delete to authenticated using ((created_by_id = auth.uid()::text));

-- Lesson
create table if not exists public.lesson (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default (auth.jwt()->>'email'),
  created_by_id text default auth.uid()::text,
  "subject_id" text,
  "title" text,
  "description" text,
  "content" text,
  "order" double precision default 0,
  "difficulty" text default 'medio',
  "xp_reward" double precision default 10,
  "estimated_minutes" double precision default 15,
  "questions" jsonb
);
create trigger trg_lesson_touch before update on public.lesson for each row execute function public.touch_updated_date();
create index if not exists lesson_created_by_id_idx on public.lesson(created_by_id);
create index if not exists lesson_subject_id_idx on public.lesson(subject_id);
alter table public.lesson enable row level security;
create policy "lesson_read" on public.lesson for select to anon, authenticated using (true);
create policy "lesson_create" on public.lesson for insert to authenticated with check ((public.is_admin()));
create policy "lesson_update" on public.lesson for update to authenticated using ((public.is_admin())) with check ((public.is_admin()));
create policy "lesson_delete" on public.lesson for delete to authenticated using ((public.is_admin()));

-- Like
create table if not exists public.like (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default (auth.jwt()->>'email'),
  created_by_id text default auth.uid()::text,
  "post_id" text,
  "author_name" text
);
create trigger trg_like_touch before update on public.like for each row execute function public.touch_updated_date();
create index if not exists like_created_by_id_idx on public.like(created_by_id);
create index if not exists like_post_id_idx on public.like(post_id);
alter table public.like enable row level security;
create policy "like_read" on public.like for select to anon, authenticated using (true);
create policy "like_create" on public.like for insert to authenticated with check ((created_by_id = auth.uid()::text));
create policy "like_update" on public.like for update to authenticated using ((created_by_id = auth.uid()::text)) with check ((created_by_id = auth.uid()::text));
create policy "like_delete" on public.like for delete to authenticated using ((created_by_id = auth.uid()::text));

-- LogAttempt
create table if not exists public.log_attempt (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default (auth.jwt()->>'email'),
  created_by_id text default auth.uid()::text,
  "topic_id" text,
  "subject_id" text,
  "student_id" text,
  "level" double precision,
  "attempt_number" double precision,
  "status" text default 'em_andamento',
  "started_at" timestamptz,
  "finished_at" timestamptz,
  "total" double precision,
  "correct_count" double precision,
  "percent" double precision,
  "passed" boolean,
  "origin" text default 'v2',
  "effects_applied" boolean default false,
  "items" jsonb,
  "skill_results" jsonb
);
create trigger trg_log_attempt_touch before update on public.log_attempt for each row execute function public.touch_updated_date();
create index if not exists log_attempt_created_by_id_idx on public.log_attempt(created_by_id);
create index if not exists log_attempt_student_id_idx on public.log_attempt(student_id);
create index if not exists log_attempt_topic_id_idx on public.log_attempt(topic_id);
create index if not exists log_attempt_subject_id_idx on public.log_attempt(subject_id);
alter table public.log_attempt enable row level security;
create policy "log_attempt_read" on public.log_attempt for select to authenticated using ((student_id = auth.uid()::text));
create policy "log_attempt_create" on public.log_attempt for insert to authenticated with check ((public.is_admin()));
create policy "log_attempt_update" on public.log_attempt for update to authenticated using ((public.is_admin())) with check ((public.is_admin()));
create policy "log_attempt_delete" on public.log_attempt for delete to authenticated using ((public.is_admin()));

-- LogLevelProgress
create table if not exists public.log_level_progress (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default (auth.jwt()->>'email'),
  created_by_id text default auth.uid()::text,
  "topic_id" text,
  "student_id" text,
  "level" double precision,
  "unlocked" boolean default false,
  "unlocked_at" timestamptz,
  "unlocked_by_attempt_id" text,
  "origin" text default 'v2'
);
create trigger trg_log_level_progress_touch before update on public.log_level_progress for each row execute function public.touch_updated_date();
create index if not exists log_level_progress_created_by_id_idx on public.log_level_progress(created_by_id);
create index if not exists log_level_progress_student_id_idx on public.log_level_progress(student_id);
create index if not exists log_level_progress_topic_id_idx on public.log_level_progress(topic_id);
alter table public.log_level_progress enable row level security;
create policy "log_level_progress_read" on public.log_level_progress for select to authenticated using ((student_id = auth.uid()::text));
create policy "log_level_progress_create" on public.log_level_progress for insert to authenticated with check ((public.is_admin()));
create policy "log_level_progress_update" on public.log_level_progress for update to authenticated using ((public.is_admin())) with check ((public.is_admin()));
create policy "log_level_progress_delete" on public.log_level_progress for delete to authenticated using ((public.is_admin()));

-- LogQuestion
create table if not exists public.log_question (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default (auth.jwt()->>'email'),
  created_by_id text default auth.uid()::text,
  "topic_id" text,
  "qid" text,
  "level" double precision,
  "skill_id" text,
  "type" text,
  "difficulty" double precision,
  "statement" text,
  "options" jsonb,
  "correct" text,
  "resolution" text,
  "source" text,
  "active" boolean default true,
  "version" double precision default 1
);
create trigger trg_log_question_touch before update on public.log_question for each row execute function public.touch_updated_date();
create unique index if not exists log_question_qid_uq on public.log_question("qid");
create index if not exists log_question_created_by_id_idx on public.log_question(created_by_id);
create index if not exists log_question_topic_id_idx on public.log_question(topic_id);
alter table public.log_question enable row level security;
create policy "log_question_read" on public.log_question for select to authenticated using ((public.is_admin()));
create policy "log_question_create" on public.log_question for insert to authenticated with check ((public.is_admin()));
create policy "log_question_update" on public.log_question for update to authenticated using ((public.is_admin())) with check ((public.is_admin()));
create policy "log_question_delete" on public.log_question for delete to authenticated using ((public.is_admin()));

-- LogSeenQuestion
create table if not exists public.log_seen_question (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default (auth.jwt()->>'email'),
  created_by_id text default auth.uid()::text,
  "topic_id" text,
  "student_id" text,
  "qid" text,
  "times_shown" double precision default 0,
  "times_answered" double precision default 0,
  "last_at" timestamptz,
  "last_result" text
);
create trigger trg_log_seen_question_touch before update on public.log_seen_question for each row execute function public.touch_updated_date();
create index if not exists log_seen_question_created_by_id_idx on public.log_seen_question(created_by_id);
create index if not exists log_seen_question_student_id_idx on public.log_seen_question(student_id);
create index if not exists log_seen_question_topic_id_idx on public.log_seen_question(topic_id);
alter table public.log_seen_question enable row level security;
create policy "log_seen_question_read" on public.log_seen_question for select to authenticated using ((student_id = auth.uid()::text));
create policy "log_seen_question_create" on public.log_seen_question for insert to authenticated with check ((public.is_admin()));
create policy "log_seen_question_update" on public.log_seen_question for update to authenticated using ((public.is_admin())) with check ((public.is_admin()));
create policy "log_seen_question_delete" on public.log_seen_question for delete to authenticated using ((public.is_admin()));

-- LogSkill
create table if not exists public.log_skill (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default (auth.jwt()->>'email'),
  created_by_id text default auth.uid()::text,
  "topic_id" text,
  "skill_id" text,
  "level" double precision,
  "level_name" text,
  "name" text,
  "review_text" text,
  "order" double precision default 0
);
create trigger trg_log_skill_touch before update on public.log_skill for each row execute function public.touch_updated_date();
create unique index if not exists log_skill_skill_id_uq on public.log_skill("skill_id");
create index if not exists log_skill_created_by_id_idx on public.log_skill(created_by_id);
create index if not exists log_skill_topic_id_idx on public.log_skill(topic_id);
alter table public.log_skill enable row level security;
create policy "log_skill_read" on public.log_skill for select to anon, authenticated using (true);
create policy "log_skill_create" on public.log_skill for insert to authenticated with check ((public.is_admin()));
create policy "log_skill_update" on public.log_skill for update to authenticated using ((public.is_admin())) with check ((public.is_admin()));
create policy "log_skill_delete" on public.log_skill for delete to authenticated using ((public.is_admin()));

-- LogSkillPerformance
create table if not exists public.log_skill_performance (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default (auth.jwt()->>'email'),
  created_by_id text default auth.uid()::text,
  "topic_id" text,
  "student_id" text,
  "skill_id" text,
  "level" double precision,
  "recent" jsonb,
  "total_answered" double precision default 0,
  "total_correct" double precision default 0,
  "updated_at" timestamptz
);
create trigger trg_log_skill_performance_touch before update on public.log_skill_performance for each row execute function public.touch_updated_date();
create index if not exists log_skill_performance_created_by_id_idx on public.log_skill_performance(created_by_id);
create index if not exists log_skill_performance_student_id_idx on public.log_skill_performance(student_id);
create index if not exists log_skill_performance_topic_id_idx on public.log_skill_performance(topic_id);
alter table public.log_skill_performance enable row level security;
create policy "log_skill_performance_read" on public.log_skill_performance for select to authenticated using ((student_id = auth.uid()::text));
create policy "log_skill_performance_create" on public.log_skill_performance for insert to authenticated with check ((public.is_admin()));
create policy "log_skill_performance_update" on public.log_skill_performance for update to authenticated using ((public.is_admin())) with check ((public.is_admin()));
create policy "log_skill_performance_delete" on public.log_skill_performance for delete to authenticated using ((public.is_admin()));

-- Message
create table if not exists public.message (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default (auth.jwt()->>'email'),
  created_by_id text default auth.uid()::text,
  "conversation_id" text,
  "sender_id" text,
  "recipient_id" text,
  "content" text,
  "read" boolean default false
);
create trigger trg_message_touch before update on public.message for each row execute function public.touch_updated_date();
create index if not exists message_created_by_id_idx on public.message(created_by_id);
create index if not exists message_recipient_id_idx on public.message(recipient_id);
create index if not exists message_sender_id_idx on public.message(sender_id);
alter table public.message enable row level security;
create policy "message_read" on public.message for select to authenticated using (((sender_id = auth.uid()::text) or (recipient_id = auth.uid()::text)));
create policy "message_create" on public.message for insert to authenticated with check ((sender_id = auth.uid()::text));
create policy "message_update" on public.message for update to authenticated using (((sender_id = auth.uid()::text) or (recipient_id = auth.uid()::text))) with check (((sender_id = auth.uid()::text) or (recipient_id = auth.uid()::text)));
create policy "message_delete" on public.message for delete to authenticated using ((sender_id = auth.uid()::text));

-- Notification
create table if not exists public.notification (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default (auth.jwt()->>'email'),
  created_by_id text default auth.uid()::text,
  "type" text,
  "text" text,
  "link" text,
  "recipient_id" text,
  "read" boolean default false
);
create trigger trg_notification_touch before update on public.notification for each row execute function public.touch_updated_date();
create index if not exists notification_created_by_id_idx on public.notification(created_by_id);
create index if not exists notification_recipient_id_idx on public.notification(recipient_id);
alter table public.notification enable row level security;
create policy "notification_read" on public.notification for select to authenticated using ((recipient_id = auth.uid()::text));
create policy "notification_create" on public.notification for insert to authenticated with check ((created_by_id = auth.uid()::text));
create policy "notification_update" on public.notification for update to authenticated using ((recipient_id = auth.uid()::text)) with check ((recipient_id = auth.uid()::text));
create policy "notification_delete" on public.notification for delete to authenticated using ((recipient_id = auth.uid()::text));

-- PastExam
create table if not exists public.past_exam (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default (auth.jwt()->>'email'),
  created_by_id text default auth.uid()::text,
  "year" double precision,
  "subject_id" text,
  "title" text,
  "file_url" text,
  "gabarito_url" text,
  "description" text
);
create trigger trg_past_exam_touch before update on public.past_exam for each row execute function public.touch_updated_date();
create index if not exists past_exam_created_by_id_idx on public.past_exam(created_by_id);
create index if not exists past_exam_subject_id_idx on public.past_exam(subject_id);
alter table public.past_exam enable row level security;
create policy "past_exam_read" on public.past_exam for select to anon, authenticated using (true);
create policy "past_exam_create" on public.past_exam for insert to authenticated with check ((public.is_admin()));
create policy "past_exam_update" on public.past_exam for update to authenticated using ((public.is_admin())) with check ((public.is_admin()));
create policy "past_exam_delete" on public.past_exam for delete to authenticated using ((public.is_admin()));

-- Post
create table if not exists public.post (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default (auth.jwt()->>'email'),
  created_by_id text default auth.uid()::text,
  "content" text,
  "image_url" text,
  "subject_name" text,
  "author_name" text,
  "author_photo_url" text
);
create trigger trg_post_touch before update on public.post for each row execute function public.touch_updated_date();
create index if not exists post_created_by_id_idx on public.post(created_by_id);
alter table public.post enable row level security;
create policy "post_read" on public.post for select to anon, authenticated using (true);
create policy "post_create" on public.post for insert to authenticated with check ((created_by_id = auth.uid()::text));
create policy "post_update" on public.post for update to authenticated using ((created_by_id = auth.uid()::text)) with check ((created_by_id = auth.uid()::text));
create policy "post_delete" on public.post for delete to authenticated using ((created_by_id = auth.uid()::text));

-- Question
create table if not exists public.question (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default (auth.jwt()->>'email'),
  created_by_id text default auth.uid()::text,
  "area" text,
  "subject_id" text,
  "topic_id" text,
  "topic" text,
  "level" double precision default 1,
  "statement" text,
  "supporting_text" text,
  "options" jsonb,
  "correct_index" double precision,
  "explanation" text,
  "wrong_explanations" jsonb,
  "difficulty" text default 'medio',
  "year" double precision,
  "source" text,
  "skill" text,
  "type" text,
  "legacy_inactive" boolean default false
);
create trigger trg_question_touch before update on public.question for each row execute function public.touch_updated_date();
create index if not exists question_created_by_id_idx on public.question(created_by_id);
create index if not exists question_topic_id_idx on public.question(topic_id);
create index if not exists question_subject_id_idx on public.question(subject_id);
alter table public.question enable row level security;
create policy "question_read" on public.question for select to anon, authenticated using (true);
create policy "question_create" on public.question for insert to authenticated with check ((public.is_admin()));
create policy "question_update" on public.question for update to authenticated using ((public.is_admin())) with check ((public.is_admin()));
create policy "question_delete" on public.question for delete to authenticated using ((public.is_admin()));

-- QuestionAttempt
create table if not exists public.question_attempt (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default (auth.jwt()->>'email'),
  created_by_id text default auth.uid()::text,
  "question_id" text,
  "session_id" text,
  "subject_id" text,
  "area" text,
  "topic_id" text,
  "level" double precision,
  "selected_index" double precision,
  "correct" boolean,
  "confidence" text,
  "error_reason" text,
  "time_spent" double precision,
  "attempt_date" date,
  "personal_note" text,
  "reviewed" boolean default false,
  "times_wrong" double precision default 0
);
create trigger trg_question_attempt_touch before update on public.question_attempt for each row execute function public.touch_updated_date();
create index if not exists question_attempt_created_by_id_idx on public.question_attempt(created_by_id);
create index if not exists question_attempt_topic_id_idx on public.question_attempt(topic_id);
create index if not exists question_attempt_subject_id_idx on public.question_attempt(subject_id);
alter table public.question_attempt enable row level security;
create policy "question_attempt_read" on public.question_attempt for select to authenticated using ((created_by_id = auth.uid()::text));
create policy "question_attempt_create" on public.question_attempt for insert to authenticated with check ((created_by_id = auth.uid()::text));
create policy "question_attempt_update" on public.question_attempt for update to authenticated using ((created_by_id = auth.uid()::text)) with check ((created_by_id = auth.uid()::text));
create policy "question_attempt_delete" on public.question_attempt for delete to authenticated using ((created_by_id = auth.uid()::text));

-- ShopItem
create table if not exists public.shop_item (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default (auth.jwt()->>'email'),
  created_by_id text default auth.uid()::text,
  "title" text,
  "category" text,
  "rarity" text default 'comum',
  "price" double precision default 0,
  "emoji_icon" text,
  "color_key" text,
  "is_reward" boolean default false,
  "description" text
);
create trigger trg_shop_item_touch before update on public.shop_item for each row execute function public.touch_updated_date();
create index if not exists shop_item_created_by_id_idx on public.shop_item(created_by_id);
alter table public.shop_item enable row level security;
create policy "shop_item_read" on public.shop_item for select to anon, authenticated using (true);
create policy "shop_item_create" on public.shop_item for insert to authenticated with check ((public.is_admin()));
create policy "shop_item_update" on public.shop_item for update to authenticated using ((public.is_admin())) with check ((public.is_admin()));
create policy "shop_item_delete" on public.shop_item for delete to authenticated using ((public.is_admin()));

-- StudentProfile
create table if not exists public.student_profile (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default (auth.jwt()->>'email'),
  created_by_id text default auth.uid()::text,
  "nickname" text,
  "username" text,
  "bio" text,
  "photo_url" text,
  "school_year" text,
  "finished_high_school" boolean,
  "state" text,
  "target_course" text,
  "target_university" text,
  "target_score" double precision,
  "enem_attempts" double precision,
  "exam_date" date,
  "weekly_hours" double precision,
  "works" boolean,
  "main_difficulty" text,
  "motivation" text,
  "self_assessment" text,
  "subtitle_size" text default 'padrao',
  "reduce_motion" boolean default false,
  "diagnostic_completed" boolean default false,
  "onboarding_completed" boolean default false,
  "privacy_stats" text default 'todos',
  "allow_messages_from" text default 'todos',
  "allow_friend_requests" text default 'todos',
  "profile_visibility" text default 'todos',
  "show_in_ranking" boolean default true,
  "email_notifications" boolean default true,
  "email_study_reminders" boolean default true
);
create trigger trg_student_profile_touch before update on public.student_profile for each row execute function public.touch_updated_date();
create index if not exists student_profile_created_by_id_idx on public.student_profile(created_by_id);
alter table public.student_profile enable row level security;
create policy "student_profile_read" on public.student_profile for select to authenticated using ((created_by_id = auth.uid()::text));
create policy "student_profile_create" on public.student_profile for insert to authenticated with check ((created_by_id = auth.uid()::text));
create policy "student_profile_update" on public.student_profile for update to authenticated using ((created_by_id = auth.uid()::text)) with check ((created_by_id = auth.uid()::text));
create policy "student_profile_delete" on public.student_profile for delete to authenticated using ((created_by_id = auth.uid()::text));

-- StudySession
create table if not exists public.study_session (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default (auth.jwt()->>'email'),
  created_by_id text default auth.uid()::text,
  "title" text,
  "subject_name" text,
  "date" date,
  "time" text,
  "duration_min" double precision default 60,
  "description" text,
  "synced_google" boolean default false,
  "google_event_id" text
);
create trigger trg_study_session_touch before update on public.study_session for each row execute function public.touch_updated_date();
create index if not exists study_session_created_by_id_idx on public.study_session(created_by_id);
alter table public.study_session enable row level security;
create policy "study_session_read" on public.study_session for select to authenticated using ((created_by_id = auth.uid()::text));
create policy "study_session_create" on public.study_session for insert to authenticated with check ((created_by_id = auth.uid()::text));
create policy "study_session_update" on public.study_session for update to authenticated using ((created_by_id = auth.uid()::text)) with check ((created_by_id = auth.uid()::text));
create policy "study_session_delete" on public.study_session for delete to authenticated using ((created_by_id = auth.uid()::text));

-- Subject
create table if not exists public.subject (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default (auth.jwt()->>'email'),
  created_by_id text default auth.uid()::text,
  "name" text,
  "description" text,
  "color" text,
  "icon" text,
  "order" double precision default 0
);
create trigger trg_subject_touch before update on public.subject for each row execute function public.touch_updated_date();
create index if not exists subject_created_by_id_idx on public.subject(created_by_id);
alter table public.subject enable row level security;
create policy "subject_read" on public.subject for select to anon, authenticated using (true);
create policy "subject_create" on public.subject for insert to authenticated with check ((public.is_admin()));
create policy "subject_update" on public.subject for update to authenticated using ((public.is_admin())) with check ((public.is_admin()));
create policy "subject_delete" on public.subject for delete to authenticated using ((public.is_admin()));

-- Topic
create table if not exists public.topic (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default (auth.jwt()->>'email'),
  created_by_id text default auth.uid()::text,
  "subject_id" text,
  "group" text,
  "title" text,
  "description" text,
  "legacy_description" text,
  "importance_enem" text,
  "level" text,
  "average_time" text,
  "difficulty" text default 'medio',
  "video_url" text,
  "summary" text,
  "deep_theory" text,
  "examples" text,
  "curiosities" text,
  "common_mistakes" text,
  "guided_exercises" text,
  "review_summary" text,
  "long_content_url" text,
  "study_time" text,
  "prerequisites" text,
  "order" double precision default 0
);
create trigger trg_topic_touch before update on public.topic for each row execute function public.touch_updated_date();
create index if not exists topic_created_by_id_idx on public.topic(created_by_id);
create index if not exists topic_subject_id_idx on public.topic(subject_id);
alter table public.topic enable row level security;
create policy "topic_read" on public.topic for select to anon, authenticated using (true);
create policy "topic_create" on public.topic for insert to authenticated with check ((public.is_admin()));
create policy "topic_update" on public.topic for update to authenticated using ((public.is_admin())) with check ((public.is_admin()));
create policy "topic_delete" on public.topic for delete to authenticated using ((public.is_admin()));

-- TopicLevelProgress
create table if not exists public.topic_level_progress (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default (auth.jwt()->>'email'),
  created_by_id text default auth.uid()::text,
  "topic_id" text,
  "level" double precision default 1,
  "unlocked" boolean default false,
  "best_accuracy" double precision default 0,
  "best_correct" double precision default 0,
  "best_total" double precision default 0,
  "attempts_count" double precision default 0,
  "completed" boolean default false,
  "last_session_id" text,
  "last_attempt_date" date
);
create trigger trg_topic_level_progress_touch before update on public.topic_level_progress for each row execute function public.touch_updated_date();
create index if not exists topic_level_progress_created_by_id_idx on public.topic_level_progress(created_by_id);
create index if not exists topic_level_progress_topic_id_idx on public.topic_level_progress(topic_id);
alter table public.topic_level_progress enable row level security;
create policy "topic_level_progress_read" on public.topic_level_progress for select to authenticated using ((created_by_id = auth.uid()::text));
create policy "topic_level_progress_create" on public.topic_level_progress for insert to authenticated with check ((created_by_id = auth.uid()::text));
create policy "topic_level_progress_update" on public.topic_level_progress for update to authenticated using ((created_by_id = auth.uid()::text)) with check ((created_by_id = auth.uid()::text));
create policy "topic_level_progress_delete" on public.topic_level_progress for delete to authenticated using ((created_by_id = auth.uid()::text));

-- TopicReviewFlag
create table if not exists public.topic_review_flag (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default (auth.jwt()->>'email'),
  created_by_id text default auth.uid()::text,
  "topic_id" text,
  "manual_review" boolean default false
);
create trigger trg_topic_review_flag_touch before update on public.topic_review_flag for each row execute function public.touch_updated_date();
create index if not exists topic_review_flag_created_by_id_idx on public.topic_review_flag(created_by_id);
create index if not exists topic_review_flag_topic_id_idx on public.topic_review_flag(topic_id);
alter table public.topic_review_flag enable row level security;
create policy "topic_review_flag_read" on public.topic_review_flag for select to authenticated using ((created_by_id = auth.uid()::text));
create policy "topic_review_flag_create" on public.topic_review_flag for insert to authenticated with check ((created_by_id = auth.uid()::text));
create policy "topic_review_flag_update" on public.topic_review_flag for update to authenticated using ((created_by_id = auth.uid()::text)) with check ((created_by_id = auth.uid()::text));
create policy "topic_review_flag_delete" on public.topic_review_flag for delete to authenticated using (((created_by_id = auth.uid()::text) or (public.is_admin())));

-- User: colunas extras em profiles
alter table public.profiles add column if not exists "role" text;
create trigger trg_profiles_touch before update on public.profiles for each row execute function public.touch_updated_date();
alter table public.profiles enable row level security;
create policy "profiles_read" on public.profiles for select to authenticated using (true);
create policy "profiles_update_own" on public.profiles for update to authenticated using (id = auth.uid()::text or public.is_admin()) with check (id = auth.uid()::text or public.is_admin());
create policy "profiles_admin_all" on public.profiles for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- UserAchievement
create table if not exists public.user_achievement (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default (auth.jwt()->>'email'),
  created_by_id text default auth.uid()::text,
  "achievement_id" text,
  "earned_date" date
);
create trigger trg_user_achievement_touch before update on public.user_achievement for each row execute function public.touch_updated_date();
create index if not exists user_achievement_created_by_id_idx on public.user_achievement(created_by_id);
alter table public.user_achievement enable row level security;
create policy "user_achievement_read" on public.user_achievement for select to authenticated using ((created_by_id = auth.uid()::text));
create policy "user_achievement_create" on public.user_achievement for insert to authenticated with check ((created_by_id = auth.uid()::text));
create policy "user_achievement_update" on public.user_achievement for update to authenticated using ((created_by_id = auth.uid()::text)) with check ((created_by_id = auth.uid()::text));
create policy "user_achievement_delete" on public.user_achievement for delete to authenticated using ((created_by_id = auth.uid()::text));

-- UserItem
create table if not exists public.user_item (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default (auth.jwt()->>'email'),
  created_by_id text default auth.uid()::text,
  "item_id" text,
  "item_title" text,
  "category" text,
  "rarity" text,
  "emoji_icon" text,
  "color_key" text,
  "acquired_date" date,
  "equipped" boolean default false
);
create trigger trg_user_item_touch before update on public.user_item for each row execute function public.touch_updated_date();
create index if not exists user_item_created_by_id_idx on public.user_item(created_by_id);
alter table public.user_item enable row level security;
create policy "user_item_read" on public.user_item for select to authenticated using ((created_by_id = auth.uid()::text));
create policy "user_item_create" on public.user_item for insert to authenticated with check ((created_by_id = auth.uid()::text));
create policy "user_item_update" on public.user_item for update to authenticated using ((created_by_id = auth.uid()::text)) with check ((created_by_id = auth.uid()::text));
create policy "user_item_delete" on public.user_item for delete to authenticated using ((created_by_id = auth.uid()::text));

-- UserProgress
create table if not exists public.user_progress (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default (auth.jwt()->>'email'),
  created_by_id text default auth.uid()::text,
  "lesson_id" text,
  "subject_id" text,
  "status" text default 'not_started',
  "score" double precision default 0,
  "xp_earned" double precision default 0,
  "questions_answered" double precision default 0,
  "correct_answers" double precision default 0,
  "last_studied_date" date
);
create trigger trg_user_progress_touch before update on public.user_progress for each row execute function public.touch_updated_date();
create index if not exists user_progress_created_by_id_idx on public.user_progress(created_by_id);
create index if not exists user_progress_subject_id_idx on public.user_progress(subject_id);
alter table public.user_progress enable row level security;
create policy "user_progress_read" on public.user_progress for select to authenticated using ((created_by_id = auth.uid()::text));
create policy "user_progress_create" on public.user_progress for insert to authenticated with check ((created_by_id = auth.uid()::text));
create policy "user_progress_update" on public.user_progress for update to authenticated using ((created_by_id = auth.uid()::text)) with check ((created_by_id = auth.uid()::text));
create policy "user_progress_delete" on public.user_progress for delete to authenticated using (((created_by_id = auth.uid()::text) or (public.is_admin())));

-- UserStat
create table if not exists public.user_stat (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default (auth.jwt()->>'email'),
  created_by_id text default auth.uid()::text,
  "streak_days" double precision default 0,
  "longest_streak" double precision default 0,
  "total_xp" double precision default 0,
  "total_questions" double precision default 0,
  "total_correct" double precision default 0,
  "last_study_date" date,
  "level" double precision default 1,
  "gem_balance" double precision default 0,
  "streak_protection_count" double precision default 0,
  "gem_target_item_id" text,
  "flashcards_reviewed" double precision default 0,
  "exams_completed" double precision default 0
);
create trigger trg_user_stat_touch before update on public.user_stat for each row execute function public.touch_updated_date();
create index if not exists user_stat_created_by_id_idx on public.user_stat(created_by_id);
alter table public.user_stat enable row level security;
create policy "user_stat_read" on public.user_stat for select to authenticated using ((created_by_id = auth.uid()::text));
create policy "user_stat_create" on public.user_stat for insert to authenticated with check ((created_by_id = auth.uid()::text));
create policy "user_stat_update" on public.user_stat for update to authenticated using ((created_by_id = auth.uid()::text)) with check ((created_by_id = auth.uid()::text));
create policy "user_stat_delete" on public.user_stat for delete to authenticated using (((created_by_id = auth.uid()::text) or (public.is_admin())));

-- Vestibular
create table if not exists public.vestibular (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default (auth.jwt()->>'email'),
  created_by_id text default auth.uid()::text,
  "institution" text,
  "exam_name" text,
  "exam_type" text,
  "state" text,
  "modality" text,
  "registration_start" date,
  "registration_end" date,
  "exam_date" date,
  "fee" double precision,
  "official_url" text,
  "source" text,
  "source_url" text,
  "status_override" text default 'auto',
  "last_updated" date
);
create trigger trg_vestibular_touch before update on public.vestibular for each row execute function public.touch_updated_date();
create index if not exists vestibular_created_by_id_idx on public.vestibular(created_by_id);
alter table public.vestibular enable row level security;
create policy "vestibular_read" on public.vestibular for select to anon, authenticated using (true);
create policy "vestibular_create" on public.vestibular for insert to authenticated with check ((public.is_admin()));
create policy "vestibular_update" on public.vestibular for update to authenticated using ((public.is_admin())) with check ((public.is_admin()));
create policy "vestibular_delete" on public.vestibular for delete to authenticated using ((public.is_admin()));

-- VideoLesson
create table if not exists public.video_lesson (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default (auth.jwt()->>'email'),
  created_by_id text default auth.uid()::text,
  "subject_id" text,
  "title" text,
  "youtube_url" text,
  "channel" text,
  "description" text,
  "duration" text
);
create trigger trg_video_lesson_touch before update on public.video_lesson for each row execute function public.touch_updated_date();
create index if not exists video_lesson_created_by_id_idx on public.video_lesson(created_by_id);
create index if not exists video_lesson_subject_id_idx on public.video_lesson(subject_id);
alter table public.video_lesson enable row level security;
create policy "video_lesson_read" on public.video_lesson for select to anon, authenticated using (true);
create policy "video_lesson_create" on public.video_lesson for insert to authenticated with check ((public.is_admin()));
create policy "video_lesson_update" on public.video_lesson for update to authenticated using ((public.is_admin())) with check ((public.is_admin()));
create policy "video_lesson_delete" on public.video_lesson for delete to authenticated using ((public.is_admin()));

-- ---------- Proteção do campo role (ninguém vira admin sozinho) ----------
create or replace function public.protect_role() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null and not public.is_admin() then new.role := old.role; end if;
  return new;
end $$;
create trigger trg_profiles_protect_role before update on public.profiles for each row execute function public.protect_role();

-- ---------- Migração: usuário antigo do Base44 -> e-mail ----------
create table if not exists public.legacy_user_map (old_id text primary key, email text not null);
alter table public.legacy_user_map enable row level security;

create or replace function public.rekey_user(p_old text, p_new text) returns void language plpgsql security definer set search_path = public as $$
begin
  update public.achievement set created_by_id = p_new where created_by_id = p_old;
  update public.comment set created_by_id = p_new where created_by_id = p_old;
  update public.conversation_clear set created_by_id = p_new where created_by_id = p_old;
  update public.conversation_clear set other_user_id = p_new where other_user_id = p_old;
  update public.cut_score set created_by_id = p_new where created_by_id = p_old;
  update public.essay set created_by_id = p_new where created_by_id = p_old;
  update public.essay_theme set created_by_id = p_new where created_by_id = p_old;
  update public.flashcard set created_by_id = p_new where created_by_id = p_old;
  update public.friendship set created_by_id = p_new where created_by_id = p_old;
  update public.friendship set user_a_id = p_new where user_a_id = p_old;
  update public.friendship set user_b_id = p_new where user_b_id = p_old;
  update public.friendship_request set created_by_id = p_new where created_by_id = p_old;
  update public.friendship_request set from_user_id = p_new where from_user_id = p_old;
  update public.friendship_request set to_user_id = p_new where to_user_id = p_old;
  update public.gem_transaction set created_by_id = p_new where created_by_id = p_old;
  update public.lesson set created_by_id = p_new where created_by_id = p_old;
  update public.like set created_by_id = p_new where created_by_id = p_old;
  update public.log_attempt set created_by_id = p_new where created_by_id = p_old;
  update public.log_attempt set student_id = p_new where student_id = p_old;
  update public.log_level_progress set created_by_id = p_new where created_by_id = p_old;
  update public.log_level_progress set student_id = p_new where student_id = p_old;
  update public.log_question set created_by_id = p_new where created_by_id = p_old;
  update public.log_seen_question set created_by_id = p_new where created_by_id = p_old;
  update public.log_seen_question set student_id = p_new where student_id = p_old;
  update public.log_skill set created_by_id = p_new where created_by_id = p_old;
  update public.log_skill_performance set created_by_id = p_new where created_by_id = p_old;
  update public.log_skill_performance set student_id = p_new where student_id = p_old;
  update public.message set created_by_id = p_new where created_by_id = p_old;
  update public.message set recipient_id = p_new where recipient_id = p_old;
  update public.message set sender_id = p_new where sender_id = p_old;
  update public.message set conversation_id = replace(conversation_id, p_old, p_new) where conversation_id like '%' || p_old || '%';
  update public.notification set created_by_id = p_new where created_by_id = p_old;
  update public.notification set recipient_id = p_new where recipient_id = p_old;
  update public.past_exam set created_by_id = p_new where created_by_id = p_old;
  update public.post set created_by_id = p_new where created_by_id = p_old;
  update public.question set created_by_id = p_new where created_by_id = p_old;
  update public.question_attempt set created_by_id = p_new where created_by_id = p_old;
  update public.shop_item set created_by_id = p_new where created_by_id = p_old;
  update public.student_profile set created_by_id = p_new where created_by_id = p_old;
  update public.study_session set created_by_id = p_new where created_by_id = p_old;
  update public.subject set created_by_id = p_new where created_by_id = p_old;
  update public.topic set created_by_id = p_new where created_by_id = p_old;
  update public.topic_level_progress set created_by_id = p_new where created_by_id = p_old;
  update public.topic_review_flag set created_by_id = p_new where created_by_id = p_old;
  update public.user_achievement set created_by_id = p_new where created_by_id = p_old;
  update public.user_item set created_by_id = p_new where created_by_id = p_old;
  update public.user_progress set created_by_id = p_new where created_by_id = p_old;
  update public.user_stat set created_by_id = p_new where created_by_id = p_old;
  update public.vestibular set created_by_id = p_new where created_by_id = p_old;
  update public.video_lesson set created_by_id = p_new where created_by_id = p_old;
end $$;

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare m record;
begin
  insert into public.profiles (id, email, full_name, role, created_by, created_by_id)
  values (new.id::text, new.email, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email,'@',1)), 'user', new.email, new.id::text)
  on conflict (id) do nothing;
  for m in select old_id from public.legacy_user_map where lower(email) = lower(new.email) loop
    perform public.rekey_user(m.old_id, new.id::text);
  end loop;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ---------- Agregações do painel admin ----------
create or replace function public.entity_aggregate(p_table text, p_spec jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  t text := p_table; q jsonb := coalesce(p_spec->'query','{}'::jsonb);
  where_sql text := ' where true'; k text; v jsonb; op text; v2 jsonb;
  sel text[] := array[]::text[]; grp text[] := array[]::text[]; ord text := '';
  gb text; db_field text; db_unit text; sql text; res jsonb; lim int := coalesce((p_spec->>'limit')::int, 1000); sfield text;
begin
  if not exists (select 1 from information_schema.tables where table_schema='public' and table_name=t) then raise exception 'tabela invalida'; end if;
  for k, v in select * from jsonb_each(q) loop
    if jsonb_typeof(v) = 'object' then
      for op, v2 in select * from jsonb_each(v) loop
        where_sql := where_sql || format(' and %I::text %s %L', k, case op when '$gte' then '>=' when '$lte' then '<=' when '$gt' then '>' when '$lt' then '<' when '$ne' then '<>' else '=' end, v2 #>> '{}');
      end loop;
    elsif jsonb_typeof(v) = 'null' then where_sql := where_sql || format(' and %I is null', k);
    else where_sql := where_sql || format(' and %I::text = %L', k, v #>> '{}'); end if;
  end loop;
  if p_spec ? 'groupBy' then gb := p_spec->>'groupBy'; sel := array_append(sel, format('%I', gb)); grp := array_append(grp, format('%I', gb)); end if;
  if p_spec ? 'dateBucket' then
    db_field := p_spec#>>'{dateBucket,field}'; db_unit := p_spec#>>'{dateBucket,unit}';
    sel := array_append(sel, format('date_trunc(%L, %I)::date as %I', db_unit, db_field, db_field)); grp := array_append(grp, format('date_trunc(%L, %I)::date', db_unit, db_field));
  end if;
  sel := array_append(sel, 'count(*)::bigint as count');
  if p_spec ? 'sum' then sel := array_append(sel, format('sum(%I) as %I', p_spec->>'sum', 'sum_' || (p_spec->>'sum'))); end if;
  if p_spec ? 'avg' then sel := array_append(sel, format('avg(%I) as %I', p_spec->>'avg', 'avg_' || (p_spec->>'avg'))); end if;
  if p_spec ? 'countDistinct' then sel := array_append(sel, format('count(distinct %I) as %I', p_spec->>'countDistinct', 'count_distinct_' || (p_spec->>'countDistinct'))); end if;
  if p_spec ? 'sort' then
    sfield := ltrim(p_spec->>'sort','-');
    ord := ' order by ' || case when sfield = coalesce(db_field, gb) then quote_ident(sfield) else 'count' end || case when left(p_spec->>'sort',1) = '-' then ' desc' else ' asc' end;
  end if;
  sql := 'select ' || array_to_string(sel, ', ') || format(' from public.%I', t) || where_sql
      || case when array_length(grp,1) > 0 then ' group by ' || array_to_string(grp, ', ') else '' end || ord || format(' limit %s', lim);
  execute 'select coalesce(jsonb_agg(to_jsonb(x)), ''[]''::jsonb) from (' || sql || ') x' into res;
  return jsonb_build_object('rows', res);
end $$;
revoke all on function public.entity_aggregate(text, jsonb) from public, anon, authenticated;
grant execute on function public.entity_aggregate(text, jsonb) to service_role;

-- ---------- Tempo real ----------
alter publication supabase_realtime add table public.user_item;
alter publication supabase_realtime add table public.notification;
alter publication supabase_realtime add table public.message;
