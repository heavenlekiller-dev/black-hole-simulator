"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useObservatoryStore } from "@/lib/store";
import { MAX_GROK_MESSAGE_LENGTH } from "@/lib/grokApiLimits";

type Msg = { role: "user" | "assistant"; text: string };

export function GrokChat() {
  const open = useObservatoryStore((s) => s.chatOpen);
  const setChatOpen = useObservatoryStore((s) => s.setChatOpen);
  const mass = useObservatoryStore((s) => s.mass);
  const spin = useObservatoryStore((s) => s.spin);
  const inclination = useObservatoryStore((s) => s.inclination);

  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "assistant",
      text: "I am Grok for Photon Sphere. Ask about the photon sphere, ISCO, Hawking temperature, Doppler beaming, or lensing — answers use the live BH parameters.",
    },
  ]);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  if (!open) return null;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", text }]);
    setBusy(true);
    try {
      const res = await fetch("/api/grok", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          params: { mass, spin, inclination },
        }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok) {
        setMessages((m) => [
          ...m,
          {
            role: "assistant",
            text: data.error ?? `Request failed (${res.status}).`,
          },
        ]);
        return;
      }
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          text: data.reply ?? data.error ?? "No response.",
        },
      ]);
    } catch {
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          text: "Erreur réseau lors de l'appel à l'assistant.",
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-4 backdrop-blur-sm sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Grok chat"
        className="panel flex max-h-[min(640px,90vh)] w-full max-w-lg flex-col overflow-hidden shadow-2xl shadow-cyan-950/40"
      >
        <header className="flex items-center justify-between border-b border-white/10 px-4 py-3">
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-cyan-300/50">
              Copilot
            </p>
            <h3 className="font-[family-name:var(--font-display)] text-lg text-white">
              Grok
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setChatOpen(false)}
            className="rounded border border-white/10 px-2 py-1 text-xs text-slate-300 hover:bg-white/5"
          >
            Close
          </button>
        </header>

        <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
          {messages.map((m, i) => (
            <div
              key={`${i}-${m.role}`}
              className={`max-w-[92%] rounded px-3 py-2 text-sm leading-relaxed ${
                m.role === "user"
                  ? "ml-auto bg-cyan-500/15 text-cyan-50"
                  : "bg-white/5 text-slate-200"
              }`}
            >
              {m.text}
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        <form
          onSubmit={onSubmit}
          className="flex gap-2 border-t border-white/10 p-3"
        >
          <input
            value={input}
            onChange={(e) =>
              setInput(e.target.value.slice(0, MAX_GROK_MESSAGE_LENGTH))
            }
            maxLength={MAX_GROK_MESSAGE_LENGTH}
            placeholder="What is the photon sphere?"
            className="flex-1 rounded border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none ring-cyan-400/40 placeholder:text-slate-600 focus:ring-1"
          />
          <button
            type="submit"
            disabled={busy}
            className="rounded border border-cyan-400/40 bg-cyan-400/15 px-3 py-2 text-sm text-cyan-100 disabled:opacity-50"
          >
            {busy ? "…" : "Send"}
          </button>
        </form>
      </div>
    </div>
  );
}
