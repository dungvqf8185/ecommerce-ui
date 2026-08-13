import { sessionStore } from "../app/store";
import type { AuthResponse, LoginInput, RegisterInput } from "../shared/types/api.types";
import { apiClient } from "./http";

export const authApi = {
  async login(input: LoginInput): Promise<AuthResponse> {
    const response = await apiClient.request<AuthResponse>("/auth/login", {
      method: "POST",
      body: input
    });
    sessionStore.setSession(response);
    return response;
  },

  async register(input: RegisterInput): Promise<AuthResponse> {
    const response = await apiClient.request<AuthResponse>("/auth/register", {
      method: "POST",
      body: input
    });
    sessionStore.setSession(response);
    return response;
  },

  async logout(): Promise<void> {
    const session = sessionStore.getSession();

    try {
      if (session) {
        await apiClient.request<void>("/auth/logout", {
          method: "POST",
          body: { refreshToken: session.refreshToken }
        });
      }
    } finally {
      sessionStore.clearSession();
    }
  }
};
