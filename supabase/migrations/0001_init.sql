-- =====================================================================
-- Sistem Rekapan Pemakaian Kendaraan Operasional (General Affair)
-- Migration 0001 - schema, constraint, trigger, RLS
-- Disesuaikan dengan contoh.xlsx (sheet "JANU'25")
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- ENUM ----------------------------------------------------
create type public.app_role   as enum ('super_admin', 'admin_ga', 'viewer');
create type public.row_status as enum ('active', 'inactive');

-- ---------- PROFILES ------------------------------------------------
create table public.profiles (
  id                    uuid primary key references auth.users(id) on delete cascade,
  full_name             text not null default '',
  role                  public.app_role not null default 'viewer',
  can_export            boolean not null default false,
  can_permanent_delete  boolean not null default false,
  is_active             boolean not null default true,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

-- Profil dibuat otomatis saat user Supabase Auth dibuat (role default: viewer)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1)));
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- HELPER FUNCTIONS (dipakai RLS) --------------------------
create or replace function public.current_app_role() returns public.app_role
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() and is_active
$$;

create or replace function public.is_super_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.current_app_role() = 'super_admin', false)
$$;

create or replace function public.can_manage_data() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.current_app_role() in ('super_admin','admin_ga'), false)
$$;

create or replace function public.can_do_export() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select role = 'super_admin' or role = 'admin_ga' or can_export
       from public.profiles where id = auth.uid() and is_active), false)
$$;

create or replace function public.can_do_permanent_delete() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select role = 'super_admin' or (role = 'admin_ga' and can_permanent_delete)
       from public.profiles where id = auth.uid() and is_active), false)
$$;

-- ---------- UPDATED_AT ----------------------------------------------
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

-- ---------- MASTER: DRIVERS -----------------------------------------
create table public.drivers (
  id           uuid primary key default gen_random_uuid(),
  driver_code  text not null,
  driver_name  text not null,
  status       public.row_status not null default 'active',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint drivers_code_unique unique (driver_code),
  constraint drivers_name_not_blank check (length(btrim(driver_name)) > 0)
);

-- ---------- MASTER: BUSINESS UNITS (kolom "PT" di Excel) ------------
create table public.business_units (
  id          uuid primary key default gen_random_uuid(),
  code        text not null,          -- contoh di Excel: FBI
  name        text not null,
  status      public.row_status not null default 'active',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint business_units_code_unique unique (code),
  constraint business_units_name_not_blank check (length(btrim(name)) > 0)
);

create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger trg_drivers_updated before update on public.drivers
  for each row execute function public.set_updated_at();
create trigger trg_bu_updated before update on public.business_units
  for each row execute function public.set_updated_at();

-- ---------- TRANSAKSI -----------------------------------------------
-- Catatan hasil analisis contoh.xlsx:
--  * PEMESAN, jam, bensin, KM boleh kosong pada baris Excel (mis. baris 7)
--    -> kolom tersebut NULLABLE; validasi KM hanya berlaku bila keduanya terisi.
--  * Jam di Excel berupa teks ("12'00") -> disimpan sebagai TIME, diformat ulang saat export.
--  * Bensin di Excel berupa teks indikator ("8 bar"), BUKAN angka -> disimpan sebagai TEXT.
--  * Biaya kosong = 0 (NOT NULL DEFAULT 0).
create table public.vehicle_transactions (
  id                          uuid primary key default gen_random_uuid(),
  transaction_date            date not null,
  business_unit_id            uuid not null references public.business_units(id) on delete restrict,
  business_unit_code_snapshot text not null,   -- kolom "PT" di Excel berisi kode (mis. FBI)
  business_unit_name_snapshot text not null,
  driver_id                   uuid not null references public.drivers(id) on delete restrict,
  driver_name_snapshot        text not null,
  requester                   text,
  plate_number                text not null,
  departure_time              time,
  return_time                 time,
  fuel_departure              text,
  fuel_return                 text,
  km_departure                integer,
  km_return                   integer,
  km_difference               integer,           -- diisi trigger, tidak bisa diisi manual
  destination_purpose         text not null,
  fuel_cost                   numeric(14,0) not null default 0,
  toll_cost                   numeric(14,0) not null default 0,
  meal_cost                   numeric(14,0) not null default 0,
  parking_cost                numeric(14,0) not null default 0,
  other_cost                  numeric(14,0) not null default 0,
  total_cost                  numeric(15,0) generated always as
                                (fuel_cost + toll_cost + meal_cost + parking_cost + other_cost) stored,
  created_at                  timestamptz not null default now(),
  updated_at                  timestamptz not null default now(),
  created_by                  uuid references auth.users(id) on delete set null,
  updated_by                  uuid references auth.users(id) on delete set null,

  constraint vt_km_non_negative  check (coalesce(km_departure,0) >= 0 and coalesce(km_return,0) >= 0),
  constraint vt_km_order         check (km_departure is null or km_return is null or km_return >= km_departure),
  constraint vt_km_diff_consistent check (
    km_difference is not distinct from
      case when km_departure is not null and km_return is not null
           then km_return - km_departure end),
  constraint vt_costs_non_negative check (
    fuel_cost >= 0 and toll_cost >= 0 and meal_cost >= 0 and parking_cost >= 0 and other_cost >= 0),
  constraint vt_plate_not_blank   check (length(btrim(plate_number)) > 0),
  constraint vt_purpose_not_blank check (length(btrim(destination_purpose)) > 0)
);

