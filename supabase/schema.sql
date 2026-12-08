-- ==========================================================================
-- Courseware database setup for Supabase
-- Run this once: Supabase dashboard > SQL Editor > New query > paste > Run.
-- Safe to re-run: it drops and recreates its own policies, trigger, functions.
-- ==========================================================================

-- ---------- Profiles: one row per user ----------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null default '' check (char_length(full_name) <= 80),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- ---------- Lesson progress: one row per completed lesson ----------
-- Progress % is calculated in the browser from these rows and the lesson
-- list in assets/js/courses-data.js, so adding lessons never breaks it.
create table if not exists public.lesson_progress (
  user_id       uuid not null references auth.users (id) on delete cascade,
  course_id     text not null check (char_length(course_id) <= 60),
  lesson_id     text not null check (char_length(lesson_id) <= 80),
  completed_at  timestamptz not null default now(),
  primary key (user_id, course_id, lesson_id)
);

alter table public.lesson_progress enable row level security;

drop policy if exists "Users read own progress" on public.lesson_progress;
create policy "Users read own progress"
  on public.lesson_progress for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users add own progress" on public.lesson_progress;
create policy "Users add own progress"
  on public.lesson_progress for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users remove own progress" on public.lesson_progress;
create policy "Users remove own progress"
  on public.lesson_progress for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Only logged-in users get access, and only through the policies above
revoke all on public.profiles, public.lesson_progress from anon;
grant select, update on public.profiles to authenticated;
grant select, insert, delete on public.lesson_progress to authenticated;

-- ---------- Create a profile automatically on sign up ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 80));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Let a user delete their own account ----------
-- Deleting the auth user cascades to profiles and lesson_progress.
create or replace function public.delete_user()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.users where id = auth.uid();
$$;

revoke execute on function public.delete_user() from public, anon;
grant execute on function public.delete_user() to authenticated;
