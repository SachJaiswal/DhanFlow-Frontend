export interface User {
  user_generated_id: string;
  name: string;
  email: string;
  phone_number: string;
  user_id: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface CreateUserPayload {
  name: string;
  email: string;
  phone_number: string;
  user_id: string;
  password: string;
  created_by: string;
}

export interface UpdateUserPayload {
  name?: string;
  email?: string;
  phone_number?: string;
  user_id?: string;
  password?: string;
  created_by?: string;
}
