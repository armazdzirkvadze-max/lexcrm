import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router";

type Panel = "chats" | "ai" | null;

interface ShellState {
  panel: Panel;
  aiPrompt: string;
  openChats: () => void;
  /** Opens the AI assistant panel, optionally with a question typed in. */
  openAI: (prompt?: string) => void;
  close: () => void;
}

const ShellContext = createContext<ShellState>({
  panel: null,
  aiPrompt: "",
  openChats: () => undefined,
  openAI: () => undefined,
  close: () => undefined,
});

export function ShellProvider({ children }: { children: ReactNode }) {
  const [panel, setPanel] = useState<Panel>(null);
  const [aiPrompt, setAiPrompt] = useState("");
  return (
    <ShellContext.Provider
      value={{
        panel,
        aiPrompt,
        openChats: () => setPanel((p) => (p === "chats" ? null : "chats")),
        openAI: (prompt = "") => {
          setAiPrompt(prompt);
          setPanel("ai");
        },
        close: () => setPanel(null),
      }}
    >
      {children}
    </ShellContext.Provider>
  );
}

export const useShell = () => useContext(ShellContext);

/**
 * The top bar's "Create" menu links to pages with `?new=1`. A page calls
 * this with its "open the create form" function; the flag is then removed.
 */
export function useNewParam(open: () => void) {
  const [params, setParams] = useSearchParams();
  const wantsNew = params.get("new") === "1";
  useEffect(() => {
    if (!wantsNew) return;
    open();
    const next = new URLSearchParams(params);
    next.delete("new");
    setParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantsNew]);
}
