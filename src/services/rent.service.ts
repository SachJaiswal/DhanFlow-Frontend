import apiClient from "@/lib/api-client";
import { ApiResponse } from "@/types/auth";
import {
  CreateRentPropertyPayload,
  RentListResponse,
  RentPayment,
  RentProperty,
  UpdateRentPropertyPayload,
} from "@/types/rent";

export const rentService = {
  async getProperties(): Promise<RentListResponse> {
    const { data } = await apiClient.get<ApiResponse<RentListResponse>>("/rent");
    return data.data;
  },

  async getPropertyById(
    propertyId: string,
  ): Promise<{ property: RentProperty; payments: RentPayment[] }> {
    const { data } = await apiClient.get<
      ApiResponse<{ property: RentProperty; payments: RentPayment[] }>
    >(`/rent/${encodeURIComponent(propertyId)}`);
    return data.data;
  },

  async addProperty(
    payload: CreateRentPropertyPayload,
  ): Promise<RentProperty> {
    const { data } = await apiClient.post<ApiResponse<RentProperty>>(
      "/rent",
      payload,
    );
    return data.data;
  },

  async updateProperty(
    propertyId: string,
    payload: UpdateRentPropertyPayload,
  ): Promise<RentProperty> {
    const { data } = await apiClient.put<ApiResponse<RentProperty>>(
      `/rent/${encodeURIComponent(propertyId)}`,
      payload,
    );
    return data.data;
  },

  async collectRent(
    propertyId: string,
    payload?: { amount_received?: number; received_date?: string },
  ): Promise<{ property: RentProperty; payment: RentPayment }> {
    const { data } = await apiClient.post<
      ApiResponse<{ property: RentProperty; payment: RentPayment }>
    >(`/rent/${encodeURIComponent(propertyId)}/collect`, payload || {});
    return data.data;
  },

  async deleteProperty(propertyId: string): Promise<void> {
    await apiClient.delete<ApiResponse<null>>(
      `/rent/${encodeURIComponent(propertyId)}`,
    );
  },
};
