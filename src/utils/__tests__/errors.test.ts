import { describe, it, expect, vi } from 'vitest';
import { AppError, ValidationError, NotFoundError, ConflictError, formatSuccess } from '../errors.js';

describe('Error Classes', () => {
  describe('AppError', () => {
    it('should create an error with status code and message', () => {
      const error = new AppError(500, 'Internal error', 'INTERNAL_ERROR');

      expect(error.statusCode).toBe(500);
      expect(error.message).toBe('Internal error');
      expect(error.code).toBe('INTERNAL_ERROR');
      expect(error.name).toBe('AppError');
    });
  });

  describe('ValidationError', () => {
    it('should create a validation error with 400 status', () => {
      const error = new ValidationError('Invalid input');

      expect(error.statusCode).toBe(400);
      expect(error.message).toBe('Invalid input');
      expect(error.code).toBe('VALIDATION_ERROR');
      expect(error.name).toBe('ValidationError');
    });

    it('should include validation details', () => {
      const details = { field: 'name', issue: 'required' };
      const error = new ValidationError('Invalid input', details);

      expect(error.details).toEqual(details);
    });
  });

  describe('NotFoundError', () => {
    it('should create a not found error with 404 status', () => {
      const error = new NotFoundError('Project');

      expect(error.statusCode).toBe(404);
      expect(error.message).toBe('Project not found');
      expect(error.code).toBe('NOT_FOUND');
      expect(error.name).toBe('NotFoundError');
    });
  });

  describe('ConflictError', () => {
    it('should create a conflict error with 409 status', () => {
      const error = new ConflictError('Resource already exists');

      expect(error.statusCode).toBe(409);
      expect(error.message).toBe('Resource already exists');
      expect(error.code).toBe('CONFLICT');
      expect(error.name).toBe('ConflictError');
    });
  });
});

describe('formatSuccess', () => {
  it('should format data with success flag', () => {
    const data = { id: '123', name: 'Test' };
    const result = formatSuccess(data);

    expect(result).toEqual({
      success: true,
      data,
    });
  });

  it('should work with arrays', () => {
    const data = [{ id: '1' }, { id: '2' }];
    const result = formatSuccess(data);

    expect(result).toEqual({
      success: true,
      data,
    });
  });
});
