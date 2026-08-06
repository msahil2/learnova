import api from './api';
import {
  User, TokenPair, RegisterDto, LoginDto,
  Document, PaginatedResult,
  Chat, Message,
  Flashcard, Quiz, QuizResult, DifficultyLevel, QuizType,
  DashboardStats,
} from '@/types';

// ── Auth ─────────────────────────────────────────────────────────────────────
export const authApi = {
  register: (dto: RegisterDto) =>
    api.post<{ data: { user: User; tokens: TokenPair } }>('/auth/register', dto),

  login: (dto: LoginDto) =>
    api.post<{ data: { user: User; tokens: TokenPair } }>('/auth/login', dto),

  logout: () => api.post('/auth/logout'),

  refresh: (refreshToken: string) =>
    api.post<{ data: TokenPair }>('/auth/refresh', { refreshToken }),

  me: () => api.get<{ data: User }>('/auth/me'),
};

// ── Documents ────────────────────────────────────────────────────────────────
export const documentsApi = {
  upload: (file: File) => {
    const form = new FormData();
    form.append('pdf', file);
    return api.post<{ data: Document }>('/documents/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  list: (page = 1, limit = 20) =>
    api.get<{ data: PaginatedResult<Document> }>(`/documents?page=${page}&limit=${limit}`),

  get: (id: string) => api.get<{ data: Document }>(`/documents/${id}`),

  delete: (id: string) => api.delete(`/documents/${id}`),

  getPresignedUrl: (id: string) =>
    api.get<{ data: { url: string } }>(`/documents/${id}/url`),
};

// ── Chats ─────────────────────────────────────────────────────────────────────
export const chatsApi = {
  create: (documentId: string, title?: string) =>
    api.post<{ data: Chat }>('/chats', { documentId, title }),

  list: () => api.get<{ data: Chat[] }>('/chats'),

  get: (chatId: string) =>
    api.get<{ data: Chat & { messages: Message[] } }>(`/chats/${chatId}`),

  sendMessage: (chatId: string, question: string) =>
    api.post<{ data: { answer: string; sources: Array<{ content: string; chunkIndex: number; score: number }> } }>(
      `/chats/${chatId}/messages`,
      { question }
    ),

  delete: (chatId: string) => api.delete(`/chats/${chatId}`),
};

// ── Study Tools ───────────────────────────────────────────────────────────────
export const studyApi = {
  generateSummary: (documentId: string, format: 'paragraph' | 'bullets' = 'paragraph') =>
    api.post<{ data: { summary: string } }>('/study/summary', { documentId, format }),

  generateFlashcards: (documentId: string, count = 10) =>
    api.post<{ data: { flashcards: Flashcard[] } }>('/study/flashcards', { documentId, count }),

  generateBulletNotes: (documentId: string) =>
    api.post<{ data: { notes: string } }>('/study/bullet-notes', { documentId }),

  generateQuiz: (data: {
    documentId: string;
    type: QuizType;
    difficulty: DifficultyLevel;
    questionCount?: number;
  }) => api.post<{ data: Quiz }>('/study/quiz/generate', data),

  submitQuiz: (quizId: string, answers: number[], timeTakenSecs?: number) =>
    api.post<{ data: { result: QuizResult; score: number; total: number; percentage: number } }>(
      `/study/quiz/${quizId}/submit`,
      { answers, timeTakenSecs }
    ),

  getQuizzes: () => api.get<{ data: Quiz[] }>('/study/quizzes'),

  getQuizResults: () => api.get<{ data: QuizResult[] }>('/study/quiz-results'),
};

// ── Analytics ─────────────────────────────────────────────────────────────────
export const analyticsApi = {
  dashboard: () => api.get<{ data: DashboardStats }>('/analytics/dashboard'),
};

// ── Search ────────────────────────────────────────────────────────────────────
export interface SearchResult {
  documentId: string;
  documentTitle: string;
  chunkIndex: number;
  content: string;
  score: number;
  matchType: 'semantic' | 'keyword';
}

export interface SearchResponse {
  query: string;
  results: SearchResult[];
  totalResults: number;
  searchType: 'semantic' | 'keyword' | 'hybrid';
}

export const searchApi = {
  search: (q: string, mode: 'semantic' | 'keyword' | 'hybrid' = 'hybrid', topK = 8) =>
    api.get<{ data: SearchResponse }>(`/search?q=${encodeURIComponent(q)}&mode=${mode}&topK=${topK}`),
};
