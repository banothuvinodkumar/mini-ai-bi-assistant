"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { User, authApi, getStoredToken, setStoredToken, removeStoredToken } from "@/lib/api";

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const savedToken = getStoredToken();

    // Safety timeout to prevent infinite loading state on stalled requests
    const safetyTimer = setTimeout(() => {
      if (isMounted) {
        setIsLoading(false);
      }
    }, 10000);

    if (savedToken) {
      authApi.getMe()
        .then((currentUser) => {
          if (isMounted) {
            setToken(savedToken);
            setUser(currentUser);
            setIsLoading(false);
          }
        })
        .catch((error) => {
          console.error("Failed to authenticate with token:", error);
          removeStoredToken();
          if (isMounted) {
            setToken(null);
            setUser(null);
            setIsLoading(false);
          }
        })
        .finally(() => {
          clearTimeout(safetyTimer);
        });
    } else {
      queueMicrotask(() => {
        if (isMounted) {
          setIsLoading(false);
          clearTimeout(safetyTimer);
        }
      });
    }

    return () => {
      isMounted = false;
      clearTimeout(safetyTimer);
    };
  }, []);

  const login = async (email: string, password: string) => {
    const res = await authApi.login({ email, password });
    setStoredToken(res.access_token);
    setToken(res.access_token);
    setUser(res.user);
  };

  const register = async (name: string, email: string, password: string) => {
    const res = await authApi.register({ name, email, password });
    setStoredToken(res.access_token);
    setToken(res.access_token);
    setUser(res.user);
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch {
      // Ignore logout api failure if offline
    } finally {
      removeStoredToken();
      setToken(null);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, register, logout }}>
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
