-- Migrasi Football Arena: hanya MENAMBAH yang kurang. Tidak menghapus data.
begin;

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  username text unique not null,
  email text unique not null,
  password_hash text not null,
  profile_pic text,
  bio text,
  favorite_club text,
  created_at timestamptz not null default now()
);

create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists public.debate_votes (
  id bigserial primary key,
  debate_id uuid not null references public.debates(id) on delete cascade,
  option_id uuid not null references public.debate_options(id) on delete cascade,
  session_token text not null,
  user_id uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (debate_id, session_token)
);

alter table public.poll_options       add column if not exists photo_url text;
alter table public.debate_options     add column if not exists photo_url text;
alter table public.poll_votes         add column if not exists user_id uuid references public.users(id) on delete set null;
alter table public.supporter_messages add column if not exists user_id uuid references public.users(id) on delete set null;
alter table public.comments           add column if not exists user_name text;
alter table public.articles           add column if not exists image_caption text;
alter table public.articles           add column if not exists category text;

-- comments.user_id masih menunjuk ke auth.users, padahal aplikasi memakai public.users
alter table public.comments drop constraint if exists comments_user_id_fkey;
alter table public.comments drop constraint if exists comments_user_id_app_fkey;
alter table public.comments add constraint comments_user_id_app_fkey
  foreign key (user_id) references public.users(id) on delete cascade not valid;

-- Tutup akses lewat anon key (aplikasi tetap bisa lewat DATABASE_URL)
alter table public.users        enable row level security;
alter table public.sessions     enable row level security;
alter table public.debate_votes enable row level security;

commit;
