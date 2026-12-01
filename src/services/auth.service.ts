import apiClient, { TOKEN_STORAGE_KEY } from "@/lib/api-client";
import { ApiResponse, LoginPayload, LoginResponseData } from "@/types/auth";
import { User } from "@/types/user";

export const authService = {
  async login(payload: LoginPayload): Promise<LoginResponseData> {
    const { data } = await apiClient.post<ApiResponse<LoginResponseData>>(
      "/auth/login",
      payload,
    );
    if (typeof window !== "undefined" && data.data?.token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, data.data.token);
    }
    return data.data;
  },

  async logout(): Promise<void> {
    try {
      await apiClient.post<ApiResponse<null>>("/auth/logout");
    } finally {
      if (typeof window !== "undefined") {
        window.localStorage.removeItem(TOKEN_STORAGE_KEY);
      }
    }
  },

  async me(): Promise<User> {
    const { data } = await apiClient.get<ApiResponse<User>>("/auth/me");
    return data.data;
  },
};
