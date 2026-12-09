export type Role = "super_admin" | "admin_ga" | "viewer";
export type RowStatus = "active" | "inactive";

export interface Profile {
  id: string;
  full_name: string;
  role: Role;
  can_export: boolean;
  can_permanent_delete: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Driver {
  id: string;
  driver_code: string;
  driver_name: string;
  status: RowStatus;
  created_at: string;
  updated_at: string;
}

export interface BusinessUnit {
  id: string;
  code: string;
  name: string;
  status: RowStatus;
  created_at: string;
  updated_at: string;
}

export interface Transaction {
  id: string;
  transaction_date: string;
  business_unit_id: string;
  business_unit_code_snapshot: string;
  business_unit_name_snapshot: string;
  driver_id: string;
  driver_name_snapshot: string;
  requester: string | null;
  plate_number: string;
  departure_time: string | null;
  return_time: string | null;
  fuel_departure: string | null;
  fuel_return: string | null;
  km_departure: number | null;
  km_return: number | null;
  km_difference: number | null;
  destination_purpose: string;
  fuel_cost: number;
  toll_cost: number;
  meal_cost: number;
  parking_cost: number;
  other_cost: number;
  total_cost: number;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
}

export interface Summary {
  total_trips: number;
  total_km: number;
  total_cost: number;
  fuel: number;
  toll: number;
  meal: number;
  parking: number;
  other: number;
}

export type ActionResult<T = undefined> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };
