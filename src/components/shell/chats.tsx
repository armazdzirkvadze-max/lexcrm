import { CustomAvatar } from "@/components/custom-avatar";
import { useST } from "@/components/use-t";
import type { Identity } from "@/providers/auth-provider";
import { useCreate, useGetIdentity, useList } from "@refinedev/core";
import { Button, Input, Modal } from "antd";
import dayjs from "dayjs";
import { ArrowLeft, Plus, Send, Users, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";

export interface Chat {
  id: string;
  name: string;
  createdBy: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  chatId: string;
  author: string;
  text: string;
  createdAt: string;
}

/** Every firm has a shared "Office chat"; it exists without a document. */
export const OFFICE_CHAT_ID = "office";

export function useChats() {
  const c = useST("chats");
  const { result } = useList<Chat>({
    resource: "chats",
    pagination: { mode: "off" },
    sorters: [{ field: "createdAt", order: "asc" }],
  });
  const office: Chat = { id: OFFICE_CHAT_ID, name: c("officeChat"), createdBy: "", createdAt: "" };
  return [office, ...(result?.data ?? [])];
}

/** One conversation: messages and the send box. */
export function ChatThread({ chatId, height }: { chatId: string; height?: number | string }) {
  const c = useST("chats");
  const { data: me } = useGetIdentity<Identity>();
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const { result } = useList<ChatMessage>({
    resource: "chatMessages",
    pagination: { mode: "off" },
    filters: [{ field: "chatId", operator: "eq", value: chatId }],
    sorters: [{ field: "createdAt", order: "asc" }],
    liveMode: "auto",
  });
  const { mutate: create, mutation } = useCreate<ChatMessage>();
  const messages = result?.data ?? [];

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  const send = () => {
    const value = text.trim();
    if (!value) return;
    create(
      {
        resource: "chatMessages",
        values: { chatId, text: value, author: me?.email ?? "", createdAt: new Date().toISOString() },
        successNotification: false,
      },
      { onSuccess: () => setText("") },
    );
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: height ?? "100%" }}>
      <div style={{ flex: 1, overflowY: "auto", padding: 20, display: "flex", flexDirection: "column", gap: 10 }}>
        {messages.length === 0 && (
          <div style={{ color: "var(--lx-text-3)", textAlign: "center", marginTop: 40 }}>
            {c("noMessages")}
          </div>
        )}
        {messages.map((m) => {
          const mine = m.author === me?.email;
          return (
            <div key={m.id} style={{ display: "flex", flexDirection: "column", alignItems: mine ? "flex-end" : "flex-start" }}>
              {!mine && (
                <span style={{ fontSize: 12, color: "var(--lx-text-3)", marginBottom: 2 }}>{m.author}</span>
              )}
              <div className={`lx-bubble${mine ? " is-mine" : ""}`}>{m.text}</div>
              <span style={{ fontSize: 11, color: "var(--lx-text-3)", marginTop: 2 }}>
                {dayjs(m.createdAt).format("D MMM, HH:mm")}
              </span>
            </div>
          );
        })}
        <div ref={end} />
      </div>
      <div style={{ display: "flex", gap: 8, padding: 14, borderTop: "1px solid var(--lx-border)" }}>
        <Input.TextArea
          value={text}
          onChange={(e) => setText(e.target.value)}
          autoSize={{ minRows: 1, maxRows: 4 }}
          placeholder={c("writeMessage")}
          aria-label={c("writeMessage")}
          onPressEnter={(e) => {
            if (!e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
        />
        <Button
          type="primary"
          shape="circle"
          size="large"
          icon={<Send size={16} />}
          aria-label={c("send")}
          loading={mutation.isPending}
          onClick={send}
        />
      </div>
    </div>
  );
}

export function NewChatModal({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated?: (id: string) => void }) {
  const c = useST("chats");
  const { data: me } = useGetIdentity<Identity>();
  const [name, setName] = useState("");
  const { mutate, mutation } = useCreate<Chat>();
  return (
    <Modal
      open={open}
      title={c("newChat")}
      onCancel={onClose}
      okText={c("create")}
      confirmLoading={mutation.isPending}
      okButtonProps={{ disabled: !name.trim() }}
      onOk={() =>
        mutate(
          {
            resource: "chats",
            values: { name: name.trim(), createdBy: me?.email ?? "", createdAt: new Date().toISOString() },
          },
          {
            onSuccess: (r) => {
              setName("");
              onClose();
              onCreated?.(String(r.data.id));
            },
          },
        )
      }
    >
      <Input
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder={c("chatNamePlaceholder")}
        aria-label={c("chatName")}
      />
    </Modal>
  );
}

/** The floating "Chats" panel opened from the rail. */
export function ChatsPanel({ onClose }: { onClose: () => void }) {
  const c = useST("chats");
  const navigate = useNavigate();
  const chats = useChats();
  const [active, setActive] = useState<Chat | null>(null);
  const [creating, setCreating] = useState(false);

  return (
    <div className="lx-panel" role="dialog" aria-label={c("chats")}>
      <div className="lx-panel-head">
        {active && (
          <button className="lx-icon-btn" style={{ width: 32, height: 32 }} onClick={() => setActive(null)} aria-label={c("back")}>
            <ArrowLeft size={18} />
          </button>
        )}
        <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {active ? active.name : c("chats")}
        </span>
        {!active && (
          <button className="lx-btn-ink is-sm" onClick={() => setCreating(true)}>
            <Plus size={16} /> {c("new")}
          </button>
        )}
        <button className="lx-icon-btn" style={{ width: 36, height: 36 }} onClick={onClose} aria-label={c("close")}>
          <X size={18} />
        </button>
      </div>
      <div className="lx-panel-body">
        {active ? (
          <ChatThread chatId={active.id} />
        ) : (
          chats.map((chat) => (
            <button key={chat.id} className="lx-list-row" onClick={() => setActive(chat)}>
              {chat.id === OFFICE_CHAT_ID ? (
                <span style={{ width: 50, height: 50, borderRadius: "50%", background: "var(--lx-ink)", color: "var(--lx-on-ink)", display: "grid", placeItems: "center" }}>
                  <Users size={20} />
                </span>
              ) : (
                <CustomAvatar name={chat.name} size={50} />
              )}
              <span style={{ fontSize: 16, fontWeight: 500 }}>{chat.name}</span>
            </button>
          ))
        )}
      </div>
      {!active && (
        <div className="lx-panel-foot">
          <Button
            type="link"
            style={{ color: "var(--lx-text)" }}
            onClick={() => {
              onClose();
              navigate("/messages");
            }}
          >
            {c("seeAll")}
          </Button>
        </div>
      )}
      <NewChatModal open={creating} onClose={() => setCreating(false)} />
    </div>
  );
}
