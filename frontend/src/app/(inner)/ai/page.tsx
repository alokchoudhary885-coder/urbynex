"use client";

/**
 * frontend/src/app/(inner)/ai/page.tsx
 *
 * Command Center AI Copilot Studio — Grounded RAG with Provenance & Citations.
 *
 * Answers backed by Jaipur, Delhi, and Bengaluru CMP master plans & live simulation telemetry.
 * Uses POST /api/ai/chat → { answer, citations, data_label, tools_used, confidence }
 */

import { useState, useRef, useEffect, FormEvent } from "react";
import { api } from "@/lib/api/client";
import { useCityPersist } from "@/hooks/useCityPersist";
import type { CopilotChatResponse, CopilotAuditEntry } from "@/lib/api/types";

// ── Message shape for local chat history ────────────────────────────────────

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  response?: CopilotChatResponse;
  timestamp: Date;
}

// ── UI helpers ─────────────────────────────────────────────────────────────

function DataLabelBadge({ label }: { label: string }) {
  const styles: Record<string, { bg: string; border: string; text: string }> = {
    CITED_DOCUMENT: { bg: "rgba(54,198,160,0.12)", border: "rgba(54,198,160,0.3)", text: "#36C6A0" },
    SIMULATED: { bg: "rgba(0,184,217,0.12)", border: "rgba(0,184,217,0.3)", text: "#00B8D9" },
    UNCERTAIN: { bg: "rgba(245,166,35,0.12)", border: "rgba(245,166,35,0.3)", text: "#F5A623" },
    INSUFFICIENT_EVIDENCE: { bg: "rgba(239,83,80,0.12)", border: "rgba(239,83,80,0.3)", text: "#EF5350" },
  };
  const s = styles[label] ?? { bg: "rgba(141,165,181,0.12)", border: "rgba(141,165,181,0.3)", text: "#8DA5B5" };
  return (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-semibold"
      style={{ background: s.bg, border: `1px solid ${s.border}`, color: s.text }}
    >
      {label}
    </span>
  );
}

function CitationBadge({ cite, idx }: { cite: string; idx: number }) {
  return (
    <span
      title={cite}
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono max-w-[280px] truncate"
      style={{ background: "#06111C", border: "1px solid #1B3445", color: "#EAF3F8" }}
    >
      <span className="shrink-0" style={{ color: "#00B8D9" }}>[{idx + 1}]</span>
      {cite}
    </span>
  );
}

function ToolBadge({ tool }: { tool: string }) {
  return (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono"
      style={{ background: "rgba(0,184,217,0.1)", border: "1px solid rgba(0,184,217,0.25)", color: "#00B8D9" }}
    >
      ⚙ {tool}
    </span>
  );
}

// ── Audit Log Panel ──────────────────────────────────────────────────────────

