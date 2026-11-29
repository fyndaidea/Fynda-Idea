"use client";

import { ArrowUp, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import "./idea-chat.css";

type Message = { role: "user" | "assistant"; text: string };

/** Same preview chat as the Fynda Tech tool page, pinned under the center column. Not connected to a model yet. */
export function IdeaChatBox({ title }: { title: string }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => { logRef.current?.scrollTo({ top: logRef.current.scrollHeight }); }, [messages, open]);

  const send = (text: string) => {
    const question = text.trim();
    if (!question) return;
    setMessages((current) => [...current,
      { role: "user", text: question },
      { role: "assistant", text: "Chat isn't connected yet, so I can't answer questions about this idea. This is a preview of how it will work." },
    ]);
    setDraft("");
    setOpen(true);
  };
  const submit = (event: FormEvent) => { event.preventDefault(); send(draft); };

  return (
    <section className="idea-chat" aria-label={`Chat about ${title}`} onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }}>
      {open ? (
        <div className="idea-chat-panel">
          <div className="idea-chat-head">
            <p>Chat about this idea <span>Preview</span></p>
            <button type="button" aria-label="Close chat" onClick={() => setOpen(false)}><X size={14} aria-hidden /></button>
          </div>
          {messages.length ? (
            <div ref={logRef} role="log" aria-live="polite" className="idea-chat-log">
              {messages.map((message, index) => <p key={index} data-role={message.role}>{message.text}</p>)}
            </div>
          ) : (
            <div className="idea-chat-chips">
              {["What is this idea?", "Who would buy it?", "What are the risks?"].map((suggestion) => (
                <button key={suggestion} type="button" onClick={() => send(suggestion)}>{suggestion}</button>
              ))}
            </div>
          )}
        </div>
      ) : null}
      <form onSubmit={submit} className="idea-chat-field">
        <Sparkles size={16} strokeWidth={1.75} aria-hidden />
        <input value={draft} onChange={(event) => setDraft(event.target.value)} onFocus={() => setOpen(true)} aria-label={`Ask about ${title}`} placeholder="Ask about this idea…" />
        <button type="submit" aria-label="Send" disabled={!draft.trim()}><ArrowUp size={16} strokeWidth={2.25} aria-hidden /></button>
      </form>
    </section>
  );
}
