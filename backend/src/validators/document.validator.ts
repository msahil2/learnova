import { param, query } from 'express-validator';

export const documentIdValidator = [
  param('id')
    .notEmpty().withMessage('Document ID is required')
    .isUUID().withMessage('Invalid document ID format'),
];

export const paginationValidator = [
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('Page must be a positive integer')
    .toInt(),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50')
    .toInt(),
];
