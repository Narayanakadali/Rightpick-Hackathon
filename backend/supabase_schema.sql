-- Run once in Supabase: SQL Editor -> New query -> paste -> Run
create table if not exists routing_logs (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  task text,
  mock boolean default false,
  complexity_score numeric,
  domain text,
  evaluator_1_model text,
  evaluator_2_model text,
  selected_model text,
  success boolean,
  input_tokens int,
  output_tokens int,
  total_billed_cost_usd numeric,
  total_list_cost_usd numeric,
  baseline_cost_usd numeric,
  baseline_cost_type text
);
-- Only the backend (service_role key) can read/write. No public access.
alter table routing_logs enable row level security;
