create extension if not exists "uuid-ossp";

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  full_name text,
  avatar_url text,
  onboarding_completed boolean default false,
  accessibility_profile jsonb default '{
    "disability_types": [],
    "font_size": "medium",
    "reading_level": "standard",
    "dyslexia_font": false,
    "high_contrast": false,
    "motion_reduction": false,
    "color_filter": "none",
    "theme": "light",
    "language": "en",
    "tts_speed": 1.0,
    "tts_voice": "default"
  }'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table public.documents (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references public.profiles(id) on delete cascade not null,
  filename text not null,
  original_url text,
  file_size integer,
  mime_type text,
  status text default 'uploading' check (status in ('uploading','parsing','ready','failed')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table public.sections (
  id uuid primary key default uuid_generate_v4(),
  document_id uuid references public.documents(id) on delete cascade not null,
  order_index integer not null,
  title text,
  raw_text text not null,
  created_at timestamptz default now()
);

create table public.adaptations (
  id uuid primary key default uuid_generate_v4(),
  section_id uuid references public.sections(id) on delete cascade not null,
  level text not null check (level in ('basic','standard','advanced')),
  simplified_text text,
  study_notes jsonb,
  glossary jsonb,
  audio_url text,
  created_at timestamptz default now(),
  unique(section_id, level)
);

create table public.translations (
  id uuid primary key default uuid_generate_v4(),
  section_id uuid references public.sections(id) on delete cascade not null,
  language_code text not null,
  translated_text text not null,
  created_at timestamptz default now(),
  unique(section_id, language_code)
);

create table public.quizzes (
  id uuid primary key default uuid_generate_v4(),
  document_id uuid references public.documents(id) on delete cascade not null,
  questions jsonb not null,
  created_at timestamptz default now()
);

create table public.quiz_attempts (
  id uuid primary key default uuid_generate_v4(),
  quiz_id uuid references public.quizzes(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  score integer not null,
  total integer not null,
  answers jsonb,
  completed_at timestamptz default now()
);

create table public.study_packs (
  id uuid primary key default uuid_generate_v4(),
  document_id uuid references public.documents(id) on delete cascade not null,
  pack_url text,
  created_at timestamptz default now()
);

create index idx_documents_user_id on public.documents(user_id);
create index idx_sections_document_id on public.sections(document_id);
create index idx_sections_order on public.sections(document_id, order_index);
create index idx_adaptations_section_id on public.adaptations(section_id);
create index idx_translations_section_id on public.translations(section_id);
create index idx_quiz_attempts_user_id on public.quiz_attempts(user_id);

alter table public.profiles enable row level security;
alter table public.documents enable row level security;
alter table public.sections enable row level security;
alter table public.adaptations enable row level security;
alter table public.translations enable row level security;
alter table public.quizzes enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.study_packs enable row level security;

create policy "Users read own profile" on public.profiles for select using (auth.uid() = id);
create policy "Users update own profile" on public.profiles for update using (auth.uid() = id);
create policy "Users insert own profile" on public.profiles for insert with check (auth.uid() = id);

create policy "Users CRUD own documents" on public.documents for all using (auth.uid() = user_id);

create policy "Users access sections of own docs" on public.sections for all using (
  exists (select 1 from public.documents where documents.id = sections.document_id and documents.user_id = auth.uid())
);

create policy "Users access adaptations of own docs" on public.adaptations for all using (
  exists (select 1 from public.sections s join public.documents d on s.document_id = d.id where s.id = adaptations.section_id and d.user_id = auth.uid())
);

create policy "Users access translations of own docs" on public.translations for all using (
  exists (select 1 from public.sections s join public.documents d on s.document_id = d.id where s.id = translations.section_id and d.user_id = auth.uid())
);

create policy "Users access quizzes of own docs" on public.quizzes for all using (
  exists (select 1 from public.documents where documents.id = quizzes.document_id and documents.user_id = auth.uid())
);

create policy "Users CRUD own quiz attempts" on public.quiz_attempts for all using (auth.uid() = user_id);

create policy "Users access study packs of own docs" on public.study_packs for all using (
  exists (select 1 from public.documents where documents.id = study_packs.document_id and documents.user_id = auth.uid())
);

create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger documents_updated_at before update on public.documents for each row execute function public.set_updated_at();
