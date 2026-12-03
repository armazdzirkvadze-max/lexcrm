import { CustomAvatar } from "@/components/custom-avatar";
import { ChatThread, NewChatModal, OFFICE_CHAT_ID, useChats } from "@/components/shell/chats";
import { Card, InkButton, PageHeader } from "@/components/ui";
import { useST } from "@/components/use-t";
import { MessageCircle, Plus, Users } from "lucide-react";
import { useState } from "react";

/** Full-page chats ("See all messages"). */
export function MessagesPage() {
  const c = useST("chats");
  const chats = useChats();
  const [activeId, setActiveId] = useState(OFFICE_CHAT_ID);
  const [creating, setCreating] = useState(false);
  const active = chats.find((x) => x.id === activeId) ?? chats[0];

  return (
    <>
      <PageHeader
        icon={<MessageCircle size={26} />}
        tone="teal"
        title={c("messages")}
        subtitle={c("chatCount", { count: chats.length })}
        extra={
          <InkButton icon={<Plus size={18} />} onClick={() => setCreating(true)}>
            {c("newChat")}
          </InkButton>
        }
      />
      <div style={{ display: "grid", gridTemplateColumns: "minmax(220px, 320px) minmax(0, 1fr)", gap: 20 }} className="lx-overview-hero">
        <Card padding="8px 0">
          {chats.map((chat) => (
            <button
              key={chat.id}
              className="lx-list-row"
              style={chat.id === active.id ? { background: "var(--lx-surface-2)" } : undefined}
              onClick={() => setActiveId(chat.id)}
            >
              {chat.id === OFFICE_CHAT_ID ? (
                <span style={{ width: 42, height: 42, borderRadius: "50%", background: "var(--lx-ink)", color: "var(--lx-on-ink)", display: "grid", placeItems: "center", flex: "0 0 42px" }}>
                  <Users size={18} />
                </span>
              ) : (
                <CustomAvatar name={chat.name} size={42} />
              )}
              <span style={{ fontWeight: 500 }}>{chat.name}</span>
            </button>
          ))}
        </Card>
        <Card padding={0} style={{ height: "calc(100vh - 330px)", minHeight: 420, display: "flex", flexDirection: "column" }}>
          <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--lx-border)", fontWeight: 600, fontSize: 17 }}>{active.name}</div>
          <div style={{ flex: 1, minHeight: 0 }}>
            <ChatThread key={active.id} chatId={active.id} />
          </div>
        </Card>
      </div>
      <NewChatModal open={creating} onClose={() => setCreating(false)} onCreated={setActiveId} />
    </>
  );
}
