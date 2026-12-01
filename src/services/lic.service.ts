import apiClient from "@/lib/api-client";
import { ApiResponse } from "@/types/auth";
import {
  CreateLicPayload,
  LicListResponse,
  LicPayment,
  LicPolicy,
  UpdateLicPayload,
} from "@/types/lic";

export const licService = {
  async getPolicies(): Promise<LicListResponse> {
    const { data } = await apiClient.get<ApiResponse<LicListResponse>>("/lic");
    return data.data;
  },

  async getPolicyById(
    licId: string,
  ): Promise<{ policy: LicPolicy; payments: LicPayment[] }> {
    const { data } = await apiClient.get<
      ApiResponse<{ policy: LicPolicy; payments: LicPayment[] }>
    >(`/lic/${encodeURIComponent(licId)}`);
    return data.data;
  },

  async addPolicy(payload: CreateLicPayload): Promise<LicPolicy> {
    const { data } = await apiClient.post<ApiResponse<LicPolicy>>(
      "/lic",
      payload,
    );
    return data.data;
  },

  async updatePolicy(
    licId: string,
    payload: UpdateLicPayload,
  ): Promise<LicPolicy> {
    const { data } = await apiClient.put<ApiResponse<LicPolicy>>(
      `/lic/${encodeURIComponent(licId)}`,
      payload,
    );
    return data.data;
  },

  async payPolicy(
    licId: string,
    payload?: { amount_paid?: number; paid_date?: string },
  ): Promise<{ policy: LicPolicy; payment: LicPayment }> {
    const { data } = await apiClient.post<
      ApiResponse<{ policy: LicPolicy; payment: LicPayment }>
    >(`/lic/${encodeURIComponent(licId)}/pay`, payload || {});
    return data.data;
  },

  async deletePolicy(licId: string): Promise<void> {
    await apiClient.delete<ApiResponse<null>>(
      `/lic/${encodeURIComponent(licId)}`,
    );
  },
};
