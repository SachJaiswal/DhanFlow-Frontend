import apiClient from "@/lib/api-client";
import { ApiResponse } from "@/types/auth";
import {
  CreateLoanPayload,
  LoanEmi,
  LoanListResponse,
  LoanPayment,
  UpdateLoanPayload,
} from "@/types/loan";

export const loanService = {
  async getLoans(): Promise<LoanListResponse> {
    const { data } = await apiClient.get<ApiResponse<LoanListResponse>>("/loans");
    return data.data;
  },

  async getLoanById(
    loanId: string,
  ): Promise<{ loan: LoanEmi; payments: LoanPayment[] }> {
    const { data } = await apiClient.get<
      ApiResponse<{ loan: LoanEmi; payments: LoanPayment[] }>
    >(`/loans/${encodeURIComponent(loanId)}`);
    return data.data;
  },

  async addLoan(payload: CreateLoanPayload): Promise<LoanEmi> {
    const { data } = await apiClient.post<ApiResponse<LoanEmi>>(
      "/loans",
      payload,
    );
    return data.data;
  },

  async updateLoan(
    loanId: string,
    payload: UpdateLoanPayload,
  ): Promise<LoanEmi> {
    const { data } = await apiClient.put<ApiResponse<LoanEmi>>(
      `/loans/${encodeURIComponent(loanId)}`,
      payload,
    );
    return data.data;
  },

  async payLoan(
    loanId: string,
    payload?: { amount_paid?: number; paid_date?: string },
  ): Promise<{ loan: LoanEmi; payment: LoanPayment }> {
    const { data } = await apiClient.post<
      ApiResponse<{ loan: LoanEmi; payment: LoanPayment }>
    >(`/loans/${encodeURIComponent(loanId)}/pay`, payload || {});
    return data.data;
  },

  async deleteLoan(loanId: string): Promise<void> {
    await apiClient.delete<ApiResponse<null>>(
      `/loans/${encodeURIComponent(loanId)}`,
    );
  },
};
