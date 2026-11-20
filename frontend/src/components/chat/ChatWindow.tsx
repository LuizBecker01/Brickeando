import { FormEvent, useEffect, useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { api, type ChatMessage as ApiChatMessage } from "../../services/api";

interface ChatMessage {
  id: string;
  content: string;
  senderId: string;
  senderName: string;
}

interface ChatWindowProps {
  productId: string;
  sellerId: string;
  sellerName?: string;
}

export function ChatWindow({
  productId,
  sellerId,
  sellerName,
}: ChatWindowProps) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user || user.id === sellerId) return;

    const load = async () => {
      try {
        const conversation = await api.createConversation(productId, sellerId);
        setConversationId(conversation.id);
        const data = await api.getMessages(conversation.id);
        setMessages(
          data.map((message: ApiChatMessage) => ({
            id: message.id,
            content: message.content,
            senderId: message.senderId,
            senderName:
              message.sender?.name ??
              (message.senderId === sellerId ? sellerName ?? "Vendedor" : "Você"),
          }))
        );
      } catch (submitError) {
        setError(
          submitError instanceof Error
            ? submitError.message
            : "Não foi possível abrir o chat."
        );
      }
    };
    void load();
  }, [productId, sellerId, sellerName, user]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const content = draft.trim();
    if (!content || !conversationId || !user) return;

    try {
      const message = await api.sendMessage(
        conversationId,
        user.id === sellerId ? "" : sellerId,
        content
      );
      setMessages((current) => [
        ...current,
        {
          id: message.id,
          content: message.content,
          senderId: message.senderId,
          senderName: user.name,
        },
      ]);
      setDraft("");
      setError(null);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Não foi possível enviar a mensagem."
      );
    }
  };

  if (!user) return null;
  if (user.id === sellerId) {
    return (
      <p className="chat-demo-note">
        Use o botão Conversas para visualizar as mensagens dos interessados neste
        anúncio.
      </p>
    );
  }

  return (
    <div>
      <h3 style={{ margin: "0 0 16px" }}>
        Chat com {sellerName ?? "vendedor"}
      </h3>
      {error ? <p style={{ color: "crimson" }}>{error}</p> : null}
      <div className="chat-list">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`chat-bubble ${
              message.senderId === user.id ? "is-current" : "is-other"
            }`}
          >
            <strong>{message.senderName}</strong>
            <p style={{ margin: "6px 0 0" }}>{message.content}</p>
          </div>
        ))}
      </div>
      <form onSubmit={handleSubmit} className="chat-form">
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={`Mensagem para ${sellerName ?? "o vendedor"}`}
        />
        <button type="submit" className="primary-button">
          Enviar
        </button>
      </form>
    </div>
  );
}
