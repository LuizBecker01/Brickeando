import { useEffect, useState } from "react";
import { api, type ChatConversation, type ChatMessage } from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";

export function ConversationInbox() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");

  useEffect(() => {
    if (user) api.getConversations(user.id).then(setConversations).catch(() => setConversations([]));
  }, [user]);

  const openConversation = async (conversation: ChatConversation) => {
    setSelectedId(conversation.id);
    setMessages(await api.getMessages(conversation.id));
    setConversations((current) => current.map((item) => item.id === conversation.id
      ? { ...item, buyerUnread: item.buyer.id === user?.id ? 0 : item.buyerUnread, sellerUnread: item.seller.id === user?.id ? 0 : item.sellerUnread }
      : item));
  };

  const send = async () => {
    if (!user || !selectedId || !draft.trim()) return;
    const conversation = conversations.find((item) => item.id === selectedId);
    if (!conversation) return;
    const receiverId = conversation.buyer.id === user.id ? conversation.seller.id : conversation.buyer.id;
    const message = await api.sendMessage(selectedId, receiverId, draft.trim());
    setMessages((current) => [...current, message]);
    setDraft("");
  };

  const selected = conversations.find((item) => item.id === selectedId) ?? null;

  return (
    <div className="inbox-layout">
      <aside className="conversation-list">
        {conversations.map((conversation) => {
          const other = conversation.buyer.id === user?.id ? conversation.seller : conversation.buyer;
          const unread = conversation.buyer.id === user?.id
            ? conversation.buyerUnread
            : conversation.sellerUnread;
          return (
            <button type="button" key={conversation.id} className={conversation.id === selectedId ? "is-active" : ""} onClick={() => void openConversation(conversation)}>
              <strong>{other.name}</strong>
              <span>{conversation.product.title}</span>
              {unread > 0 ? <b className="conversation-unread">{unread} não lida{unread > 1 ? "s" : ""}</b> : null}
            </button>
          );
        })}
        {!conversations.length ? <p>Nenhuma conversa ainda.</p> : null}
      </aside>
      <section className="conversation-room">
        {selected ? (
          <>
            <h3>{selected.product.title}</h3>
            <div className="chat-list">
              {messages.map((message) => (
                <div key={message.id} className={`chat-bubble ${message.senderId === user?.id ? "is-current" : "is-other"}`}>
                  <p>{message.content}</p>
                </div>
              ))}
            </div>
            <div className="chat-form">
              <input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Digite sua resposta" />
              <button type="button" className="primary-button" onClick={() => void send()}>Enviar</button>
            </div>
          </>
        ) : <p>Selecione uma conversa.</p>}
      </section>
    </div>
  );
}
