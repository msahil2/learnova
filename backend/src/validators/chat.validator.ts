import { body, param } from 'express-validator';

export const createChatValidator = [
  body('documentId')
    .notEmpty().withMessage('Document ID is required')
    .isUUID().withMessage('Invalid document ID format'),

  body('title')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Title must not exceed 100 characters'),
];

export const sendMessageValidator = [
  param('chatId')
    .notEmpty().withMessage('Chat ID is required')
    .isUUID().withMessage('Invalid chat ID format'),

  body('question')
    .trim()
    .notEmpty().withMessage('Question is required')
    .isLength({ min: 2, max: 2000 }).withMessage('Question must be 2–2000 characters'),
];

export const chatIdValidator = [
  param('chatId')
    .notEmpty().withMessage('Chat ID is required')
    .isUUID().withMessage('Invalid chat ID format'),
];
