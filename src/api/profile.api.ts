import type { UpdateProfileInput, User } from "../shared/types/api.types";
import { apiClient } from "./http";

export const profileApi = {
  getMe(): Promise<User> {
    return apiClient.request<User>("/me", { auth: true });
  },

  updateMe(input: UpdateProfileInput): Promise<User> {
    return apiClient.request<User>("/me", {
      method: "PATCH",
      body: input,
      auth: true
    });
  }
};
