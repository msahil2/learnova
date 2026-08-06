import { Chat, Message, MessageRole } from '@prisma/client';
import prisma from '../config/database';

export type ChatWithMessages = Chat & { messages: Message[] };
export type ChatWithDocument = Chat & { document: { title: string; id: string } };

export class ChatRepository {
  async create(data: {
    userId: string;
    documentId: string;
    title?: string;
  }): Promise<Chat> {
    return prisma.chat.create({
      data: {
        userId: data.userId,
        documentId: data.documentId,
        title: data.title ?? 'New Chat',
      },
    });
  }

  async findById(id: string): Promise<Chat | null> {
    return prisma.chat.findUnique({ where: { id } });
  }

  async findByIdWithMessages(id: string): Promise<ChatWithMessages | null> {
    return prisma.chat.findUnique({
      where: { id },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    });
  }

  async findByUserId(userId: string): Promise<ChatWithDocument[]> {
    return prisma.chat.findMany({
      where: { userId },
      include: { document: { select: { id: true, title: true } } },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async findByIdAndUserId(id: string, userId: string): Promise<Chat | null> {
    return prisma.chat.findFirst({ where: { id, userId } });
  }

  async updateTitle(id: string, title: string): Promise<Chat> {
    return prisma.chat.update({ where: { id }, data: { title } });
  }

  async delete(id: string): Promise<Chat> {
    return prisma.chat.delete({ where: { id } });
  }

  async addMessage(data: {
    chatId: string;
    role: MessageRole;
    content: string;
    sources?: object;
  }): Promise<Message> {
    const message = await prisma.message.create({
      data: {
        chatId: data.chatId,
        role: data.role,
        content: data.content,
        sources: data.sources ?? undefined,
      },
    });

    // Bump chat updatedAt
    await prisma.chat.update({
      where: { id: data.chatId },
      data: { updatedAt: new Date() },
    });

    return message;
  }

  async getMessages(chatId: string): Promise<Message[]> {
    return prisma.message.findMany({
      where: { chatId },
      orderBy: { createdAt: 'asc' },
    });
  }

  async countByUserId(userId: string): Promise<number> {
    return prisma.chat.count({ where: { userId } });
  }
}

export const chatRepository = new ChatRepository();
