import nodemailer from "nodemailer";

const getTransporter = () => {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT ?? 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    throw new Error("SMTP não configurado para recuperação de senha.");
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: process.env.SMTP_SECURE === "true",
    auth: { user, pass },
  });
};

export const sendPasswordResetEmail = async (
  email: string,
  resetUrl: string,
) => {
  const from = process.env.SMTP_FROM ?? process.env.SMTP_USER;

  if (!from) {
    throw new Error("SMTP_FROM não configurado para recuperação de senha.");
  }

  await getTransporter().sendMail({
    from,
    to: email,
    subject: "Redefinição de senha | Brickeando",
    text: `Recebemos uma solicitação para redefinir sua senha. Acesse este link, válido por 1 hora: ${resetUrl}`,
    html: `<p>Recebemos uma solicitação para redefinir sua senha.</p><p><a href="${resetUrl}">Criar nova senha</a></p><p>Este link é válido por 1 hora e pode ser usado uma única vez.</p>`,
  });
};
