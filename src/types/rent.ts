export type RentPropertyStatus = "active" | "vacant" | "closed";

export interface RentProperty {
  property_id: string;
  user_generated_id: string;
  property_name: string;
  tenant_name: string;
  tenant_phone: string;
  rent_amount: number;
  deposit_collected: number;
  agreement_months: number;
  start_date: string;
  agreement_end_date: string;
  due_day: number;
  next_due_date: string;
  total_received_amount: number;
  status: RentPropertyStatus;
  created_at: string;
  updated_at: string;
}

export interface RentPayment {
  payment_id: string;
  property_id: string;
  user_generated_id: string;
  amount_received: number;
  received_date: string;
  created_at: string;
}

export interface RentSummary {
  total_properties: number;
  active_properties: number;
  monthly_expected_rent: number;
  total_deposit_collected: number;
  total_received_all_properties: number;
}

export interface RentListResponse {
  properties: RentProperty[];
  summary: RentSummary;
}

export interface CreateRentPropertyPayload {
  property_name: string;
  tenant_name: string;
  tenant_phone: string;
  rent_amount: number;
  deposit_collected: number;
  agreement_months: number;
  start_date: string;
  due_day: number;
  status?: RentPropertyStatus;
}

export interface UpdateRentPropertyPayload {
  property_name?: string;
  tenant_name?: string;
  tenant_phone?: string;
  rent_amount?: number;
  deposit_collected?: number;
  agreement_months?: number;
  start_date?: string;
  due_day?: number;
  next_due_date?: string;
  status?: RentPropertyStatus;
}
