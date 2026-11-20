import { AppError } from "../errors/app-error";
import { HttpStatus } from "../errors/http-status";
import { chatRepository } from "../repositories/chat.repository";
import { productRepository } from "../repositories/product.repository";
import {
  CreateConversationDto,
  CreateMessageDto,
} from "../dtos/chat/create-message.dto";

export const chatService = {
  async getConversationsByUser(userId: string) {
    if (!userId) {
      throw new AppError(
        "Identificador do usuário obrigatório.",
        HttpStatus.BAD_REQUEST,
      );
    }

    return chatRepository.findConversationsByUser(userId);
  },

  async getMessagesByConversationId(conversationId: string, userId: string) {
    const conversation =
      await chatRepository.findConversationById(conversationId);

    if (!conversation) {
      throw new AppError("Conversa não encontrada.", HttpStatus.NOT_FOUND);
    }

    if (![conversation.buyerId, conversation.sellerId].includes(userId)) {
      throw new AppError(
        "O usuário não pertence a esta conversa.",
        HttpStatus.FORBIDDEN,
      );
    }

    await chatRepository.markConversationRead(conversationId, userId);
    return chatRepository.findMessagesByConversationId(conversationId);
  },

  async createConversation(data: CreateConversationDto) {
    if (!data.productId || !data.buyerId) {
      throw new AppError(
        "Produto e comprador são obrigatórios.",
        HttpStatus.BAD_REQUEST,
      );
    }

    const product = await productRepository.findById(data.productId);
    if (!product) {
      throw new AppError("Produto não encontrado.", HttpStatus.NOT_FOUND);
    }
    if (product.sellerId === data.buyerId) {
      throw new AppError(
        "O vendedor não pode iniciar conversa com o próprio anúncio.",
        HttpStatus.BAD_REQUEST,
      );
    }

    const secureData = {
      productId: data.productId,
      buyerId: data.buyerId,
      sellerId: product.sellerId,
    };

    const existingConversation =
      await chatRepository.findConversationByProductAndUsers(secureData);
    if (existingConversation) {
      return existingConversation;
    }

    return chatRepository.createConversation(secureData);
  },

  async sendMessage(data: CreateMessageDto) {
    if (
      !data.conversationId ||
      !data.senderId ||
      !data.receiverId ||
      !data.content?.trim()
    ) {
      throw new AppError(
        "Conversa, remetente, destinatário e conteúdo são obrigatórios.",
        HttpStatus.BAD_REQUEST,
      );
    }

    const conversation = await chatRepository.findConversationById(
      data.conversationId,
    );
    if (!conversation) {
      throw new AppError("Conversa não encontrada.", HttpStatus.NOT_FOUND);
    }

    const isParticipant = [
      conversation.buyerId,
      conversation.sellerId,
    ].includes(data.senderId);
    if (!isParticipant) {
      throw new AppError(
        "O usuário não pertence a esta conversa.",
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    const expectedReceiver =
      data.senderId === conversation.buyerId
        ? conversation.sellerId
        : conversation.buyerId;
    if (data.receiverId !== expectedReceiver) {
      throw new AppError(
        "Destinatário inválido para esta conversa.",
        HttpStatus.BAD_REQUEST,
      );
    }

    await chatRepository.markConversationRead(data.conversationId, data.senderId);
    await chatRepository.incrementUnread(data.conversationId, expectedReceiver);

    return chatRepository.createMessage({
      ...data,
      productId: conversation.productId,
    });
  },
};
