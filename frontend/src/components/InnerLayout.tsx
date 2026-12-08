"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";

/**
 * InnerLayout.tsx — Sub-layout for inner pages (/simulations, /ai, /compare, etc.)
 * Provides a compact top nav + scrollable content area within the command-center style.
 */

const NAV_LINKS = [
  { href: "/",            label: "⬡ Dashboard"  },
  { href: "/cities",      label: "🗺 Cities"     },
  { href: "/simulations", label: "⚙ Simulations" },
  { href: "/scenarios",   label: "🎲 Scenarios"  },
  { href: "/compare",     label: "⚖ Compare"    },
  { href: "/data",        label: "📊 Data"       },
  { href: "/ai",          label: "🤖 AI Copilot" },
];

export function InnerLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  return (
    <div className="min-h-screen flex flex-col" style={{ background: "#06111C" }}>
      {/* Top bar */}
      <nav
        className="flex items-center gap-4 sm:gap-6 px-4 h-12 sticky top-0 z-40 flex-shrink-0 overflow-x-auto"
        style={{ background: "#081827", borderBottom: "1px solid #1B3445" }}
      >
        <Link href="/" className="font-black text-sm tracking-wide mr-2 shrink-0" style={{ color: "#00B8D9" }}>
          URBYNEX
        </Link>
        {NAV_LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className="text-xs font-medium transition-colors whitespace-nowrap"
            style={{ color: pathname === l.href ? "#00B8D9" : "#8DA5B5" }}
          >
            {l.label}
          </Link>
        ))}
        <div className="flex-1" />
        {user ? (
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/login"
              className="text-[11px] font-mono font-semibold"
              style={{ color: "#36C6A0" }}
            >
              ● {user.name}
            </Link>
            <button
              type="button"
              onClick={logout}
              className="text-[10px] font-mono hover:underline"
              style={{ color: "#8DA5B5" }}
            >
              Sign Out
            </button>
          </div>
        ) : (
          <Link
            href="/login"
            className="px-2.5 py-1 rounded text-[10px] font-mono font-bold shrink-0"
            style={{
              background: "rgba(0,184,217,0.12)",
              border: "1px solid rgba(0,184,217,0.35)",
              color: "#00B8D9",
            }}
          >
            🔐 Sign In
          </Link>
        )}
      </nav>
      {/* Content */}
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
