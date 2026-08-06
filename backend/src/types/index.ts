import { Request } from 'express';
import { DocumentStatus, DifficultyLevel, QuizType, MessageRole } from '@prisma/client';

// ── Re-export Prisma enums ──────────────────────────────────────────────────
export { DocumentStatus, DifficultyLevel, QuizType, MessageRole };

// ── Auth ───────────────────────────────────────────────────────────────────
export interface JwtPayload {
  userId: string;
  email: string;
  iat?: number;
  exp?: number;
}

export interface AuthenticatedRequest extends Request {
  user: JwtPayload;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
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

// ── Document ───────────────────────────────────────────────────────────────
export interface UploadedFile {
  fieldname: string;
  originalname: string;
  encoding: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export interface DocumentUploadResult {
  s3Key: string;
  s3Url: string;
  originalName: string;
}

export interface ChunkMetadata {
  documentId: string;
  chunkIndex: number;
  pageNumber?: number;
}

export interface TextChunk {
  content: string;
  metadata: ChunkMetadata;
}

// ── Chat / RAG ─────────────────────────────────────────────────────────────
export interface ChatMessageDto {
  question: string;
}

export interface RetrievedSource {
  content: string;
  chunkIndex: number;
  score: number;
}

export interface ChatResponse {
  answer: string;
  sources: RetrievedSource[];
}

// ── Study Tools ────────────────────────────────────────────────────────────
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

export interface QuizGenerateDto {
  documentId: string;
  type: QuizType;
  difficulty: DifficultyLevel;
  questionCount?: number;
}

export interface SummaryDto {
  documentId: string;
  format: 'paragraph' | 'bullets';
}

// ── Quiz Result ─────────────────────────────────────────────────────────────
export interface SubmitQuizDto {
  quizId: string;
  answers: number[];
  timeTakenSecs?: number;
}

// ── API Response wrapper ────────────────────────────────────────────────────
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: Record<string, string[]>;
}

// ── Pagination ──────────────────────────────────────────────────────────────
export interface PaginationQuery {
  page?: number;
  limit?: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ── Analytics ───────────────────────────────────────────────────────────────
export interface DashboardStats {
  totalDocuments: number;
  totalChats: number;
  totalQuizzes: number;
  avgQuizScore: number;
  recentActivity: ActivityItem[];
}

export interface ActivityItem {
  type: 'UPLOAD' | 'CHAT' | 'QUIZ';
  description: string;
  createdAt: Date;
}
