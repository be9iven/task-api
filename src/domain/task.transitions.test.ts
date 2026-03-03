import { describe, it, expect } from 'vitest';
import { isValidTransition, getAllowedTransitions } from './task.transitions.js';
import type { TaskStatus } from './task.types.js';

describe('isValidTransition', () => {
  const validCases: [TaskStatus, TaskStatus][] = [
    ['todo', 'in_progress'],
    ['todo', 'cancelled'],
    ['in_progress', 'done'],
    ['in_progress', 'cancelled'],
    ['in_progress', 'todo'],
    ['done', 'in_progress'],
    ['cancelled', 'todo'],
  ];

  for (const [from, to] of validCases) {
    it(`allows ${from} → ${to}`, () => {
      expect(isValidTransition(from, to)).toBe(true);
    });
  }

  const invalidCases: [TaskStatus, TaskStatus][] = [
    ['todo', 'done'],
    ['todo', 'todo'],
    ['done', 'todo'],
    ['done', 'cancelled'],
    ['done', 'done'],
    ['cancelled', 'in_progress'],
    ['cancelled', 'done'],
    ['cancelled', 'cancelled'],
  ];

  for (const [from, to] of invalidCases) {
    it(`rejects ${from} → ${to}`, () => {
      expect(isValidTransition(from, to)).toBe(false);
    });
  }
});

describe('getAllowedTransitions', () => {
  it('returns correct transitions for todo', () => {
    expect(getAllowedTransitions('todo')).toEqual(['in_progress', 'cancelled']);
  });

  it('returns correct transitions for in_progress', () => {
    expect(getAllowedTransitions('in_progress')).toEqual(['done', 'cancelled', 'todo']);
  });

  it('returns empty array for done', () => {
    expect(getAllowedTransitions('done')).toEqual(['in_progress']);
  });

  it('returns empty array for cancelled', () => {
    expect(getAllowedTransitions('cancelled')).toEqual(['todo']);
  });
});
