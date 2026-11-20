import axios from "axios";

export interface ProductApiResponse {
  id: string;
  title: string;
  description: string;
  price: number | string;
  imageUrl?: string | null;
  status: "DISPONIVEL" | "RESERVADO" | "VENDIDO";
  condition: "NOVO" | "SEMINOVO" | "USADO" | "PARA_REPARO";
  locationName?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  seller?: { id: string; name: string; email?: string };
  categories?: Array<{
    id?: string;
    name?: string;
    category?: { id: string; name: string };
  }>;
  images?: Array<{ id: string; url: string; altText?: string | null }>;
}

export interface ProductFilters {
  categoryId?: string;
  minPrice?: number;
  maxPrice?: number;
  locationName?: string;
  latitude?: number;
  longitude?: number;
  radiusKm?: number;
  search?: string;
}

export interface AuthSessionResponse {
  token: string;
  user: {
    id: string;
    name: string;
    cpf?: string;
    email?: string;
    avatarUrl?: string | null;
    provider?: "LOCAL" | "GOOGLE";
  };
}

type ProductWritePayload = {
  title: string;
  description: string;
  price: number;
  imageUrl?: string | null;
  imageUrls?: string[];
  locationName?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  categoryIds?: string[];
  condition?: "NOVO" | "SEMINOVO" | "USADO" | "PARA_REPARO";
  status?: "DISPONIVEL" | "RESERVADO" | "VENDIDO";
};

type CreateProductPayload = ProductWritePayload & {
  sellerId?: string;
};

type UpdateProductPayload = Partial<ProductWritePayload>;

const apiClient = axios.create({
  baseURL:
    (import.meta.env.VITE_API_URL as string | undefined) ??
    "http://localhost:777/api",
  headers: { "Content-Type": "application/json" },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("@Brickeando:token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("@Brickeando:token");
      localStorage.removeItem("@Brickeando:user");
      localStorage.removeItem("brickeando_session");
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  },
);

const getErrorMessage = (error: unknown, fallback: string) => {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    const validationErrors = error.response?.data?.details?.errors;
    if (Array.isArray(validationErrors)) {
      return validationErrors.join(" ");
    }
    return typeof message === "string" ? message : fallback;
  }
  return error instanceof Error ? error.message : fallback;
};

