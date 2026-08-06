import { body, param } from 'express-validator';
import { QuizType, DifficultyLevel } from '../types';

export const generateQuizValidator = [
  body('documentId')
    .notEmpty().withMessage('Document ID is required')
    .isUUID().withMessage('Invalid document ID format'),

  body('type')
    .notEmpty().withMessage('Quiz type is required')
    .isIn(Object.values(QuizType)).withMessage('Invalid quiz type'),

  body('difficulty')
    .optional()
    .isIn(Object.values(DifficultyLevel)).withMessage('Invalid difficulty level'),

  body('questionCount')
    .optional()
    .isInt({ min: 3, max: 20 }).withMessage('Question count must be between 3 and 20')
    .toInt(),
];

export const submitQuizValidator = [
  param('quizId')
    .notEmpty().withMessage('Quiz ID is required')
    .isUUID().withMessage('Invalid quiz ID format'),

  body('answers')
    .isArray({ min: 1 }).withMessage('Answers must be a non-empty array')
    .custom((arr: unknown[]) => arr.every((a) => typeof a === 'number'))
    .withMessage('Each answer must be a number'),

  body('timeTakenSecs')
    .optional()
    .isInt({ min: 0 }).withMessage('Time taken must be a non-negative integer'),
];
