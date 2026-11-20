import { useEffect, useState } from "react";
import { api } from "../../services/api";

interface UserSearchProps {
  onSelectUser: (userId: string) => void;
}

export function UserSearch({ onSelectUser }: UserSearchProps) {
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<Array<{ id: string; name: string; avatarUrl?: string | null }>>([]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      api.searchUsers(query).then(setUsers).catch(() => setUsers([]));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [query]);

  return (
    <div className="user-search">
      <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar usuário por nome ou e-mail" />
      <div className="user-search-results">
        {users.map((item) => (
          <button type="button" key={item.id} onClick={() => onSelectUser(item.id)}>
            {item.avatarUrl ? <img src={item.avatarUrl} alt="" /> : <span className="user-avatar-placeholder">{item.name.charAt(0).toUpperCase()}</span>}
            <strong>{item.name}</strong>
          </button>
        ))}
      </div>
    </div>
  );
}
