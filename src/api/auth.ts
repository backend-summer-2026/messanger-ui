import { apiRequest } from "./client";

export type User = {
  id: number;
  username: string;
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
