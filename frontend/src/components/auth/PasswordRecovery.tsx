import { FormEvent, useState } from "react";
import { api } from "../../services/api";

interface PasswordRecoveryProps {
  token?: string;
  onBack: () => void;
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function PasswordRecovery({ token, onBack }: PasswordRecoveryProps) {
  const isReset = Boolean(token);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setMessage(null);

    if (!isReset) {
      const normalizedEmail = email.trim().toLowerCase();
      if (!emailPattern.test(normalizedEmail)) {
        setError("Digite um e-mail válido.");
        return;
      }

      setIsSubmitting(true);
      try {
        const result = await api.requestPasswordReset(normalizedEmail);
        setMessage(result.message);
      } catch (submitError) {
        setError(
          submitError instanceof Error
            ? submitError.message
            : "Não foi possível solicitar a recuperação.",
        );
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    if (password !== confirmation) {
      setError("As senhas precisam ser iguais.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await api.resetPassword(token ?? "", password);
      setMessage(result.message);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Não foi possível redefinir a senha.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="auth-shell">
      <div className="auth-card">
        <h1>{isReset ? "Criar nova senha" : "Recuperar senha"}</h1>
        <p>
          {isReset
            ? "Escolha uma nova senha para voltar ao Brickeando."
            : "Digite seu e-mail e enviaremos um link para redefinir sua senha."}
        </p>

        <form className="auth-form" onSubmit={submit}>
          {!isReset ? (
            <label className="form-field">
              <span>E-mail</span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                placeholder="voce@exemplo.com"
                required
              />
            </label>
          ) : (
            <>
              <label className="form-field">
                <span>Nova senha</span>
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="new-password"
                  minLength={8}
                  placeholder="Mínimo 8, maiúscula e especial"
                  required
                />
              </label>
              <label className="form-field">
                <span>Confirmar nova senha</span>
                <input
                  type="password"
                  value={confirmation}
                  onChange={(event) => setConfirmation(event.target.value)}
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
              </label>
            </>
          )}

          <button
            type="submit"
            className="hero-button solid"
            disabled={isSubmitting}
          >
            {isSubmitting
              ? "Aguarde..."
              : isReset
                ? "Redefinir senha"
                : "Enviar link de recuperação"}
          </button>
        </form>

        {message ? <p className="auth-success">{message}</p> : null}
        {error ? <p className="auth-error">{error}</p> : null}

        <button type="button" className="auth-back-link" onClick={onBack}>
          Voltar para o login
        </button>
      </div>
    </main>
  );
}
