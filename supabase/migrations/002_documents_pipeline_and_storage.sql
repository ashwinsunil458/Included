-- 002: Document pipeline + storage hardening
-- Assumes 001_initial_schema.sql has already created:
-- - public.documents, public.sections, public.adaptations, public.quizzes, public.study_packs
-- - public.set_updated_at() trigger function

-- Add missing columns to documents
alter table public.documents
  add column if not exists title text,
  add column if not exists file_type text
    check (file_type in ('pdf', 'docx')),
  add column if not exists total_sections integer default 0,
  add column if not exists processed_sections integer default 0,
  add column if not exists error_message text;

-- Update documents status check constraint
alter table public.documents
  drop constraint if exists documents_status_check;

alter table public.documents
  add constraint documents_status_check
  check (
    status in (
      'uploading',
      'parsing',
      'segmenting',
      'simplifying',
      'generating_audio',
      'creating_pack',
      'ready',
      'error'
    )
  );

-- Add missing columns to sections
alter table public.sections
  add column if not exists word_count integer default 0;

-- Add missing columns to adaptations
alter table public.adaptations
  add column if not exists updated_at timestamptz default now();

-- Add missing columns to quizzes
alter table public.quizzes
  add column if not exists updated_at timestamptz default now();

-- Add missing columns to study_packs
alter table public.study_packs
  add column if not exists included_levels text[] default '{}',
  add column if not exists included_languages text[] default '{}';

-- Add updated_at triggers for new columns (rerun-safe)
drop trigger if exists adaptations_updated_at on public.adaptations;
create trigger adaptations_updated_at
  before update on public.adaptations
  for each row execute function public.set_updated_at();

drop trigger if exists quizzes_updated_at on public.quizzes;
create trigger quizzes_updated_at
  before update on public.quizzes
  for each row execute function public.set_updated_at();

-- Create documents storage bucket
insert into storage.buckets (id, name, public)
values ('documents', 'documents', false)
on conflict (id) do nothing;

-- Storage policies (rerun-safe)
drop policy if exists "Users upload own documents" on storage.objects;
create policy "Users upload own documents"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'documents'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Users read own documents" on storage.objects;
create policy "Users read own documents"
on storage.objects for select
to authenticated
using (
  bucket_id = 'documents'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Users delete own documents" on storage.objects;
create policy "Users delete own documents"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'documents'
  and (storage.foldername(name))[1] = auth.uid()::text
);
