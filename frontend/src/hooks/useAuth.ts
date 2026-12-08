"use client";

import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api/client";
import type { LoginRequest, RegisterRequest, UserProfile } from "@/lib/api/types";

const TOKEN_KEY = "urbynex_auth_token";
const USER_KEY = "urbynex_auth_user";

export function useAuth() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let cancelled = false;
    try {
      const savedToken = localStorage.getItem(TOKEN_KEY);
      const savedUser = localStorage.getItem(USER_KEY);
      if (savedToken) {
        setToken(savedToken);
        if (savedUser) {
          setUser(JSON.parse(savedUser) as UserProfile);
        }
        api
          .getMe(savedToken)
          .then((profile) => {
            if (!cancelled) {
              setUser(profile);
              localStorage.setItem(USER_KEY, JSON.stringify(profile));
            }
          })
          .catch(() => {
            if (!cancelled) {
              localStorage.removeItem(TOKEN_KEY);
              localStorage.removeItem(USER_KEY);
              setToken(null);
              setUser(null);
            }
          })
          .finally(() => {
            if (!cancelled) setLoading(false);
          });
        return;
      }
    } catch {
      // ignore localStorage access failures
    }
    setLoading(false);
    return () => {
      cancelled = true;
    };
  }, []);

  const persistSession = useCallback(
    (accessToken: string, profile: UserProfile) => {
      setToken(accessToken);
      setUser(profile);
      try {
        localStorage.setItem(TOKEN_KEY, accessToken);
        localStorage.setItem(USER_KEY, JSON.stringify(profile));
      } catch {
        // ignore storage failures
      }
    },
    [],
  );

  const login = useCallback(
    async (req: LoginRequest) => {
      const res = await api.login(req);
      const profile: UserProfile = {
        user_id: res.user_id,
        email: res.email,
        name: res.name,
        role: res.role,
        is_active: true,
      };
      persistSession(res.access_token, profile);
      return res;
    },
    [persistSession],
  );

  const register = useCallback(
    async (req: RegisterRequest) => {
      const res = await api.register(req);
      const profile: UserProfile = {
        user_id: res.user_id,
        email: res.email,
        name: res.name,
        role: res.role,
        is_active: true,
      };
      persistSession(res.access_token, profile);
      return res;
    },
    [persistSession],
  );

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    } catch {
      // ignore
    }
  }, []);

  return { token, user, loading, login, register, logout };
}
