export type LoanType = "home_loan" | "emi";
export type LoanPaymentCycle = "1_month" | "3_months" | "6_months" | "12_months";
export type LoanStatus = "active" | "paused" | "closed";

export interface LoanEmi {
  loan_id: string;
  user_generated_id: string;
  loan_name: string;
  loan_type: LoanType;
  lender_name?: string;
  final_amount: number;
  emi_amount: number;
  total_paid_amount: number;
  payment_cycle: LoanPaymentCycle;
  start_date: string;
  due_day: number;
  next_due_date: string;
  status: LoanStatus;
  created_at: string;
  updated_at: string;
}

export interface LoanPayment {
  payment_id: string;
  loan_id: string;
  user_generated_id: string;
  amount_paid: number;
  paid_date: string;
  created_at: string;
}

export interface LoanSummary {
  total_loans: number;
  active_loans: number;
  total_final_amount: number;
  total_paid_all_loans: number;
  total_remaining_amount: number;
  monthly_emi_total: number;
}

export interface LoanListResponse {
  loans: LoanEmi[];
  summary: LoanSummary;
}

export interface CreateLoanPayload {
  loan_name: string;
  loan_type: LoanType;
  lender_name?: string;
  final_amount: number;
  emi_amount: number;
  payment_cycle?: LoanPaymentCycle;
  start_date: string;
  due_day: number;
  status?: LoanStatus;
}

export interface UpdateLoanPayload {
  loan_name?: string;
  loan_type?: LoanType;
  lender_name?: string;
  final_amount?: number;
  emi_amount?: number;
  payment_cycle?: LoanPaymentCycle;
  start_date?: string;
  due_day?: number;
  next_due_date?: string;
  status?: LoanStatus;
}
