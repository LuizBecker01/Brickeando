import { prisma } from "../config/prisma";
import {
  CreateConversationDto,
  CreateMessageDto,
} from "../dtos/chat/create-message.dto";

const conversationInclude = {
  product: true,
  buyer: { select: { id: true, name: true, email: true } },
  seller: { select: { id: true, name: true, email: true } },
  messages: {
    orderBy: { createdAt: "asc" as const },
    include: {
      sender: { select: { id: true, name: true, email: true } },
      receiver: { select: { id: true, name: true, email: true } },
    },
  },
} as const;

export const chatRepository = {
  async findConversationByProductAndUsers(data: CreateConversationDto) {
    return prisma.conversation.findFirst({
      where: {
        productId: data.productId,
        buyerId: data.buyerId,
        sellerId: data.sellerId,
      },
      include: conversationInclude,
    });
  },

  async createConversation(data: CreateConversationDto) {
    return prisma.conversation.create({
      data: {
        productId: data.productId,
        buyerId: data.buyerId,
        sellerId: data.sellerId,
      },
      include: conversationInclude,
    });
  },

  async findConversationById(id: string) {
    return prisma.conversation.findUnique({
      where: { id },
      include: conversationInclude,
    });
  },

  async findConversationsByUser(userId: string) {
    return prisma.conversation.findMany({
      where: {
        OR: [{ buyerId: userId }, { sellerId: userId }],
        messages: { some: {} },
      },
      include: {
        product: true,
        buyer: { select: { id: true, name: true, email: true } },
        seller: { select: { id: true, name: true, email: true } },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
          include: {
            sender: { select: { id: true, name: true, email: true } },
          },
        },
      },
      orderBy: { updatedAt: "desc" },
    });
  },

  async findMessagesByConversationId(conversationId: string) {
    return prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: "asc" },
      include: {
        sender: { select: { id: true, name: true, email: true } },
        receiver: { select: { id: true, name: true, email: true } },
      },
    });
  },

  async createMessage(data: CreateMessageDto) {
    return prisma.message.create({
      data: {
        conversationId: data.conversationId,
        senderId: data.senderId,
        receiverId: data.receiverId,
        productId: data.productId ?? null,
        content: data.content.trim(),
      },
      include: {
        sender: { select: { id: true, name: true, email: true } },
        receiver: { select: { id: true, name: true, email: true } },
      },
    });
  },

  async incrementUnread(conversationId: string, recipientId: string) {
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
    });
    if (!conversation) return;
    await prisma.conversation.update({
      where: { id: conversationId },
      data:
        recipientId === conversation.buyerId
          ? { buyerUnread: { increment: 1 } }
          : { sellerUnread: { increment: 1 } },
    });
  },

  async markConversationRead(conversationId: string, userId: string) {
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
    });
    if (!conversation) return;
    await prisma.conversation.update({
      where: { id: conversationId },
      data:
        userId === conversation.buyerId
          ? { buyerUnread: 0 }
          : userId === conversation.sellerId
            ? { sellerUnread: 0 }
            : {},
    });
  },
};
