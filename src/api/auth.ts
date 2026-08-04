import { apiRequest } from "./client";

export type User = {
  id: number;
  username: string;
  avatar: string | null;
};

export type Token = {
  token: string;
};

export function register(username: string, password: string, confirm: string) {
  return apiRequest<User>("/auth/register", {
    method: "POST",
    body: { username, password, confirm },
  });
}

export function login(username: string, password: string) {
  return apiRequest<Token>("/auth/login", {
    method: "POST",
    body: { username, password },
  });
}

export function getMe() {
  return apiRequest<User>("/auth/users/me", { auth: true });
}

export function uploadAvatar(file: File) {
  const body = new FormData();
  body.append("avatar", file);

  return apiRequest<User>("/auth/users/upload-avatar", {
    method: "POST",
    body,
    auth: true,
  });
}
