export type LicPaymentCycle = "1_month" | "3_months" | "6_months" | "12_months";
export type LicStatus = "active" | "paused" | "closed";

export interface LicPolicy {
  lic_id: string;
  user_generated_id: string;
  policy_name: string;
  policy_number?: string;
  policy_amount: number;
  amount: number;
  total_paid_amount: number;
  payment_cycle: LicPaymentCycle;
  start_date: string;
  due_day: number;
  next_due_date: string;
  status: LicStatus;
  created_at: string;
  updated_at: string;
}

export interface LicPayment {
  payment_id: string;
  lic_id: string;
  user_generated_id: string;
  amount_paid: number;
  paid_date: string;
  created_at: string;
}

export interface LicSummary {
  total_policies: number;
  active_policies: number;
  total_policy_amount: number;
  total_paid_all_policies: number;
}

export interface LicListResponse {
  policies: LicPolicy[];
  summary: LicSummary;
}

export interface CreateLicPayload {
  policy_name: string;
  policy_number?: string;
  policy_amount: number;
  amount: number;
  payment_cycle: LicPaymentCycle;
  start_date: string;
  due_day: number;
  status?: LicStatus;
}

export interface UpdateLicPayload {
  policy_name?: string;
  policy_number?: string;
  policy_amount?: number;
  amount?: number;
  payment_cycle?: LicPaymentCycle;
  start_date?: string;
  due_day?: number;
  next_due_date?: string;
  status?: LicStatus;
}