create index idx_vt_date          on public.vehicle_transactions (transaction_date desc);
create index idx_vt_driver        on public.vehicle_transactions (driver_id);
create index idx_vt_business_unit on public.vehicle_transactions (business_unit_id);
create index idx_vt_plate         on public.vehicle_transactions (plate_number);

-- BEFORE INSERT/UPDATE: hitung selisih KM, snapshot nama, audit field.
-- Nilai km_difference dari klien SELALU ditimpa.
create or replace function public.vt_before_write() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_driver public.drivers; v_bu public.business_units;
begin
  -- selisih KM
  if new.km_departure is not null and new.km_return is not null then
    new.km_difference := new.km_return - new.km_departure;
  else
    new.km_difference := null;
  end if;

  -- snapshot + cek master aktif (hanya saat insert atau master diganti)
  if tg_op = 'INSERT' or new.driver_id is distinct from old.driver_id then
    select * into v_driver from public.drivers where id = new.driver_id;
    if v_driver.status <> 'active' then
      raise exception 'Driver "%" nonaktif dan tidak dapat dipakai pada transaksi baru', v_driver.driver_name
        using errcode = '23514';
    end if;
    new.driver_name_snapshot := v_driver.driver_name;
  elsif tg_op = 'UPDATE' then
    new.driver_name_snapshot := old.driver_name_snapshot;
  end if;

  if tg_op = 'INSERT' or new.business_unit_id is distinct from old.business_unit_id then
    select * into v_bu from public.business_units where id = new.business_unit_id;
    if v_bu.status <> 'active' then
      raise exception 'Business Unit "%" nonaktif dan tidak dapat dipakai pada transaksi baru', v_bu.name
        using errcode = '23514';
    end if;
    new.business_unit_name_snapshot := v_bu.name;
    new.business_unit_code_snapshot := v_bu.code;
  elsif tg_op = 'UPDATE' then
    new.business_unit_name_snapshot := old.business_unit_name_snapshot;
    new.business_unit_code_snapshot := old.business_unit_code_snapshot;
  end if;

  -- audit field
  if tg_op = 'INSERT' then
    new.created_by := auth.uid();
    new.updated_by := auth.uid();
  else
    new.created_by := old.created_by;
    new.created_at := old.created_at;
    new.updated_by := auth.uid();
    new.updated_at := now();
  end if;
  return new;
end $$;

create trigger trg_vt_before_write
  before insert or update on public.vehicle_transactions
  for each row execute function public.vt_before_write();

-- ---------- RPC: PERMANENT DELETE (satu transaksi, atomik) ----------
-- SECURITY INVOKER -> RLS tetap berlaku. Wajib minimal satu kriteria,
-- atau p_delete_all = true secara eksplisit. Mengembalikan jumlah baris terhapus.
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

-- ---------- RLS ------------------------------------------------------
alter table public.profiles             enable row level security;
alter table public.drivers              enable row level security;
alter table public.business_units       enable row level security;
alter table public.vehicle_transactions enable row level security;

-- profiles: baca milik sendiri, atau semua bila Super Admin/Admin GA (untuk menampilkan nama pembuat); ubah hanya super admin
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.can_manage_data());
create policy profiles_update on public.profiles for update to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());
create policy profiles_delete on public.profiles for delete to authenticated
  using (public.is_super_admin() and id <> auth.uid());

-- master data: semua user aktif boleh baca; Super Admin & Admin GA boleh kelola
create policy drivers_select on public.drivers for select to authenticated
  using (public.current_app_role() is not null);
create policy drivers_write on public.drivers for all to authenticated
  using (public.can_manage_data()) with check (public.can_manage_data());

create policy bu_select on public.business_units for select to authenticated
  using (public.current_app_role() is not null);
create policy bu_write on public.business_units for all to authenticated
  using (public.can_manage_data()) with check (public.can_manage_data());

-- transaksi
create policy vt_select on public.vehicle_transactions for select to authenticated
  using (public.current_app_role() is not null);
create policy vt_insert on public.vehicle_transactions for insert to authenticated
  with check (public.can_manage_data());
create policy vt_update on public.vehicle_transactions for update to authenticated
  using (public.can_manage_data()) with check (public.can_manage_data());
-- DELETE permanen hanya Super Admin atau Admin GA yang diberi izin khusus
create policy vt_delete on public.vehicle_transactions for delete to authenticated
  using (public.can_do_permanent_delete());

-- Cabut akses langsung ke fungsi yang tidak boleh dipanggil klien
revoke all on function public.vt_before_write() from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;

-- ---------- BOOTSTRAP SUPER ADMIN -----------------------------------
-- Setelah mendaftarkan user pertama lewat Supabase Auth, jalankan manual:
--   update public.profiles set role = 'super_admin', can_export = true,
--          can_permanent_delete = true where id = '<UUID_USER>';
