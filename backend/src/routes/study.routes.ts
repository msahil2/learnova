import { Router } from 'express';
import { studyToolsController } from '../controllers/study-tools.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { generateQuizValidator, submitQuizValidator } from '../validators/quiz.validator';
import { body } from 'express-validator';

const router = Router();

router.use(authenticate);

// POST /api/study/summary
router.post(
  '/summary',
  [
    body('documentId').notEmpty().isUUID().withMessage('Valid document ID required'),
    body('format').optional().isIn(['paragraph', 'bullets']).withMessage('Format must be paragraph or bullets'),
  ],
  validate,
  studyToolsController.generateSummary.bind(studyToolsController)
);

// POST /api/study/flashcards
router.post(
  '/flashcards',
  [
    body('documentId').notEmpty().isUUID().withMessage('Valid document ID required'),
    body('count').optional().isInt({ min: 3, max: 20 }).toInt(),
  ],
  validate,
  studyToolsController.generateFlashcards.bind(studyToolsController)
);

// POST /api/study/bullet-notes
router.post(
  '/bullet-notes',
  [body('documentId').notEmpty().isUUID().withMessage('Valid document ID required')],
  validate,
  studyToolsController.generateBulletNotes.bind(studyToolsController)
);

// POST /api/study/quiz/generate
router.post(
  '/quiz/generate',
  generateQuizValidator,
  validate,
  studyToolsController.generateQuiz.bind(studyToolsController)
);

// POST /api/study/quiz/:quizId/submit
router.post(
  '/quiz/:quizId/submit',
  submitQuizValidator,
  validate,
  studyToolsController.submitQuiz.bind(studyToolsController)
);

// GET /api/study/quizzes
router.get('/quizzes', studyToolsController.getUserQuizzes.bind(studyToolsController));

// GET /api/study/quiz-results
router.get('/quiz-results', studyToolsController.getQuizResults.bind(studyToolsController));

export default router;
