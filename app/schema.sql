-- =========================================================
-- FOOTBALL ARENA - PostgreSQL Schema (Supabase)
-- =========================================================

create extension if not exists "uuid-ossp";

-- ---------- USERS & PROFILES ----------
create table public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  avatar_url text,
  favorite_club text,
  is_admin boolean default false,
  created_at timestamptz default now()
);

-- ---------- NEWS ----------
create table public.categories (
  id serial primary key,
  slug text unique not null,
  name text not null
);

create table public.articles (
  id uuid primary key default uuid_generate_v4(),
  slug text unique not null,
  title text not null,
  excerpt text,
  content text not null,
  cover_image text,
  category_id int references public.categories(id),
  author_id uuid references auth.users(id),
  author_name text default 'Football Arena',
  source text,
  is_featured boolean default false,
  is_published boolean default true,
  published_at timestamptz default now(),
  created_at timestamptz default now()
);
create index idx_articles_published on public.articles(is_published, published_at desc);
create index idx_articles_category on public.articles(category_id);

create table public.article_views (
  id bigserial primary key,
  article_id uuid references public.articles(id) on delete cascade,
  viewed_at timestamptz default now(),
  session_id text
);
create index idx_article_views_article on public.article_views(article_id);

-- ---------- POLLS / VOTING ----------
create table public.polls (
  id uuid primary key default uuid_generate_v4(),
  slug text unique not null,
  question text not null,
  article_id uuid references public.articles(id) on delete set null,
  is_active boolean default true,
  opens_at timestamptz default now(),
  closes_at timestamptz,
  created_at timestamptz default now()
);

create table public.poll_options (
  id uuid primary key default uuid_generate_v4(),
  poll_id uuid references public.polls(id) on delete cascade,
  label text not null,
  position int default 0
);

create table public.poll_votes (
  id bigserial primary key,
  poll_id uuid references public.polls(id) on delete cascade,
  option_id uuid references public.poll_options(id) on delete cascade,
  session_token text not null,
  created_at timestamptz default now(),
  unique(poll_id, session_token)  -- satu token = satu suara per poll
);
create index idx_poll_votes_poll on public.poll_votes(poll_id);

-- ---------- DEBATES ----------
create table public.debates (
  id uuid primary key default uuid_generate_v4(),
  slug text unique not null,
  topic text not null,
  description text,
  is_active boolean default true,
  created_at timestamptz default now()
);

create table public.debate_options (
  id uuid primary key default uuid_generate_v4(),
  debate_id uuid references public.debates(id) on delete cascade,
  side_label text not null,
  position int default 0
);

create table public.debate_picks (
  id bigserial primary key,
  debate_id uuid references public.debates(id) on delete cascade,
  option_id uuid references public.debate_options(id) on delete cascade,
  session_token text not null,
  created_at timestamptz default now(),
  unique(debate_id, session_token)
);

