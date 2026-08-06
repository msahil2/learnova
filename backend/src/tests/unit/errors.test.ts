import {
  AppError,
  NotFoundError,
  UnauthorizedError,
  ForbiddenError,
  ValidationError,
  ConflictError,
  ServiceUnavailableError,
} from '../../utils/errors';

describe('Custom Error Classes', () => {
  describe('AppError', () => {
    it('should set message and statusCode', () => {
      const err = new AppError('Something broke', 500);
      expect(err.message).toBe('Something broke');
      expect(err.statusCode).toBe(500);
    });

    it('should be operational by default', () => {
      const err = new AppError('op error');
      expect(err.isOperational).toBe(true);
    });

    it('should inherit from Error', () => {
      const err = new AppError('test');
      expect(err instanceof Error).toBe(true);
    });

    it('should capture stack trace', () => {
      const err = new AppError('test');
      expect(err.stack).toBeDefined();
    });
  });

  describe('NotFoundError', () => {
    it('should have status 404', () => {
      expect(new NotFoundError().statusCode).toBe(404);
    });

    it('should include resource name in message', () => {
      const err = new NotFoundError('Document');
      expect(err.message).toContain('Document');
    });

    it('should default to "Resource" when no name given', () => {
      const err = new NotFoundError();
      expect(err.message).toContain('Resource');
    });
  });

  describe('UnauthorizedError', () => {
    it('should have status 401', () => {
      expect(new UnauthorizedError().statusCode).toBe(401);
    });

    it('should use custom message', () => {
      const err = new UnauthorizedError('Token expired');
      expect(err.message).toBe('Token expired');
    });
  });

  describe('ForbiddenError', () => {
    it('should have status 403', () => {
      expect(new ForbiddenError().statusCode).toBe(403);
    });
  });

  describe('ValidationError', () => {
    it('should have status 400', () => {
      expect(new ValidationError('Bad input').statusCode).toBe(400);
    });
  });

  describe('ConflictError', () => {
    it('should have status 409', () => {
      expect(new ConflictError('Duplicate email').statusCode).toBe(409);
    });
  });

  describe('ServiceUnavailableError', () => {
    it('should have status 503', () => {
      expect(new ServiceUnavailableError().statusCode).toBe(503);
    });
  });
});
