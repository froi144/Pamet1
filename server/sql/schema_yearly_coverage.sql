-- PAMET Cavite Chapter — Yearly coverage pricing
-- Run this after schema_renewals.sql in the Supabase SQL editor.
--
-- Coverage used to be sold in arbitrary 1-12 month increments (₱450/month).
-- It's now sold in whole-year increments only (1-5 years, ₱450/year flat),
-- still stored in coverage_months (12, 24, 36, 48, 60) so existing date-math
-- (valid_until = filed_at + coverage_months) keeps working unchanged.
--
-- NOT VALID so it doesn't choke on existing rows filed under the old
-- month-based pricing — it only applies going forward.

do $$
declare
  con record;
begin
  for con in
    select conname from pg_constraint
    where conrelid = 'applications'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%coverage_months%'
  loop
    execute format('alter table applications drop constraint %I', con.conname);
  end loop;

  for con in
    select conname from pg_constraint
    where conrelid = 'renewals'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%coverage_months%'
  loop
    execute format('alter table renewals drop constraint %I', con.conname);
  end loop;
end $$;

alter table applications add constraint applications_coverage_months_check
  check (coverage_months between 12 and 60 and coverage_months % 12 = 0) not valid;

alter table renewals add constraint renewals_coverage_months_check
  check (coverage_months between 12 and 60 and coverage_months % 12 = 0) not valid;
