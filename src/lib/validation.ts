import { z } from "zod";

const optText = z.string().trim().max(200).optional().nullable().transform((v) => (v ? v : null));
const optTime = z
  .string().trim().optional().nullable()
  .refine((v) => !v || /^([01]\d|2[0-3]):[0-5]\d$/.test(v), "Jam tidak valid (HH:MM)")
  .transform((v) => (v ? v : null));
const optKm = z
  .union([z.number(), z.string(), z.null(), z.undefined()])
  .transform((v) => (v === "" || v === null || v === undefined ? null : Number(v)))
  .refine((v) => v === null || (Number.isInteger(v) && v >= 0 && v <= 99999999), "KM harus bilangan bulat ≥ 0");
const cost = z
  .union([z.number(), z.string(), z.null(), z.undefined()])
  .transform((v) => (v === "" || v === null || v === undefined ? 0 : Number(v)))
  .refine((v) => Number.isFinite(v) && Number.isInteger(v) && v >= 0 && v <= 999999999999, "Biaya harus ≥ 0");

export const transactionSchema = z
  .object({
    transaction_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal wajib diisi").refine((d) => !isNaN(Date.parse(d)), "Tanggal tidak valid"),
    business_unit_id: z.string().uuid("Pilih PT / Business Unit"),
    driver_id: z.string().uuid("Pilih driver"),
    requester: optText,
    plate_number: z.string().trim().min(1, "No. Pol wajib diisi").max(20).transform((v) => v.toUpperCase()),
    departure_time: optTime,
    return_time: optTime,
    fuel_departure: optText,
    fuel_return: optText,
    km_departure: optKm,
    km_return: optKm,
    destination_purpose: z.string().trim().min(1, "Tujuan & keperluan wajib diisi").max(500),
    fuel_cost: cost,
    toll_cost: cost,
    meal_cost: cost,
    parking_cost: cost,
    other_cost: cost,
  })
  .superRefine((v, ctx) => {
    if (v.km_departure !== null && v.km_return !== null && v.km_return < v.km_departure) {
      ctx.addIssue({ code: "custom", path: ["km_return"], message: "KM kembali tidak boleh lebih kecil dari KM berangkat" });
    }
  });

export type TransactionInput = z.input<typeof transactionSchema>;
export type TransactionData = z.output<typeof transactionSchema>;

export const driverSchema = z.object({
  driver_code: z.string().trim().min(1, "Kode wajib diisi").max(30),
  driver_name: z.string().trim().min(1, "Nama wajib diisi").max(120),
});

export const buSchema = z.object({
  code: z.string().trim().min(1, "Kode wajib diisi").max(30),
  name: z.string().trim().min(1, "Nama PT wajib diisi").max(160),
});

export const userCreateSchema = z.object({
  email: z.string().trim().email("Email tidak valid"),
  password: z.string().min(8, "Kata sandi minimal 8 karakter"),
  full_name: z.string().trim().min(1, "Nama wajib diisi").max(120),
  role: z.enum(["super_admin", "admin_ga", "viewer"]),
  can_export: z.boolean(),
  can_permanent_delete: z.boolean(),
});

export function zodFieldErrors(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of err.issues) {
    const k = String(i.path[0] ?? "_");
    if (!out[k]) out[k] = i.message;
  }
  return out;
}
