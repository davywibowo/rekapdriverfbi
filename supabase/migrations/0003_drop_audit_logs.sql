-- Migration 0003 - hapus audit log (hemat penyimpanan database).
-- Jalankan HANYA bila 0001_init.sql versi lama (dengan audit) sudah pernah dijalankan.
-- Aman dijalankan berulang.

drop trigger if exists trg_audit_vt      on public.vehicle_transactions;
drop trigger if exists trg_audit_drivers on public.drivers;
drop trigger if exists trg_audit_bu      on public.business_units;
drop function if exists public.audit_row();
drop function if exists public.write_audit(text, text, text);
drop table    if exists public.audit_logs;

create or replace function public.bulk_delete_transactions(
  p_ids         uuid[]  default null,
  p_driver_id   uuid    default null,
  p_bu_id       uuid    default null,
  p_date_from   date    default null,
  p_date_to     date    default null,
  p_delete_all  boolean default false
) returns integer
language plpgsql security invoker set search_path = public as $$
declare v_count integer;
begin
  if not public.can_do_permanent_delete() then
    raise exception 'Anda tidak memiliki izin penghapusan permanen' using errcode = '42501';
  end if;

  if not p_delete_all
     and p_ids is null and p_driver_id is null and p_bu_id is null
     and p_date_from is null and p_date_to is null then
    raise exception 'Tentukan minimal satu kriteria penghapusan' using errcode = '22023';
  end if;

  delete from public.vehicle_transactions t
   where (p_ids       is null or t.id = any(p_ids))
     and (p_driver_id is null or t.driver_id = p_driver_id)
     and (p_bu_id     is null or t.business_unit_id = p_bu_id)
     and (p_date_from is null or t.transaction_date >= p_date_from)
     and (p_date_to   is null or t.transaction_date <= p_date_to);

  get diagnostics v_count = row_count;
  return v_count;
end $$;
