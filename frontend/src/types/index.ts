// ── API wrapper ─────────────────────────────────────────────────────────────
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: Record<string, string[]>;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ── Auth ─────────────────────────────────────────────────────────────────────
export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
}

export interface RegisterDto {
  name: string;
  email: string;
  password: string;
}

export interface LoginDto {
  email: string;
  password: string;
}

// ── Documents ────────────────────────────────────────────────────────────────
export type DocumentStatus = 'PROCESSING' | 'READY' | 'FAILED';

export interface Document {
  id: string;
  userId: string;
  title: string;
  originalName: string;
  s3Key: string;
  s3Url: string;
  status: DocumentStatus;
  pageCount: number | null;
  wordCount: number | null;
  faissIndexPath: string | null;
  createdAt: string;
  updatedAt: string;
}

// ── Chat ─────────────────────────────────────────────────────────────────────
export type MessageRole = 'USER' | 'ASSISTANT' | 'SYSTEM';

export interface Message {
  id: string;
  chatId: string;
  role: MessageRole;
  content: string;
  sources?: RetrievedSource[];
  createdAt: string;
}

export interface Chat {
  id: string;
  userId: string;
  documentId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  document?: { id: string; title: string };
  messages?: Message[];
}

export interface RetrievedSource {
  content: string;
  chunkIndex: number;
  score: number;
}

// ── Study Tools ──────────────────────────────────────────────────────────────
export type QuizType = 'MCQ' | 'FLASHCARD' | 'TRUE_FALSE';
export type DifficultyLevel = 'EASY' | 'MEDIUM' | 'HARD';

export interface Flashcard {
  front: string;
  back: string;
}

export interface McqQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface Quiz {
  id: string;
  userId: string;
  documentId: string;
  type: QuizType;
  title: string;
  questions: McqQuestion[];
  difficulty: DifficultyLevel;
  createdAt: string;
  document?: { title: string };
}

export interface GradedAnswer {
  questionIndex: number;
  userAnswer: number;
  correctAnswer: number;
  isCorrect: boolean;
  explanation: string;
}

export interface QuizResult {
  id: string;
  quizId: string;
  userId: string;
  score: number;
  total: number;
  percentage: number;
  answers: GradedAnswer[];
  timeTakenSecs: number | null;
  createdAt: string;
  quiz?: { title: string; type: QuizType };
}

// ── Analytics ────────────────────────────────────────────────────────────────
export interface ActivityItem {
  type: 'UPLOAD' | 'CHAT' | 'QUIZ';
  description: string;
  createdAt: string;
}

export interface DashboardStats {
  totalDocuments: number;
  totalChats: number;
  totalQuizzes: number;
  avgQuizScore: number;
  recentActivity: ActivityItem[];
}
