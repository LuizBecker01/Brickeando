import { useEffect, useState } from "react";
import { api, type PublicUserProfile } from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";

interface UserProfileProps {
  userId: string;
  onSelectProduct?: (productId: string) => void;
}

export function UserProfile({ userId, onSelectProduct }: UserProfileProps) {
  const { user } = useAuth();
  const [profile, setProfile] = useState<PublicUserProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [avatarDraft, setAvatarDraft] = useState("");
  const [bioDraft, setBioDraft] = useState("");

  useEffect(() => {
    api.getPublicUser(userId).then((loaded) => {
      setProfile(loaded);
      setAvatarDraft(loaded.avatarUrl ?? "");
      setBioDraft(loaded.bio ?? "");
    }).catch((error: unknown) => setError(error instanceof Error ? error.message : "Não foi possível carregar o perfil."));
  }, [userId]);

  const rate = async (value: number) => {
    try {
      setProfile(await api.rateUser(userId, value));
      setError(null);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Não foi possível avaliar.");
    }
  };

  const saveProfile = async () => {
    try {
      const updated = await api.updateUserProfile(userId, { avatarUrl: avatarDraft || null, bio: bioDraft });
      setProfile((current) => current ? { ...current, avatarUrl: updated.avatarUrl, bio: updated.bio } : current);
      setError(null);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Não foi possível salvar o perfil.");
    }
  };

  if (error) return <p style={{ color: "crimson" }}>{error}</p>;
  if (!profile) return <p>Carregando perfil...</p>;

  return (
    <div className="profile-panel">
      <div className="profile-header">
        {profile.avatarUrl ? <img src={profile.avatarUrl} alt="" className="profile-avatar" /> : <div className="profile-avatar profile-avatar-placeholder">{profile.name.charAt(0).toUpperCase()}</div>}
        <div>
          <h2>{profile.name}</h2>
          {profile.bio ? <p>{profile.bio}</p> : null}
          <div className="profile-rating"><strong>{profile.rating.average.toFixed(1)} ★</strong><span>{profile.rating.count} avaliação(ões)</span></div>
        </div>
      </div>

      {user?.id !== profile.id ? (
        <div className="rating-control">
          <span>Avaliar usuário:</span>
          {[1, 2, 3, 4, 5].map((value) => (
            <button key={value} type="button" className={profile.rating.viewerRating === value ? "is-active" : ""} onClick={() => void rate(value)} aria-label={`${value} estrelas`}>★</button>
          ))}
        </div>
      ) : null}

      <h3>Histórico de vendas</h3>
      {profile.soldProducts.length ? (
        <div className="sold-history">
          {profile.soldProducts.map((product) => (
            <button key={product.id} type="button" onClick={() => onSelectProduct?.(product.id)}>
              <img src={product.imageUrl ?? "https://placehold.co/160x120?text=Vendido"} alt="" />
              <span><strong>{product.title}</strong><small>R$ {Number(product.price).toFixed(2)}</small></span>
            </button>
          ))}
        </div>
      ) : <p>Este usuário ainda não possui vendas registradas.</p>}

      {user?.id === profile.id ? (
        <div className="profile-edit-form">
          <label>
            <span>URL da foto</span>
            <input value={avatarDraft} onChange={(event) => setAvatarDraft(event.target.value)} placeholder="https://..." />
          </label>
          <label>
            <span>Biografia</span>
            <textarea value={bioDraft} maxLength={500} onChange={(event) => setBioDraft(event.target.value)} placeholder="Conte um pouco sobre você" />
          </label>
          <button type="button" className="primary-button" onClick={() => void saveProfile()}>Salvar perfil</button>
        </div>
      ) : null}
    </div>
  );
}