create table public.comments (
  id uuid primary key default uuid_generate_v4(),
  debate_id uuid references public.debates(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  parent_id uuid references public.comments(id) on delete cascade,
  body text not null,
  is_hidden boolean default false,
  created_at timestamptz default now()
);
create index idx_comments_debate on public.comments(debate_id, created_at desc);

create table public.comment_likes (
  id bigserial primary key,
  comment_id uuid references public.comments(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  created_at timestamptz default now(),
  unique(comment_id, user_id)
);

-- ---------- MATCHES ----------
create table public.leagues (
  id int primary key,
  name text not null,
  country text,
  logo text
);

create table public.teams (
  id int primary key,
  name text not null,
  logo text,
  country text
);

create table public.matches (
  id int primary key,
  league_id int references public.leagues(id),
  home_team_id int references public.teams(id),
  away_team_id int references public.teams(id),
  home_score int,
  away_score int,
  status text,
  kickoff timestamptz,
  raw jsonb,
  updated_at timestamptz default now()
);
create index idx_matches_kickoff on public.matches(kickoff);

create table public.standings (
  id bigserial primary key,
  league_id int references public.leagues(id) on delete cascade,
  team_id int references public.teams(id) on delete cascade,
  rank int,
  points int,
  played int,
  won int,
  drawn int,
  lost int,
  updated_at timestamptz default now()
);

-- ---------- PREDICTIONS ----------
create table public.predictions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade,
  match_id int references public.matches(id) on delete cascade,
  pick text not null check (pick in ('home','draw','away')),
  correct boolean,
  created_at timestamptz default now(),
  unique(user_id, match_id)
);

create table public.supporter_points (
  user_id uuid primary key references auth.users(id) on delete cascade,
  points int default 0,
  updated_at timestamptz default now()
);

-- ---------- HALL OF SUPPORTERS ----------
create table public.supporter_messages (
  id uuid primary key default uuid_generate_v4(),
  display_name text,
  message text,
  show_name boolean default true,
  is_anonymous boolean default false,
  status text default 'pending' check (status in ('pending','approved','rejected','hidden')),
  is_featured_home boolean default false,
  created_at timestamptz default now()
);
create index idx_supporters_home on public.supporter_messages(status, is_featured_home);

-- ---------- STATISTIK ----------
create table public.attendance_clicks (
  id bigserial primary key,
  clicked_at timestamptz default now(),
  session_token text unique
);
create index idx_attendance_date on public.attendance_clicks(clicked_at);

create table public.page_views (
  id bigserial primary key,
  path text not null,
  session_id text,
  created_at timestamptz default now()
);
create index idx_pageviews_path on public.page_views(path);

-- ---------- RLS ----------
alter table public.user_profiles        enable row level security;
alter table public.articles             enable row level security;
alter table public.polls                enable row level security;
alter table public.poll_options         enable row level security;
alter table public.poll_votes           enable row level security;
alter table public.debates              enable row level security;
alter table public.debate_options       enable row level security;
alter table public.debate_picks         enable row level security;
alter table public.comments             enable row level security;
alter table public.comment_likes        enable row level security;
alter table public.matches              enable row level security;
alter table public.teams                enable row level security;
alter table public.leagues              enable row level security;
alter table public.standings            enable row level security;
alter table public.predictions          enable row level security;
alter table public.supporter_points     enable row level security;
alter table public.supporter_messages   enable row level security;
alter table public.article_views        enable row level security;
alter table public.page_views           enable row level security;
alter table public.attendance_clicks    enable row level security;

-- public read
create policy "read articles"   on public.articles           for select using (is_published = true);
create policy "read categories" on public.categories         for select using (true);
create policy "read polls"      on public.polls              for select using (true);
create policy "read options"    on public.poll_options       for select using (true);
create policy "read debates"    on public.debates            for select using (true);
create policy "read dopt"       on public.debate_options     for select using (true);
create policy "read comments"   on public.comments           for select using (is_hidden = false);
create policy "read matches"    on public.matches            for select using (true);
create policy "read teams"      on public.teams              for select using (true);
create policy "read leagues"    on public.leagues            for select using (true);
create policy "read standings"  on public.standings          for select using (true);
create policy "read supporters" on public.supporter_messages for select using (status = 'approved');
create policy "read profiles"   on public.user_profiles      for select using (true);

-- write via service role only (API routes). Client tidak boleh insert langsung.
-- Comments: user login boleh insert komentar sendiri
create policy "insert own comment" on public.comments
  for insert with check (auth.uid() = user_id);
create policy "update own comment" on public.comments
  for update using (auth.uid() = user_id);

-- Likes
create policy "own like read"    on public.comment_likes for select using (true);
create policy "own like insert"  on public.comment_likes for insert with check (auth.uid() = user_id);
create policy "own like delete"  on public.comment_likes for delete using (auth.uid() = user_id);

-- Predictions
create policy "own predictions select" on public.predictions for select using (auth.uid() = user_id);
create policy "own predictions insert" on public.predictions for insert with check (auth.uid() = user_id);
create policy "own points select"      on public.supporter_points for select using (auth.uid() = user_id);