export const api = {
  async getProducts(filters?: ProductFilters): Promise<ProductApiResponse[]> {
    const { data } = await apiClient.get<ProductApiResponse[]>("/products", {
      params: filters,
    });
    return data;
  },

  async getCategories(): Promise<
    Array<{ id: string; name: string; slug: string }>
  > {
    const { data } =
      await apiClient.get<Array<{ id: string; name: string; slug: string }>>(
        "/categories",
      );
    return data;
  },

  async getProductById(id: string): Promise<ProductApiResponse> {
    const { data } = await apiClient.get<ProductApiResponse>(`/products/${id}`);
    return data;
  },

  async createProduct(
    payload: CreateProductPayload,
  ): Promise<ProductApiResponse> {
    try {
      const { data } = await apiClient.post<ProductApiResponse>(
        "/products",
        payload,
      );
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Erro ao cadastrar o produto."));
    }
  },

  async updateProduct(
    productId: string,
    payload: UpdateProductPayload,
  ): Promise<ProductApiResponse> {
    try {
      const { data } = await apiClient.put<ProductApiResponse>(
        `/products/${productId}`,
        payload,
      );
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Erro ao atualizar o produto."));
    }
  },

  async deleteProduct(productId: string): Promise<void> {
    try {
      await apiClient.delete(`/products/${productId}`);
    } catch (error) {
      throw new Error(getErrorMessage(error, "Erro ao excluir o produto."));
    }
  },

  async registerLocal(payload: {
    email: string;
    password: string;
    name?: string;
  }): Promise<AuthSessionResponse> {
    try {
      const { data } = await apiClient.post<AuthSessionResponse>(
        "/users/register",
        payload,
      );
      return data;
    } catch (error) {
      throw new Error(
        getErrorMessage(error, "Não foi possível criar a conta."),
      );
    }
  },

  async loginLocal(payload: {
    email: string;
    password: string;
  }): Promise<AuthSessionResponse> {
    try {
      const { data } = await apiClient.post<AuthSessionResponse>(
        "/users/login",
        payload,
      );
      return data;
    } catch (error) {
      throw new Error(
        getErrorMessage(error, "Não foi possível entrar no sistema."),
      );
    }
  },

  async requestPasswordReset(email: string): Promise<{ message: string }> {
    try {
      const { data } = await apiClient.post<{ message: string }>(
        "/users/forgot-password",
        { email },
      );
      return data;
    } catch (error) {
      throw new Error(
        getErrorMessage(error, "Não foi possível solicitar a recuperação."),
      );
    }
  },

  async resetPassword(
    token: string,
    password: string,
  ): Promise<{ message: string }> {
    try {
      const { data } = await apiClient.post<{ message: string }>(
        "/users/reset-password",
        { token, password },
      );
      return data;
    } catch (error) {
      throw new Error(
        getErrorMessage(error, "Não foi possível redefinir a senha."),
      );
    }
  },

  async googleLogin(credential: string): Promise<AuthSessionResponse> {
    const { data } = await apiClient.post<AuthSessionResponse>(
      "/users/google",
      { credential },
    );
    return data;
  },

  async getUserProfile(userId: string): Promise<PublicUserProfile> {
    const { data } = await apiClient.get<PublicUserProfile>(`/users/${userId}`);
    return data;
  },

  async updateUserProfile(
    userId: string,
    payload: Partial<PublicUserProfile>,
  ): Promise<PublicUserProfile> {
    const { data } = await apiClient.put<PublicUserProfile>(
      "/users/me",
      payload,
    );
    return data;
  },

  async getPublicUser(userId: string): Promise<PublicUserProfile> {
    const { data } = await apiClient.get<PublicUserProfile>(`/users/${userId}`);
    return data;
  },

  async rateUser(userId: string, value: number): Promise<PublicUserProfile> {
    const { data } = await apiClient.post<PublicUserProfile>(`/users/${userId}/rating`, { value });
    return data;
  },

  async getConversations(userId: string): Promise<ChatConversation[]> {
    const { data } = await apiClient.get<ChatConversation[]>(`/chat/conversations/${userId}`);
    return data;
  },

  async createConversation(productId: string, sellerId: string): Promise<ChatConversation> {
    const { data } = await apiClient.post<ChatConversation>("/chat/conversations", { productId, sellerId });
    return data;
  },

  async getMessages(conversationId: string): Promise<ChatMessage[]> {
    const { data } = await apiClient.get<ChatMessage[]>(`/chat/conversations/${conversationId}/messages`);
    return data;
  },

  async sendMessage(conversationId: string, receiverId: string, content: string): Promise<ChatMessage> {
    const { data } = await apiClient.post<ChatMessage>("/chat/messages", { conversationId, receiverId, content });
    return data;
  },

  async searchUsers(search: string): Promise<Array<{ id: string; name: string; email?: string; avatarUrl?: string | null; bio?: string | null }>> {
    const { data } = await apiClient.get<Array<{ id: string; name: string; email?: string; avatarUrl?: string | null; bio?: string | null }>>("/users/search", { params: { search } });
    return data;
  },
};

export interface PublicUserProfile {
  id: string;
  name: string;
  email?: string;
  avatarUrl?: string | null;
  bio?: string | null;
  phone?: string | null;
  createdAt: string;
  soldProducts: Array<{ id: string; title: string; price: number | string; imageUrl?: string | null; status: string; updatedAt: string }>;
  rating: { average: number; count: number; viewerRating: number | null };
}

export interface ChatConversation {
  id: string;
  status: "OPEN" | "CLOSED";
  buyerUnread: number;
  sellerUnread: number;
  product: ProductApiResponse;
  buyer: { id: string; name: string; email?: string };
  seller: { id: string; name: string; email?: string };
  messages: Array<{ id: string; content: string; senderId: string; sender?: { id: string; name: string } }>;
}

export interface ChatMessage {
  id: string;
  content: string;
  senderId: string;
  receiverId: string;
  sender?: { id: string; name: string };
}
