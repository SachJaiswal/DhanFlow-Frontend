import apiClient from "@/lib/api-client";
import { ApiResponse } from "@/types/auth";
import { CreateUserPayload, UpdateUserPayload, User } from "@/types/user";

export const userService = {
  async getUsers(): Promise<User[]> {
    const { data } = await apiClient.get<ApiResponse<User[]>>("/get-users");
    return data.data;
  },

  async getUserById(userGeneratedId: string): Promise<User> {
    const { data } = await apiClient.get<ApiResponse<User>>(
      `/get-user-by-id/${encodeURIComponent(userGeneratedId)}`,
    );
    return data.data;
  },

  async addUser(payload: CreateUserPayload): Promise<User> {
    const { data } = await apiClient.post<ApiResponse<User>>(
      "/add-user",
      payload,
    );
    return data.data;
  },

  async updateUser(
    userGeneratedId: string,
    payload: UpdateUserPayload,
  ): Promise<User> {
    const { data } = await apiClient.put<ApiResponse<User>>(
      `/update-user/${encodeURIComponent(userGeneratedId)}`,
      payload,
    );
    return data.data;
  },

  async deleteUser(userGeneratedId: string): Promise<void> {
    await apiClient.delete<ApiResponse<null>>(
      `/delete-user/${encodeURIComponent(userGeneratedId)}`,
    );
  },
};
