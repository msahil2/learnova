import { quizRepository } from '../repositories/quiz.repository';
import { documentRepository } from '../repositories/document.repository';
import { vectorStoreService } from './vector-store.service';
import { ollamaService } from './ollama.service';
import { NotFoundError, ValidationError } from '../utils/errors';
import {
  QuizGenerateDto,
  SummaryDto,
  SubmitQuizDto,
  Flashcard,
  McqQuestion,
  DifficultyLevel,
} from '../types';
import { logger } from '../config/logger';

export class StudyToolsService {
  // ─── Helpers ─────────────────────────────────────────────────────────────────

  private async getDocumentContext(documentId: string, userId: string): Promise<string> {
    const document = await documentRepository.findByIdAndUserId(documentId, userId);
    if (!document) throw new NotFoundError('Document');
    if (document.status !== 'READY') {
      throw new ValidationError('Document is still being processed.');
    }
    // Retrieve broad context (high topK for study tools)
    const chunks = await vectorStoreService.retrieve(
      'summarize main concepts topics key ideas',
      documentId,
      10
    );
    return chunks.map((c) => c.content).join('\n\n');
  }

  private parseJsonFromLlm<T>(raw: string): T {
    // Strip markdown code fences if LLM wraps JSON in them
    const cleaned = raw.replace(/```json\n?/gi, '').replace(/```\n?/gi, '').trim();
    return JSON.parse(cleaned) as T;
  }

  // ─── Summary ──────────────────────────────────────────────────────────────────

  async generateSummary(userId: string, dto: SummaryDto): Promise<string> {
    const context = await this.getDocumentContext(dto.documentId, userId);

    const formatInstruction =
      dto.format === 'bullets'
        ? 'Format as a structured bullet-point list with clear headings for each major topic.'
        : 'Format as clear, flowing paragraphs.';

    const prompt = `You are an expert academic tutor. Summarize the following study material.
${formatInstruction}
Cover: main topics, key definitions, important facts, and conclusions.
Keep it concise but comprehensive.

STUDY MATERIAL:
${context}

SUMMARY:`;

    return ollamaService.generate(prompt, 0.2);
  }

  // ─── Flashcards ───────────────────────────────────────────────────────────────

  async generateFlashcards(
    userId: string,
    documentId: string,
    count = 10
  ): Promise<Flashcard[]> {
    const context = await this.getDocumentContext(documentId, userId);

    const prompt = `You are an expert tutor creating study flashcards.
Generate exactly ${count} flashcards from the study material below.
Return ONLY a valid JSON array. No explanation. No markdown.
Format:
[
  { "front": "Question or term here", "back": "Answer or definition here" },
  ...
]

STUDY MATERIAL:
${context}

JSON:`;

    const raw = await ollamaService.generate(prompt, 0.4);
    return this.parseJsonFromLlm<Flashcard[]>(raw);
  }

  // ─── MCQ Generation ──────────────────────────────────────────────────────────

  async generateQuiz(userId: string, dto: QuizGenerateDto) {
    const context = await this.getDocumentContext(dto.documentId, userId);
    const questionCount = dto.questionCount ?? 5;

    const difficultyGuide: Record<DifficultyLevel, string> = {
      EASY: 'simple recall and basic comprehension questions',
      MEDIUM: 'application and analysis questions requiring understanding',
      HARD: 'synthesis and evaluation questions requiring deep understanding',
    };

    const prompt = `You are an expert educator creating a multiple choice quiz.
Generate exactly ${questionCount} ${difficultyGuide[dto.difficulty ?? 'MEDIUM']} from the material below.
Return ONLY a valid JSON array. No explanation. No markdown.
Format:
[
  {
    "question": "Question text here?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctIndex": 0,
    "explanation": "Why this answer is correct"
  }
]

STUDY MATERIAL:
${context}

JSON:`;

    const raw = await ollamaService.generate(prompt, 0.5);
    const questions = this.parseJsonFromLlm<McqQuestion[]>(raw);

    // Persist quiz to DB
    const document = await documentRepository.findByIdAndUserId(dto.documentId, userId);
    const quiz = await quizRepository.create({
      userId,
      documentId: dto.documentId,
      type: dto.type,
      title: `${document?.title ?? 'Document'} Quiz`,
      questions,
      difficulty: dto.difficulty ?? 'MEDIUM',
    });

    return quiz;
  }

  // ─── Submit Quiz ──────────────────────────────────────────────────────────────

  async submitQuiz(userId: string, dto: SubmitQuizDto) {
    const quiz = await quizRepository.findById(dto.quizId);
    if (!quiz) throw new NotFoundError('Quiz');

    const questions = quiz.questions as unknown as McqQuestion[];
    let score = 0;

    const gradedAnswers = questions.map((q, i) => {
      const userAnswer = dto.answers[i] ?? -1;
      const isCorrect = userAnswer === q.correctIndex;
      if (isCorrect) score++;
      return {
        questionIndex: i,
        userAnswer,
        correctAnswer: q.correctIndex,
        isCorrect,
        explanation: q.explanation,
      };
    });

    const total = questions.length;
    const percentage = Math.round((score / total) * 100);

    const result = await quizRepository.createResult({
      quizId: dto.quizId,
      userId,
      score,
      total,
      percentage,
      answers: gradedAnswers,
      timeTakenSecs: dto.timeTakenSecs,
    });

    return { result, score, total, percentage, gradedAnswers };
  }

  // ─── Bullet Notes ─────────────────────────────────────────────────────────────

  async generateBulletNotes(userId: string, documentId: string): Promise<string> {
    return this.generateSummary(userId, { documentId, format: 'bullets' });
  }

  // ─── Quiz History ─────────────────────────────────────────────────────────────

  async getUserQuizzes(userId: string) {
    return quizRepository.findByUserId(userId);
  }

  async getQuizResults(userId: string) {
    return quizRepository.findResultsByUserId(userId);
  }
}

export const studyToolsService = new StudyToolsService();
