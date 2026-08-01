import { createContext, useContext, useState, type ReactNode } from "react";
import * as authApi from "../api/auth";

type AuthContextValue = {
  username: string | null;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string, confirm: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [username, setUsername] = useState<string | null>(() =>
    localStorage.getItem("username"),
  );

  async function login(username: string, password: string) {
    const { token } = await authApi.login(username, password);
    localStorage.setItem("token", token);
    localStorage.setItem("username", username);
    setUsername(username);
  }

  async function register(username: string, password: string, confirm: string) {
    await authApi.register(username, password, confirm);
    await login(username, password);
  }

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("username");
    setUsername(null);
  }

  return (
    <AuthContext.Provider
      value={{ username, isAuthenticated: username !== null, login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
