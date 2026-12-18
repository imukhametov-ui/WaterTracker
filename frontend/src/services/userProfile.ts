import { api } from "./api";
import type { User } from "../redux/auth/slice";

export interface UpdateProfileInput {
  name?: string;
  email?: string;
  gender?: "male" | "female";
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface UpdateDailyNormInput {
  dailyNorm: number;
  gender?: "male" | "female";
  weight?: number;
  activity?: number;
}

interface ProfileResponse {
  user: User;
}

interface UpdateProfileResponse {
  message: string;
  user: User;
}

interface MessageResponse {
  message: string;
}

export const userProfileApi = {
  getProfile: () =>
    api.get<ProfileResponse>("/api/users/profile"),

  updateProfile: (data: UpdateProfileInput) =>
    api.patch<UpdateProfileResponse>(
      "/api/users/profile",
      data
    ),

  changePassword: (data: ChangePasswordInput) =>
    api.patch<MessageResponse>(
      "/api/users/password",
      data
    ),

  uploadAvatar: (file: File) => {
    const formData = new FormData();

    formData.append("avatar", file);

    return api.patch<UpdateProfileResponse>(
      "/api/users/avatar",
      formData
    );
  },

  updateDailyNorm: (data: UpdateDailyNormInput) =>
    api.patch<UpdateProfileResponse>(
      "/api/users/daily-norm",
      data
    ),
};