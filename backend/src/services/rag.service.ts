import { chatRepository } from '../repositories/chat.repository';
import { documentRepository } from '../repositories/document.repository';
import { vectorStoreService } from './vector-store.service';
import { ollamaService } from './ollama.service';
import { NotFoundError, ForbiddenError, ValidationError } from '../utils/errors';
import { ChatResponse, RetrievedSource } from '../types';
import { logger } from '../config/logger';

const RAG_SYSTEM_PROMPT = `You are Learnova, an intelligent AI study assistant.
You help students understand their study materials clearly and thoroughly.
Answer the question using ONLY the context provided below.
If the answer is not in the context, say: "I couldn't find that in your notes."
Be concise, clear, and educational. Use bullet points when listing multiple items.`;

export class RagService {
  async createChat(userId: string, documentId: string, title?: string) {
    const document = await documentRepository.findByIdAndUserId(documentId, userId);
    if (!document) throw new NotFoundError('Document');

    if (document.status !== 'READY') {
      throw new ValidationError(
        'Document is still being processed. Please wait a moment and try again.'
      );
    }

    return chatRepository.create({ userId, documentId, title });
  }

  async askQuestion(
    chatId: string,
    userId: string,
    question: string
  ): Promise<ChatResponse> {
    const chat = await chatRepository.findByIdAndUserId(chatId, userId);
    if (!chat) throw new NotFoundError('Chat');

    const document = await documentRepository.findById(chat.documentId);
    if (!document) throw new NotFoundError('Document');

    if (document.status !== 'READY') {
      throw new ValidationError('Document processing is incomplete.');
    }

    // Save user message
    await chatRepository.addMessage({
      chatId,
      role: 'USER',
      content: question,
    });

    // Retrieve relevant chunks
    const sources: RetrievedSource[] = await vectorStoreService.retrieve(
      question,
      chat.documentId
    );

    // Build context from retrieved chunks
    const context = sources
      .map((s, i) => `[Chunk ${i + 1}]: ${s.content}`)
      .join('\n\n');

    // Build full prompt
    const prompt = `${RAG_SYSTEM_PROMPT}

--- CONTEXT FROM NOTES ---
${context}
--- END CONTEXT ---

Student's question: ${question}

Answer:`;

    logger.debug(`[RAG] Generating answer for chat ${chatId}`);

    const answer = await ollamaService.generate(prompt);

    // Save assistant message with sources
    await chatRepository.addMessage({
      chatId,
      role: 'ASSISTANT',
      content: answer,
      sources,
    });

    // Auto-title chat from first question
    const existingMessages = await chatRepository.getMessages(chatId);
    if (existingMessages.filter((m) => m.role === 'USER').length === 1) {
      const autoTitle = question.length > 60 ? question.slice(0, 57) + '…' : question;
      await chatRepository.updateTitle(chatId, autoTitle);
    }

    return { answer, sources };
  }

  async getChatHistory(chatId: string, userId: string) {
    const chat = await chatRepository.findByIdAndUserId(chatId, userId);
    if (!chat) throw new NotFoundError('Chat');

    return chatRepository.findByIdWithMessages(chatId);
  }

  async getUserChats(userId: string) {
    return chatRepository.findByUserId(userId);
  }

  async deleteChat(chatId: string, userId: string): Promise<void> {
    const chat = await chatRepository.findByIdAndUserId(chatId, userId);
    if (!chat) throw new NotFoundError('Chat');
    await chatRepository.delete(chatId);
  }
}

export const ragService = new RagService();
