-- =====================================================================
-- Migration 0002 - fungsi agregasi (SECURITY INVOKER -> RLS tetap berlaku)
-- Semua angka ringkasan & grafik dihitung di database, bukan di browser.
-- =====================================================================

create or replace function public.transaction_summary(
  p_from   date default null,
  p_to     date default null,
  p_driver uuid default null,
  p_bu     uuid default null,
  p_search text default null
) returns table (
  total_trips bigint, total_km bigint, total_cost numeric,
  fuel numeric, toll numeric, meal numeric, parking numeric, other numeric
)
language sql stable security invoker set search_path = public as $$
  with q as (
    select case when coalesce(btrim(p_search),'') = '' then null
           else '%' || replace(replace(replace(btrim(p_search),'\','\\'),'%','\%'),'_','\_') || '%' end as pat
  )
  select count(*)::bigint,
         coalesce(sum(t.km_difference),0)::bigint,
         coalesce(sum(t.total_cost),0),
         coalesce(sum(t.fuel_cost),0),
         coalesce(sum(t.toll_cost),0),
         coalesce(sum(t.meal_cost),0),
         coalesce(sum(t.parking_cost),0),
         coalesce(sum(t.other_cost),0)
    from public.vehicle_transactions t, q
   where (p_from   is null or t.transaction_date >= p_from)
     and (p_to     is null or t.transaction_date <= p_to)
     and (p_driver is null or t.driver_id = p_driver)
     and (p_bu     is null or t.business_unit_id = p_bu)
     and (q.pat is null
          or t.driver_name_snapshot        ilike q.pat
          or t.business_unit_name_snapshot ilike q.pat
          or coalesce(t.requester,'')      ilike q.pat
          or t.plate_number                ilike q.pat
          or t.destination_purpose         ilike q.pat)
$$;

create or replace function public.dashboard_charts(
  p_from date default null,
  p_to   date default null
) returns jsonb
language sql stable security invoker set search_path = public as $$
  select jsonb_build_object(
    'monthly', coalesce((
      select jsonb_agg(m order by m.bulan) from (
        select to_char(transaction_date,'YYYY-MM') as bulan,
               count(*)::int as trips, coalesce(sum(total_cost),0) as cost
          from public.vehicle_transactions
         where (p_from is null or transaction_date >= p_from)
           and (p_to   is null or transaction_date <= p_to)
         group by 1) m), '[]'::jsonb),
    'by_driver', coalesce((
      select jsonb_agg(d) from (
        select driver_name_snapshot as name, count(*)::int as trips,
               coalesce(sum(km_difference),0)::bigint as km
          from public.vehicle_transactions
         where (p_from is null or transaction_date >= p_from)
           and (p_to   is null or transaction_date <= p_to)
         group by 1 order by count(*) desc, 1 limit 10) d), '[]'::jsonb),
    'by_bu', coalesce((
      select jsonb_agg(b) from (
        select business_unit_name_snapshot as name, count(*)::int as trips,
               coalesce(sum(total_cost),0) as cost
          from public.vehicle_transactions
         where (p_from is null or transaction_date >= p_from)
           and (p_to   is null or transaction_date <= p_to)
         group by 1 order by count(*) desc, 1 limit 10) b), '[]'::jsonb)
  )
$$;

grant execute on function public.transaction_summary(date,date,uuid,uuid,text) to authenticated;
grant execute on function public.dashboard_charts(date,date) to authenticated;
grant execute on function public.bulk_delete_transactions(uuid[],uuid,uuid,date,date,boolean) to authenticated;

-- Pengguna biasa hanya boleh mengganti NAMA tampilannya sendiri (bukan role/izin).
-- profiles_update RLS hanya untuk Super Admin, jadi disediakan fungsi sempit ini.
create or replace function public.update_own_full_name(p_name text) returns void
language sql security definer set search_path = public as $$
  update public.profiles set full_name = btrim(p_name)
   where id = auth.uid() and is_active and length(btrim(p_name)) between 1 and 120
$$;
revoke all on function public.update_own_full_name(text) from public, anon;
grant execute on function public.update_own_full_name(text) to authenticated;
