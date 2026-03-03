import type { TaskStatus } from './task.types.js';

const ALLOWED_TRANSITIONS: Record<TaskStatus, TaskStatus[]> = {
  todo: ['in_progress', 'cancelled'],
  in_progress: ['done', 'cancelled', 'todo'],
  done: ['in_progress'],
  cancelled: ['todo'],
};

export function isValidTransition(from: TaskStatus, to: TaskStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function getAllowedTransitions(from: TaskStatus): TaskStatus[] {
  return ALLOWED_TRANSITIONS[from];
}
