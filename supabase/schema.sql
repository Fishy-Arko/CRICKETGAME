-- ============================================================
-- ARKO Cricket: Classroom Edition - Supabase PostgreSQL Schema
-- ============================================================
-- Run this script in your Supabase SQL Editor.
-- All game mutations & secret code validations MUST go through
-- the Express backend using SUPABASE_SERVICE_ROLE_KEY.

create extension if not exists "pgcrypto";

-- 1. Player Profiles
create table if not exists public.profiles (
  id text primary key,
  display_name text not null default 'Challenger',
  chalk_coins integer not null default 1200 check (chalk_coins >= 0),
  godarko_unlocked boolean not null default false,
  shreyan_unlocked boolean not null default false,
  infinite_coins boolean not null default false,
  starter_legend_claimed boolean not null default false,
  selected_theme text not null default 'classic_green',
  selected_cosmetic text not null default 'default_bat',
  selected_bat_skin text not null default 'default_bat',
  selected_ball_skin text not null default 'default_ball',
  team_jersey_color text not null default '#2563eb',
  team_accent_color text not null default '#fde047',
  equipped_bat_ability text,
  equipped_bowl_ability text,
  card_levels jsonb not null default '{}'::jsonb,
  achievements jsonb not null default '[]'::jsonb,
  tournament jsonb not null default '{"active":false,"round":1,"completedCups":0,"maxOvers":3}'::jsonb,
  daily_quests jsonb not null default '{"date":"","quests":[]}'::jsonb,
  login_streak jsonb not null default '{"days":0,"lastClaimDate":""}'::jsonb,
  career_stats jsonb not null default '{}'::jsonb,
  captain_id text,
  match_history jsonb not null default '[]'::jsonb,
  difficulty_stats jsonb not null default '{}'::jsonb,
  chalk_dust integer not null default 0,
  golden_pack_pity integer not null default 0,
  power_up_inventory jsonb not null default '{}'::jsonb,
  wins integer not null default 0,
  losses integer not null default 0,
  ties integer not null default 0,
  matches_played integer not null default 0,
  total_runs integer not null default 0,
  total_wickets integer not null default 0,
  sixes_hit integer not null default 0,
  highest_score integer not null default 0,
  owned_items jsonb not null default '["classic_green","default_bat"]'::jsonb,
  active_team_ids jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Player Cards (Master Catalog + Custom Player Cards)
create table if not exists public.player_cards (
  id text primary key,
  owner_profile_id text references public.profiles(id) on delete cascade,
  is_custom boolean not null default false,
  name text not null,
  nickname text not null default '',
  role text not null check (role in ('Batsman', 'Bowler', 'All-Rounder', 'Legend')),
  rarity text not null check (rarity in ('Common', 'Rare', 'Epic', 'Legendary')),
  batting integer not null check (batting between 1 and 105),
  bowling integer not null check (bowling between 1 and 105),
  fielding integer not null check (fielding between 1 and 105),
  overall integer not null check (overall between 1 and 105),
  special_ability text not null default 'Steady Hands',
  ability_key text,
  avatar_config jsonb not null default '{}'::jsonb,
  is_godarko boolean not null default false,
  shop_price integer,
  created_at timestamptz not null default now()
);

-- 3. Owned Player Cards per Profile
create table if not exists public.owned_cards (
  profile_id text not null references public.profiles(id) on delete cascade,
  card_id text not null references public.player_cards(id) on delete cascade,
  acquired_at timestamptz not null default now(),
  primary key (profile_id, card_id)
);

-- 4. Classroom Shop Items
create table if not exists public.shop_items (
  id text primary key,
  name text not null,
  category text not null check (category in ('godarko', 'card_pack', 'batting_ability', 'bowling_ability', 'cosmetic', 'theme')),
  rarity text not null check (rarity in ('Common', 'Rare', 'Epic', 'Legendary')),
  price integer not null default 0,
  description text not null,
  metadata jsonb not null default '{}'::jsonb,
  is_secret_locked boolean not null default false,
  active boolean not null default true
);

-- 5. Matches
create table if not exists public.matches (
  id text primary key,
  room_code text,
  mode text not null check (mode in ('ai', 'local', 'multiplayer')),
  ai_difficulty text,
  player1_id text references public.profiles(id) on delete set null,
  player1_name text not null,
  player2_id text references public.profiles(id) on delete set null,
  player2_name text not null,
  toss_winner text,
  toss_decision text check (toss_decision in ('BAT', 'BOWL')),
  status text not null default 'active' check (status in ('waiting', 'toss', 'active', 'innings_break', 'completed', 'abandoned')),
  winner_name text,
  result_summary text,
  final_state jsonb,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

-- 6. Ball-by-Ball Log (Anti-cheat audit trail & replay history)
create table if not exists public.match_balls (
  id bigserial primary key,
  match_id text not null references public.matches(id) on delete cascade,
  innings integer not null check (innings in (1, 2)),
  over_number integer not null,
  ball_in_over integer not null,
  delivery_type text not null,
  shot_type text not null,
  prediction text,
  runs integer not null,
  is_extra boolean not null default false,
  extra_type text,
  is_wicket boolean not null default false,
  wicket_type text,
  is_godarko boolean not null default false,
  commentary text,
  created_at timestamptz not null default now()
);

-- 7. Code Redemptions Audit (Server-side only; never stores plaintext secret)
create table if not exists public.code_redemptions (
  id bigserial primary key,
  profile_id text not null references public.profiles(id) on delete cascade,
  reward_key text not null,
  redeemed_at timestamptz not null default now(),
  unique (profile_id, reward_key)
);

-- Indexes
create index if not exists idx_owned_cards_profile on public.owned_cards(profile_id);
create index if not exists idx_player_cards_owner on public.player_cards(owner_profile_id);
create index if not exists idx_matches_status on public.matches(status);
create index if not exists idx_match_balls_match on public.match_balls(match_id);

-- Row Level Security (lock down direct client writes; backend uses service_role)
alter table public.profiles enable row level security;
alter table public.player_cards enable row level security;
alter table public.owned_cards enable row level security;
alter table public.shop_items enable row level security;
alter table public.matches enable row level security;
alter table public.match_balls enable row level security;
alter table public.code_redemptions enable row level security;

-- Public read-only access for non-sensitive catalog items
drop policy if exists "Public read shop_items" on public.shop_items;
create policy "Public read shop_items"
  on public.shop_items for select using (active = true);

drop policy if exists "Public read base cards" on public.player_cards;
create policy "Public read base cards"
  on public.player_cards for select using (is_custom = false);

-- Safe idempotent upgrades for existing databases (adds any newer columns without deleting data!)
alter table public.profiles add column if not exists shreyan_unlocked boolean not null default false;
alter table public.profiles add column if not exists infinite_coins boolean not null default false;
alter table public.profiles add column if not exists starter_legend_claimed boolean not null default false;
alter table public.profiles add column if not exists selected_bat_skin text not null default 'default_bat';
alter table public.profiles add column if not exists selected_ball_skin text not null default 'default_ball';
alter table public.profiles add column if not exists team_jersey_color text not null default '#2563eb';
alter table public.profiles add column if not exists team_accent_color text not null default '#fde047';
alter table public.profiles add column if not exists equipped_bat_ability text;
alter table public.profiles add column if not exists equipped_bowl_ability text;
alter table public.profiles add column if not exists card_levels jsonb not null default '{}'::jsonb;
alter table public.profiles add column if not exists achievements jsonb not null default '[]'::jsonb;
alter table public.profiles add column if not exists tournament jsonb not null default '{"active":false,"round":1,"completedCups":0,"maxOvers":3}'::jsonb;
alter table public.profiles add column if not exists daily_quests jsonb not null default '{"date":"","quests":[]}'::jsonb;
alter table public.profiles add column if not exists login_streak jsonb not null default '{"days":0,"lastClaimDate":""}'::jsonb;
alter table public.profiles add column if not exists career_stats jsonb not null default '{}'::jsonb;
alter table public.profiles add column if not exists captain_id text;
alter table public.profiles add column if not exists match_history jsonb not null default '[]'::jsonb;
alter table public.profiles add column if not exists difficulty_stats jsonb not null default '{}'::jsonb;
alter table public.profiles add column if not exists chalk_dust integer not null default 0;
alter table public.profiles add column if not exists golden_pack_pity integer not null default 0;
alter table public.profiles add column if not exists power_up_inventory jsonb not null default '{}'::jsonb;

-- Allow DOOMARKO 101/101/101/101 stats in existing Supabase databases
alter table public.player_cards drop constraint if exists player_cards_batting_check;
alter table public.player_cards drop constraint if exists player_cards_bowling_check;
alter table public.player_cards drop constraint if exists player_cards_fielding_check;
alter table public.player_cards drop constraint if exists player_cards_overall_check;
alter table public.player_cards add constraint player_cards_batting_check check (batting between 1 and 105);
alter table public.player_cards add constraint player_cards_bowling_check check (bowling between 1 and 105);
alter table public.player_cards add constraint player_cards_fielding_check check (fielding between 1 and 105);
alter table public.player_cards add constraint player_cards_overall_check check (overall between 1 and 105);

-- 8. Private Player Reviews / Requests / Bug Reports (strictly admin-only via backend password!)
create table if not exists public.player_reviews (
  id text primary key,
  profile_id text,
  original_name text not null,
  team_name text not null default '',
  category text not null default 'Feature Request',
  message text not null,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.player_reviews enable row level security;
