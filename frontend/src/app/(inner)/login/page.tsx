"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ApiClientError } from "@/lib/api/client";
import { useAuth } from "@/hooks/useAuth";

/**
 * /login — Urbynex Command Center Operator Authentication
 * Connects cleanly to FastAPI /api/auth/login, /api/auth/register, and /api/auth/me.
 */
export default function LoginPage() {
  const { user, loading: sessionLoading, login, register, logout } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      if (mode === "login") {
        await login({ email: email.trim(), password });
      } else {
        await register({ name: name.trim(), email: email.trim(), password });
      }
      setPassword("");
    } catch (err: unknown) {
      setError(
        err instanceof ApiClientError
          ? err.body.message
          : err instanceof Error
          ? err.message
          : "Authentication failed",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="min-h-[calc(100vh-48px)] flex items-center justify-center px-4 py-10"
      style={{ background: "#06111C", color: "#EAF3F8" }}
    >
      <div
        className="w-full max-w-md rounded-lg p-6 space-y-5 animate-fadeIn"
        style={{
          background: "#0B1D2B",
          border: "1px solid #1B3445",
          boxShadow: "0 12px 40px rgba(0,0,0,0.7)",
        }}
      >
        <div className="space-y-1 pb-3" style={{ borderBottom: "1px solid #1B3445" }}>
          <span
            className="inline-block px-2 py-0.5 rounded text-[10px] font-mono uppercase"
            style={{
              background: "rgba(0,184,217,0.12)",
              color: "#00B8D9",
              border: "1px solid rgba(0,184,217,0.3)",
            }}
          >
            COMMAND CENTER ACCESS · JWT AUTH
          </span>
          <h1 className="text-lg font-bold text-white mt-1">
            {user ? "Operator Session Active" : mode === "login" ? "Sign In to Urbynex" : "Register Planner Account"}
          </h1>
          <p className="text-xs" style={{ color: "#8DA5B5" }}>
            Manage multi-city digital twin scenarios, Monte Carlo batches, and audit trails.
          </p>
        </div>

        {sessionLoading ? (
          <div className="py-8 text-center text-xs font-mono" style={{ color: "#8DA5B5" }}>
            Verifying active session…
          </div>
        ) : user ? (
          <div className="space-y-4">
            <div
              className="p-4 rounded space-y-2 text-xs font-mono"
              style={{ background: "#06111C", border: "1px solid #1B3445" }}
            >
              <div className="flex items-center justify-between">
                <span style={{ color: "#8DA5B5" }}>Operator</span>
                <span className="font-bold text-white">{user.name}</span>
              </div>
              <div className="flex items-center justify-between">
                <span style={{ color: "#8DA5B5" }}>Email</span>
                <span style={{ color: "#00B8D9" }}>{user.email}</span>
              </div>
              <div className="flex items-center justify-between">
                <span style={{ color: "#8DA5B5" }}>Role</span>
                <span
                  className="px-1.5 py-0.5 rounded text-[10px] uppercase"
                  style={{ background: "rgba(54,198,160,0.15)", color: "#36C6A0" }}
                >
                  {user.role}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span style={{ color: "#8DA5B5" }}>User ID</span>
                <span style={{ color: "#8DA5B5" }}>{user.user_id}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/"
                className="text-center py-2 rounded text-xs font-bold"
                style={{ background: "#00B8D9", color: "#06111C" }}
              >
                ⬡ Command Center
              </Link>
              <Link
                href="/scenarios"
                className="text-center py-2 rounded text-xs font-bold"
                style={{
                  background: "rgba(0,184,217,0.12)",
                  border: "1px solid rgba(0,184,217,0.3)",
                  color: "#00B8D9",
                }}
              >
                🎲 Scenario Studio
              </Link>
            </div>

            <button
              onClick={logout}
              className="w-full py-2 rounded text-xs font-mono font-semibold"
              style={{
                background: "rgba(239,83,80,0.12)",
                border: "1px solid rgba(239,83,80,0.35)",
                color: "#EF5350",
              }}
            >
              Sign Out
            </button>
          </div>
        ) : (
          <>
            {/* Mode Tabs */}
            <div
              className="grid grid-cols-2 gap-1 p-1 rounded"
              style={{ background: "#06111C", border: "1px solid #1B3445" }}
            >
              {(
                [
                  { id: "login", label: "Sign In" },
                  { id: "register", label: "Create Account" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setMode(tab.id);
                    setError(null);
                  }}
                  className="py-1.5 rounded text-xs font-mono font-semibold transition-all"
                  style={{
                    background: mode === tab.id ? "rgba(0,184,217,0.2)" : "transparent",
                    color: mode === tab.id ? "#00B8D9" : "#8DA5B5",
                    border: mode === tab.id ? "1px solid rgba(0,184,217,0.4)" : "1px solid transparent",
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {mode === "register" && (
                <label className="block">
                  <span className="text-[10px] font-mono uppercase block mb-1" style={{ color: "#8DA5B5" }}>
                    Full Name
                  </span>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Alok Choudhary"
                    className="w-full rounded px-3 py-2 text-xs outline-none"
                    style={{ background: "#06111C", border: "1px solid #1B3445", color: "#EAF3F8" }}
                  />
                </label>
              )}

              <label className="block">
                <span className="text-[10px] font-mono uppercase block mb-1" style={{ color: "#8DA5B5" }}>
                  Email Address
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="planner@urbynex.city"
                  className="w-full rounded px-3 py-2 text-xs outline-none"
                  style={{ background: "#06111C", border: "1px solid #1B3445", color: "#EAF3F8" }}
                />
              </label>

              <label className="block">
                <span className="text-[10px] font-mono uppercase block mb-1" style={{ color: "#8DA5B5" }}>
                  Password {mode === "register" && "(min 8 chars)"}
                </span>
                <input
                  type="password"
                  required
                  minLength={mode === "register" ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded px-3 py-2 text-xs outline-none"
                  style={{ background: "#06111C", border: "1px solid #1B3445", color: "#EAF3F8" }}
                />
              </label>

              {error && (
                <div
                  className="p-2.5 rounded text-xs font-mono"
                  style={{ background: "rgba(239,83,80,0.12)", border: "1px solid #EF5350", color: "#EF5350" }}
                >
                  ⚠ {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded text-xs font-mono font-bold transition-opacity disabled:opacity-50"
                style={{ background: "#00B8D9", color: "#06111C" }}
              >
                {submitting
                  ? "Authenticating…"
                  : mode === "login"
                  ? "Sign In →"
                  : "Create Account →"}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