function AuditPanel({ entries }: { entries: CopilotAuditEntry[] }) {
  const [open, setOpen] = useState(false);
  if (!entries.length) return null;
  return (
    <div className="mt-2">
      <button
        onClick={() => setOpen((p) => !p)}
        className="text-[10px] font-mono transition-colors"
        style={{ color: "#8DA5B5" }}
      >
        {open ? "▼" : "▶"} Tool audit log ({entries.length} calls)
      </button>
      {open && (
        <div
          className="mt-1.5 rounded p-2.5 space-y-1.5 text-[10px] font-mono"
          style={{ background: "#06111C", border: "1px solid #1B3445" }}
        >
          {entries.map((e, i) => (
            <div key={i} className="flex flex-col gap-0.5">
              <div className="flex items-center gap-2">
                <span style={{ color: "#00B8D9" }}>⚙ {e.tool_name}</span>
                <span style={{ color: e.authorized ? "#36C6A0" : "#EF5350" }}>
                  {e.authorized ? `✓ ${e.status}` : "✗ blocked"}
                </span>
                <span style={{ color: "#8DA5B5" }}>{e.timestamp}</span>
              </div>
              {e.result_summary && (
                <span className="pl-4 truncate" style={{ color: "#8DA5B5" }}>
                  {e.result_summary}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Assistant Message Bubble ─────────────────────────────────────────────────

function AssistantBubble({ msg }: { msg: ChatMessage }) {
  const r = msg.response;
  const tools = r?.tools_executed ?? [];
  const citations = r?.citations ?? [];
  const contexts = r?.retrieved_contexts ?? [];
  return (
    <div className="flex flex-col gap-1.5">
      <div
        className="rounded-lg rounded-tl-none p-4 max-w-3xl"
        style={{ background: "#0B1D2B", border: "1px solid #1B3445" }}
      >
        {/* Answer text */}
        <div className="text-xs leading-relaxed whitespace-pre-wrap font-sans" style={{ color: "#EAF3F8" }}>
          {msg.text}
        </div>

        {r && (
          <div className="mt-3 space-y-2 pt-2.5" style={{ borderTop: "1px solid #1B3445" }}>
            {/* Data label + retrieved evidence count */}
            <div className="flex flex-wrap items-center gap-2">
              <DataLabelBadge label={r.data_label} />
              {contexts.length > 0 && (
                <span
                  className="text-[10px] font-mono px-2 py-0.5 rounded"
                  style={{ background: "#06111C", border: "1px solid #1B3445", color: "#8DA5B5" }}
                >
                  {contexts.length} retrieved passage{contexts.length === 1 ? "" : "s"}
                </span>
              )}
            </div>

            {/* Citations */}
            {citations.length > 0 && (
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-mono uppercase" style={{ color: "#8DA5B5" }}>Sources &amp; Master Plans</span>
                <div className="flex flex-wrap gap-1">
                  {citations.map((c, i) => (
                    <CitationBadge key={i} cite={c} idx={i} />
                  ))}
                </div>
              </div>
            )}

            {/* Tools executed */}
            {tools.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {tools.map((t) => (
                  <ToolBadge key={t} tool={t} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      <span className="text-[10px] font-mono pl-1" style={{ color: "#8DA5B5" }}>
        {msg.timestamp.toLocaleTimeString()}
      </span>
    </div>
  );
}

// ── Suggested Prompts ────────────────────────────────────────────────────────

const SUGGESTED: string[] = [
  "What are the peak hour volume and bus priority plans for Silk Board in Bengaluru?",
  "Explain the signal timing recommendations for Jaipur MI Road corridor.",
  "What infrastructure improvements are planned in the Delhi Master Plan 2041?",
  "What does the Bengaluru CMP 2035 recommend for Outer Ring Road signal cycles?",
  "Compare the BPR travel time for baseline vs road closure scenarios.",
  "What does the Jaipur CMP 2025 say about transit corridors?",
];

// ── City selector ────────────────────────────────────────────────────────────

const CITIES = [
  { id: "jaipur", name: "Jaipur" },
  { id: "delhi", name: "Delhi" },
  { id: "bengaluru", name: "Bengaluru" },
];

// ── Main Page ────────────────────────────────────────────────────────────────

export default function AICopilotPage() {
  const [selectedCity, setSelectedCity] = useCityPersist("Jaipur");
  const cityId = selectedCity.toLowerCase();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [auditEntries, setAuditEntries] = useState<CopilotAuditEntry[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);

  const handleCitySelect = (id: string) => {
    const match = CITIES.find((c) => c.id === id);
    setSelectedCity(match ? match.name : "Jaipur");
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const query = input.trim();
    if (!query || loading) return;

    setInput("");
    setError(null);

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      text: query,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const res = await api.copilotChat({ query, city_id: cityId });
      const assistantMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        text: res.answer,
        response: res,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
      // Refresh real tool audit trail when tools were executed
      if (res.tools_executed?.length > 0) {
        api
          .copilotAudit(10)
          .then((aud) => {
            if (Array.isArray(aud?.entries)) setAuditEntries(aud.entries);
          })
          .catch(() => {});
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to reach AI Copilot";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  function applySuggestion(s: string) {
    setInput(s);
  }

  const isEmpty = messages.length === 0;

  return (
    <div
      className="flex flex-col h-[calc(100vh-48px)] max-w-5xl mx-auto px-6"
      style={{ background: "#06111C", color: "#EAF3F8" }}
    >
      {/* Header */}
      <div className="py-4 flex items-center justify-between" style={{ borderBottom: "1px solid #1B3445" }}>
        <div>
          <div className="inline-flex items-center gap-2 px-2 py-0.5 rounded text-[10px] font-mono mb-1" style={{ background: "rgba(0,184,217,0.12)", color: "#00B8D9", border: "1px solid rgba(0,184,217,0.3)" }}>
            AGENTIC AI COPILOT · ZERO HALLUCINATION
          </div>
          <h1 className="text-base font-bold text-white flex items-center gap-2">
            <span style={{ color: "#00B8D9" }}>🤖</span> Urban Intelligence Copilot
          </h1>
          <p className="text-[11px] mt-0.5" style={{ color: "#8DA5B5" }}>
            Grounded RAG — citations backed by Jaipur CMP 2025, Delhi MPD 2041, Bengaluru CMP 2035 &amp; BPR simulations.
          </p>
        </div>

        {/* City selector */}
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono uppercase" style={{ color: "#8DA5B5" }}>City Context:</span>
          <select
            value={cityId}
            onChange={(e) => handleCitySelect(e.target.value)}
            className="rounded px-2.5 py-1 text-xs font-mono outline-none"
            style={{ background: "#0B1D2B", border: "1px solid #1B3445", color: "#00B8D9" }}
          >
            {CITIES.map((c) => (
              <option key={c.id} value={c.id} style={{ background: "#0B1D2B", color: "#EAF3F8" }}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto py-5 space-y-5">
        {isEmpty && (
          <div className="flex flex-col items-center justify-center h-full gap-5 text-center">
            <div className="text-4xl" style={{ color: "#00B8D9" }}>🏙️</div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-white">
                Ask anything about urban planning, corridor congestion, or simulation results
              </p>
              <p className="text-xs" style={{ color: "#8DA5B5" }}>
                Every answer is grounded in indexed planning documents and real simulation results with complete provenance.
              </p>
            </div>

            {/* Suggested prompts */}
            <div className="grid gap-2 max-w-xl w-full">
              {SUGGESTED.map((s) => (
                <button
                  key={s}
                  onClick={() => applySuggestion(s)}
                  className="text-left px-3.5 py-2.5 rounded text-xs transition-colors group"
                  style={{ background: "#0B1D2B", border: "1px solid #1B3445", color: "#8DA5B5" }}
                >
                  <span className="group-hover:text-[#00B8D9] transition-colors">{s}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) =>
          msg.role === "user" ? (
            <div key={msg.id} className="flex justify-end">
              <div className="flex flex-col items-end gap-1">
                <div
                  className="rounded-lg rounded-tr-none px-4 py-2.5 max-w-xl text-xs font-medium"
                  style={{ background: "rgba(0,184,217,0.15)", border: "1px solid #00B8D9", color: "#EAF3F8" }}
                >
                  {msg.text}
                </div>
                <span className="text-[10px] font-mono pr-1" style={{ color: "#8DA5B5" }}>
                  {msg.timestamp.toLocaleTimeString()}
                </span>
              </div>
            </div>
          ) : (
            <div key={msg.id} className="flex justify-start">
              <AssistantBubble msg={msg} />
            </div>
          )
        )}

        {/* Loading indicator */}
        {loading && (
          <div className="flex justify-start">
            <div
              className="rounded-lg rounded-tl-none px-4 py-3"
              style={{ background: "#0B1D2B", border: "1px solid #1B3445" }}
            >
              <div className="flex gap-1.5 items-center">
                <span className="w-1.5 h-1.5 rounded-full animate-bounce [animation-delay:0ms]" style={{ background: "#00B8D9" }} />
                <span className="w-1.5 h-1.5 rounded-full animate-bounce [animation-delay:150ms]" style={{ background: "#00B8D9" }} />
                <span className="w-1.5 h-1.5 rounded-full animate-bounce [animation-delay:300ms]" style={{ background: "#00B8D9" }} />
                <span className="text-xs font-mono ml-2" style={{ color: "#8DA5B5" }}>
                  Searching vector database &amp; synthesizing citation-backed response…
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="flex justify-center">
            <div
              className="px-4 py-2 rounded text-xs font-mono"
              style={{ background: "rgba(239,83,80,0.12)", border: "1px solid #EF5350", color: "#EF5350" }}
            >
              ⚠ {error}
            </div>
          </div>
        )}

        {auditEntries.length > 0 && <AuditPanel entries={auditEntries} />}

        <div ref={bottomRef} />
      </div>

      {/* Input bar */}
      <div className="py-3" style={{ borderTop: "1px solid #1B3445" }}>
        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about corridor traffic, planning guidelines, signal timing or simulation results…"
            disabled={loading}
            className="flex-1 rounded px-3 py-2 text-xs outline-none transition-colors disabled:opacity-50"
            style={{ background: "#0B1D2B", border: "1px solid #1B3445", color: "#EAF3F8" }}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="px-4 py-2 text-xs font-mono font-medium rounded transition-colors disabled:opacity-50"
            style={{ background: "#00B8D9", color: "#06111C" }}
          >
            Send
          </button>
        </form>
        <p className="text-[10px] mt-1.5 text-center font-mono" style={{ color: "#8DA5B5" }}>
          Urbynex AI Copilot · Zero-fabrication policy · All answers cite official master plans or live telemetry
        </p>
      </div>
    </div>
  );
}
