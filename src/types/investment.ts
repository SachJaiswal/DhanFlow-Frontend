export type InvestmentStatus = "active" | "paused" | "closed";

export interface MiscInvestment {
  investment_id: string;
  user_generated_id: string;
  investment_name: string;
  total_amount: number;
  monthly_amount: number;
  start_date: string;
  due_day: number;
  next_due_date: string;
  status: InvestmentStatus;
  created_at: string;
  updated_at: string;
}

export interface MiscInvestmentPayment {
  payment_id: string;
  investment_id: string;
  user_generated_id: string;
  amount_paid: number;
  paid_date: string;
  created_at: string;
}

export interface InvestmentSummary {
  total_investments: number;
  active_investments: number;
  total_invested_amount: number;
  monthly_investment_total: number;
}

export interface InvestmentListResponse {
  investments: MiscInvestment[];
  summary: InvestmentSummary;
}

export interface CreateInvestmentPayload {
  investment_name: string;
  total_amount?: number;
  monthly_amount: number;
  start_date: string;
  due_day: number;
  status?: InvestmentStatus;
}

export interface UpdateInvestmentPayload {
  investment_name?: string;
  total_amount?: number;
  monthly_amount?: number;
  start_date?: string;
  due_day?: number;
  next_due_date?: string;
  status?: InvestmentStatus;
}
