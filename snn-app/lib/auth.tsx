"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { useStore } from "./store";
import type { User, Role } from "./types";

const SESSION_KEY = "snn_session_v1";

interface Session {
  userId: string;
  role: Role;
}

interface AuthContextValue {
  user: User | null;
  login: (email: string, password: string) => { success: boolean; error?: string };
  loginAs: (userId: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { data } = useStore();
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);

  // Hydrate session
  useEffect(() => {
    try {
      const stored = localStorage.getItem(SESSION_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        setSession(parsed);
      }
    } catch (e) {
      // ignore
    }
  }, []);

  // Sync user from session + store
  useEffect(() => {
    if (session) {
      const u = data.users.find((u) => u.id === session.userId);
      setUser(u ?? null);
    } else {
      setUser(null);
    }
  }, [session, data.users]);

  const login = useCallback(
    (email: string, password: string) => {
      const u = data.users.find(
        (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password
      );
      if (!u) {
        return { success: false, error: "Invalid email or password." };
      }
      const newSession = { userId: u.id, role: u.role };
      setSession(newSession);
      localStorage.setItem(SESSION_KEY, JSON.stringify(newSession));
      return { success: true };
    },
    [data.users]
  );

  const loginAs = useCallback(
    (userId: string) => {
      const u = data.users.find((u) => u.id === userId);
      if (!u) return;
      const newSession = { userId: u.id, role: u.role };
      setSession(newSession);
      localStorage.setItem(SESSION_KEY, JSON.stringify(newSession));
    },
    [data.users]
  );

  const logout = useCallback(() => {
    setSession(null);
    setUser(null);
    localStorage.removeItem(SESSION_KEY);
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, loginAs, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
