-- Word Machine shared dictionary. Run once in Supabase SQL Editor.
begin;

create table if not exists public.word_machine_dictionary (
  id bigint generated always as identity primary key,
  word text not null check (char_length(word) between 2 and 60),
  definition text not null check (char_length(definition) between 3 and 300),
  example text not null default '' check (char_length(example) <= 300),
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

create unique index if not exists word_machine_unique_entry
  on public.word_machine_dictionary (lower(word), lower(definition));
create index if not exists word_machine_created_at
  on public.word_machine_dictionary (created_at);

alter table public.word_machine_dictionary enable row level security;
revoke all on public.word_machine_dictionary from public, anon, authenticated;
grant select on public.word_machine_dictionary to anon, authenticated;
drop policy if exists word_machine_read_approved on public.word_machine_dictionary;
create policy word_machine_read_approved
  on public.word_machine_dictionary for select to anon, authenticated
  using (approved = true);

create or replace function public.submit_word_machine_entry(
  p_word text, p_definition text, p_example text default ''
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_word text := btrim(coalesce(p_word, ''));
  v_definition text := btrim(coalesce(p_definition, ''));
  v_example text := btrim(coalesce(p_example, ''));
begin
  if char_length(v_word) not between 2 and 60
     or v_word !~ '^[A-Za-z][A-Za-z-]*$'
     or char_length(v_definition) not between 3 and 300
     or char_length(v_example) > 300 then
    raise exception 'Invalid word or definition.';
  end if;
  -- Serialize submissions so the site-wide quota cannot be raced.
  perform pg_catalog.pg_advisory_xact_lock(741829661::bigint);
  if (select count(*) from public.word_machine_dictionary
      where created_at > now() - interval '1 hour') >= 60 then
    raise exception 'Submission limit reached. Please try again later.';
  end if;
  insert into public.word_machine_dictionary (word, definition, example)
  values (v_word, v_definition, v_example);
end;
$$;

revoke all on function public.submit_word_machine_entry(text,text,text)
  from public, anon, authenticated;
grant execute on function public.submit_word_machine_entry(text,text,text)
  to anon, authenticated;

commit;

-- Moderate entries using Table Editor > word_machine_dictionary:
-- Set approved to true for entries you want to publish; delete unwanted entries.
-- Public users cannot approve, edit, delete, or read pending entries.
