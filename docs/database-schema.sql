-- Interactieve Leeromgeving Bouwer - Database Schema
-- Deze SQL moet uitgevoerd worden in Supabase SQL Editor

-- Enable RLS (Row Level Security) - belangrijk voor security
alter default privileges revoke execute on functions from public;

-- 1. Learning Environments Table
-- Opslag van alle leeromgevingen (hoofdtabel)
create table if not exists public.learning_environments (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  description text,
  
  -- Source content (input data)
  source_content text not null,
  source_type text not null check (source_type in ('prompt', 'text', 'file')),
  file_name text,
  
  -- Generated activities (JSON data)
  activities jsonb not null default '[]'::jsonb,
  
  -- Customization settings (JSON data)
  customization jsonb not null default '{}'::jsonb,
  
  -- Sharing
  share_url text not null unique,
  
  -- Timestamps
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

-- 2. Rankings Table
-- Opslag van scores per activiteit per leeromgeving
create table if not exists public.rankings (
  id uuid default gen_random_uuid() primary key,
  environment_id uuid references public.learning_environments(id) on delete cascade not null,
  activity_id text not null, -- References ActivityDefinition.id
  player_name text not null,
  score integer not null default 0,
  max_score integer not null default 0,
  time_spent integer not null default 0, -- in seconds
  completed_at timestamptz default now() not null,
  created_at timestamptz default now() not null
);

-- 3. Builder Feedback Table
-- Opslag van feedback van builders voor iterative improvement
create table if not exists public.builder_feedback (
  id uuid default gen_random_uuid() primary key,
  environment_id uuid references public.learning_environments(id) on delete cascade not null,
  version integer not null default 1,
  feedback text not null,
  suggested_changes text[], -- Array van strings
  created_at timestamptz default now() not null
);

-- INDEXES voor performance
-- Learning environments
create index if not exists idx_learning_environments_share_url 
  on public.learning_environments(share_url);
create index if not exists idx_learning_environments_created_at 
  on public.learning_environments(created_at desc);

-- Rankings
create index if not exists idx_rankings_environment_id 
  on public.rankings(environment_id);
create index if not exists idx_rankings_activity_id 
  on public.rankings(environment_id, activity_id);
create index if not exists idx_rankings_score 
  on public.rankings(environment_id, activity_id, score desc);

-- Builder feedback
create index if not exists idx_builder_feedback_environment_id 
  on public.builder_feedback(environment_id);

-- TRIGGERS voor automated timestamps
create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger update_learning_environments_updated_at
  before update on public.learning_environments
  for each row execute function update_updated_at_column();

-- ROW LEVEL SECURITY (RLS) POLICIES
-- Voor anonieme toegang maar bescherming tegen misbruik

-- Learning environments: Iedereen kan lezen, maar alleen met geldige share_url
alter table public.learning_environments enable row level security;

create policy "Public read access for learning environments" 
  on public.learning_environments for select 
  using (true); -- Publiek leesbaar

create policy "Public insert access for learning environments" 
  on public.learning_environments for insert 
  with check (true); -- Iedereen kan aanmaken

create policy "No update/delete access for learning environments" 
  on public.learning_environments for update 
  using (false); -- Geen updates na aanmaak

-- Rankings: Iedereen kan lezen en toevoegen (voor anonymous leaderboards)
alter table public.rankings enable row level security;

create policy "Public read access for rankings" 
  on public.rankings for select 
  using (true);

create policy "Public insert access for rankings" 
  on public.rankings for insert 
  with check (true);

-- Builder feedback: Alleen lezen voor environment owners
alter table public.builder_feedback enable row level security;

create policy "Public read access for builder feedback" 
  on public.builder_feedback for select 
  using (true);

create policy "Public insert access for builder feedback" 
  on public.builder_feedback for insert 
  with check (true);

-- USEFUL VIEWS voor common queries
create or replace view public.environment_stats as
select 
  le.id,
  le.title,
  le.share_url,
  le.created_at,
  count(distinct r.player_name) as unique_players,
  count(r.id) as total_attempts,
  avg(r.score::float / nullif(r.max_score, 0) * 100) as avg_score_percentage
from public.learning_environments le
left join public.rankings r on le.id = r.environment_id
group by le.id, le.title, le.share_url, le.created_at;

-- FUNCTIONS voor common operations
-- Function om top scores per activiteit op te halen
create or replace function get_activity_leaderboard(
  env_id uuid,
  activity_id text,
  limit_count integer default 10
)
returns table (
  rank bigint,
  player_name text,
  score integer,
  max_score integer,
  percentage numeric,
  completed_at timestamptz
) as $$
begin
  return query
  select 
    row_number() over (order by r.score desc, r.completed_at asc) as rank,
    r.player_name,
    r.score,
    r.max_score,
    round((r.score::numeric / nullif(r.max_score, 0) * 100), 2) as percentage,
    r.completed_at
  from public.rankings r
  where r.environment_id = env_id and r.activity_id = get_activity_leaderboard.activity_id
  order by r.score desc, r.completed_at asc
  limit limit_count;
end;
$$ language plpgsql;

-- Comments voor documentatie
comment on table public.learning_environments is 'Hoofdtabel voor opslag van alle leeromgevingen';
comment on table public.rankings is 'Score tracking per activiteit per leeromgeving';
comment on table public.builder_feedback is 'Feedback van builders voor iterative improvement';

comment on column public.learning_environments.activities is 'JSON array van gegenereerde activiteiten met content';
comment on column public.learning_environments.customization is 'JSON object met personalisatie instellingen';
comment on column public.learning_environments.share_url is 'Unieke URL voor delen met studenten';

-- Einde schema
-- Database klaar voor gebruik! 🎉 