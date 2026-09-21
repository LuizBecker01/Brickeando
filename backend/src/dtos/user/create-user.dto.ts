export interface CreateUserDto {
  name?: string;
  email: string;
  cpf?: string | null;
  password: string;
  phone?: string | null;
  avatarUrl?: string | null;
  bio?: string | null;
  provider?: "LOCAL" | "GOOGLE";
  providerId?: string | null;
}
