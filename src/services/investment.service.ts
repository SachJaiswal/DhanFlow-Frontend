import apiClient from "@/lib/api-client";
import { ApiResponse } from "@/types/auth";
import {
  CreateInvestmentPayload,
  InvestmentListResponse,
  MiscInvestment,
  MiscInvestmentPayment,
  UpdateInvestmentPayload,
} from "@/types/investment";

export const investmentService = {
  async getInvestments(): Promise<InvestmentListResponse> {
    const { data } = await apiClient.get<ApiResponse<InvestmentListResponse>>(
      "/investments",
    );
    return data.data;
  },

  async getInvestmentById(
    investmentId: string,
  ): Promise<{
    investment: MiscInvestment;
    payments: MiscInvestmentPayment[];
  }> {
    const { data } = await apiClient.get<
      ApiResponse<{
        investment: MiscInvestment;
        payments: MiscInvestmentPayment[];
      }>
    >(`/investments/${encodeURIComponent(investmentId)}`);
    return data.data;
  },

  async addInvestment(
    payload: CreateInvestmentPayload,
  ): Promise<MiscInvestment> {
    const { data } = await apiClient.post<ApiResponse<MiscInvestment>>(
      "/investments",
      payload,
    );
    return data.data;
  },

  async updateInvestment(
    investmentId: string,
    payload: UpdateInvestmentPayload,
  ): Promise<MiscInvestment> {
    const { data } = await apiClient.put<ApiResponse<MiscInvestment>>(
      `/investments/${encodeURIComponent(investmentId)}`,
      payload,
    );
    return data.data;
  },

  async payInvestment(
    investmentId: string,
    payload?: { amount_paid?: number; paid_date?: string },
  ): Promise<{
    investment: MiscInvestment;
    payment: MiscInvestmentPayment;
  }> {
    const { data } = await apiClient.post<
      ApiResponse<{
        investment: MiscInvestment;
        payment: MiscInvestmentPayment;
      }>
    >(`/investments/${encodeURIComponent(investmentId)}/pay`, payload || {});
    return data.data;
  },

  async deleteInvestment(investmentId: string): Promise<void> {
    await apiClient.delete<ApiResponse<null>>(
      `/investments/${encodeURIComponent(investmentId)}`,
    );
  },
};
