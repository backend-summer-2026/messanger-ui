import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import * as authApi from "../api/auth";
import { ApiError } from "../api/client";

type AuthContextValue = {
  username: string | null;
  userId: number | null;
  avatar: string | null;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string, confirm: string) => Promise<void>;
  logout: () => void;
  setAvatar: (avatar: string | null) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [username, setUsername] = useState<string | null>(() =>
    localStorage.getItem("username"),
  );
  const [userId, setUserId] = useState<number | null>(null);
  const [avatar, setAvatar] = useState<string | null>(null);

  const logout = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("username");
    setUsername(null);
    setUserId(null);
    setAvatar(null);
  }, []);

  // /auth/users/me haqiqiy id va avatarni beradi — login'da yozilgan
  // username'ga tayanish o'rniga shundan foydalanamiz.
  const loadMe = useCallback(async () => {
    if (!localStorage.getItem("token")) return;
    try {
      const me = await authApi.getMe();
      setUserId(me.id);
      setUsername(me.username);
      setAvatar(me.avatar);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) logout();
    }
  }, [logout]);

  useEffect(() => {
    loadMe();
  }, [loadMe]);

  async function login(username: string, password: string) {
    const { token } = await authApi.login(username, password);
    localStorage.setItem("token", token);
    localStorage.setItem("username", username);
    setUsername(username);
    await loadMe();
  }

  async function register(username: string, password: string, confirm: string) {
    await authApi.register(username, password, confirm);
    await login(username, password);
  }

  return (
    <AuthContext.Provider
      value={{
        username,
        userId,
        avatar,
        isAuthenticated: username !== null,
        login,
        register,
        logout,
        setAvatar,
      }}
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
