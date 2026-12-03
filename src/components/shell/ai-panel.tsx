import { useST } from "@/components/use-t";
import { AINotConfiguredError, askAI } from "@/lib/ai";
import { Alert, Button, Input } from "antd";
import { ArrowUp, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface Turn {
  role: "user" | "assistant" | "notice";
  text: string;
}

/** Floating AI assistant panel (top bar search, overview box, AI button). */
export function AIPanel({ initialPrompt, onClose }: { initialPrompt: string; onClose: () => void }) {
  const c = useST("ai");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState(initialPrompt);
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => setText(initialPrompt), [initialPrompt]);
  useEffect(() => end.current?.scrollIntoView({ block: "end" }), [turns.length]);

  const send = async () => {
    const prompt = text.trim();
    if (!prompt || busy) return;
    setText("");
    setTurns((t) => [...t, { role: "user", text: prompt }]);
    setBusy(true);
    try {
      const answer = await askAI(prompt);
      setTurns((t) => [...t, { role: "assistant", text: answer }]);
    } catch (e) {
      setTurns((t) => [
        ...t,
        { role: "notice", text: e instanceof AINotConfiguredError ? c("notConfigured") : String((e as Error).message) },
      ]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="lx-panel" role="dialog" aria-label={c("assistant")}>
      <div className="lx-panel-head">
        <Sparkles size={18} style={{ color: "var(--lx-plum-fg)" }} />
        <span style={{ flex: 1 }}>{c("assistant")}</span>
        <button className="lx-icon-btn" style={{ width: 36, height: 36 }} onClick={onClose} aria-label={c("close")}>
          <X size={18} />
        </button>
      </div>
      <div className="lx-panel-body" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 12 }}>
        {turns.length === 0 && (
          <div style={{ color: "var(--lx-text-2)", textAlign: "center", marginTop: 24 }}>
            <div className="lx-serif" style={{ fontSize: 26, color: "var(--lx-ink)", marginBottom: 6 }}>
              {c("hello")}
            </div>
            {c("intro")}
          </div>
        )}
        {turns.map((t, i) =>
          t.role === "notice" ? (
            <Alert key={i} type="info" showIcon message={t.text} />
          ) : (
            <div key={i} className={`lx-bubble${t.role === "user" ? " is-mine" : ""}`}>
              {t.text}
            </div>
          ),
        )}
        <div ref={end} />
      </div>
      <div style={{ display: "flex", gap: 8, padding: 14, borderTop: "1px solid var(--lx-border)" }}>
        <Input.TextArea
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          autoSize={{ minRows: 1, maxRows: 5 }}
          placeholder={c("placeholder")}
          aria-label={c("placeholder")}
          onPressEnter={(e) => {
            if (!e.shiftKey) {
              e.preventDefault();
              void send();
            }
          }}
        />
        <Button
          type="primary"
          shape="circle"
          size="large"
          icon={<ArrowUp size={18} />}
          aria-label={c("send")}
          loading={busy}
          onClick={() => void send()}
        />
      </div>
    </div>
  );
}
