import { useState } from "react";
import { api } from "../../services/api";
import { PasswordRecovery } from "./PasswordRecovery";

interface LoginScreenProps {
  onLogin: (session: {
    token: string;
    user: { id: string; name: string; email: string; cpf?: string };
  }) => void;
  authError?: string | null;
}

const passwordRequirements = [
  {
    label: "Pelo menos 8 caracteres",
    test: (value: string) => value.length >= 8,
  },
  {
    label: "Uma letra maiúscula",
    test: (value: string) => /[A-Z]/.test(value),
  },
  {
    label: "Uma letra minúscula",
    test: (value: string) => /[a-z]/.test(value),
  },
  { label: "Um número", test: (value: string) => /[0-9]/.test(value) },
  {
    label: "Um caractere especial",
    test: (value: string) => /[!@#$%^&*(),.?":{}|<>]/.test(value),
  },
];

export function LoginScreen({ onLogin, authError }: LoginScreenProps) {
  const resetToken = new URLSearchParams(window.location.search).get("reset");
  const [isRecoveryOpen, setIsRecoveryOpen] = useState(Boolean(resetToken));
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [name, setName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (isRecoveryOpen) {
    return (
      <PasswordRecovery
        token={resetToken ?? undefined}
        onBack={() => {
          window.history.replaceState({}, "", window.location.pathname);
          setIsRecoveryOpen(false);
        }}
      />
    );
  }

  const submit = async () => {
    const normalizedEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Digite um e-mail válido.");
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const data =
        mode === "login"
          ? await api.loginLocal({ email: normalizedEmail, password })
          : await api.registerLocal({
              email: normalizedEmail,
              password,
              name: name.trim() || undefined,
            });

      onLogin({
        token: data.token,
        user: {
          id: data.user.id,
          name: data.user.name,
          email: data.user.email ?? "",
          cpf: data.user.cpf,
        },
      });
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Não foi possível entrar.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="auth-shell">
      <div className="auth-card">
        <h1>Entrar no Brickeando</h1>
        <p>
          Para anunciar ou conversar com vendedores, você precisa estar logado.
        </p>

        <div className="auth-toggle">
          <button
            type="button"
            className={mode === "login" ? "auth-tab active" : "auth-tab"}
            onClick={() => setMode("login")}
          >
            Entrar
          </button>
          <button
            type="button"
            className={mode === "register" ? "auth-tab active" : "auth-tab"}
            onClick={() => setMode("register")}
          >
            Criar conta
          </button>
        </div>

        <div className="auth-form">
          {mode === "register" ? (
            <label className="form-field">
              <span>Nome</span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Opcional"
              />
            </label>
          ) : null}

          <label className="form-field">
            <span>E-mail</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              placeholder="voce@exemplo.com"
            />
          </label>

          <label className="form-field">
            <span>Senha</span>
            <div className="password-input-wrap">
              <input
                type={isPasswordVisible ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={mode === "register" ? 8 : undefined}
                autoComplete={
                  mode === "register" ? "new-password" : "current-password"
                }
                placeholder={
                  mode === "register"
                    ? "Mínimo 8, maiúscula e especial"
                    : "Digite sua senha"
                }
              />
              <button
                type="button"
                className="password-visibility-button"
                aria-label={
                  isPasswordVisible ? "Ocultar senha" : "Mostrar senha"
                }
                aria-pressed={isPasswordVisible}
                onClick={() => setIsPasswordVisible((current) => !current)}
              >
                <span className="password-eye" aria-hidden="true" />
              </button>
            </div>
            {mode === "register" ? (
              <ul
                className="password-requirements"
                aria-label="Requisitos da senha"
              >
                {passwordRequirements.map((requirement) => {
                  const isValid = requirement.test(password);

                  return (
                    <li
                      key={requirement.label}
                      className={isValid ? "is-valid" : "is-invalid"}
                    >
                      <span aria-hidden="true">{isValid ? "✓" : "!"}</span>
                      {requirement.label}
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </label>

          {mode === "login" ? (
            <button
              type="button"
              className="auth-forgot-link"
              onClick={() => setIsRecoveryOpen(true)}
            >
              Esqueci minha senha
            </button>
          ) : null}

          <button
            type="button"
            className="hero-button solid auth-demo"
            onClick={submit}
            disabled={isSubmitting}
          >
            {isSubmitting
              ? "Aguarde..."
              : mode === "login"
                ? "Entrar"
                : "Criar conta"}
          </button>
        </div>

        {error || authError ? (
          <p className="auth-error">{error ?? authError}</p>
        ) : null}
      </div>
    </main>
  );
}
