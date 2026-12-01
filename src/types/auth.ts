import { User } from "./user";

export interface LoginPayload {
  email?: string;
  user_id?: string;
  password: string;
}

export interface LoginResponseData {
  token: string;
  expiresIn: string;
  user: User;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data: T;
}
