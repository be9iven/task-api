import type { ColumnType, Generated, Insertable, Selectable, Updateable } from 'kysely';

export interface TaskTable {
  id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  due_date: string | null;
  tags: string; // JSON array stored as text
  created_at: string;
  updated_at: string;
}

export interface Database {
  tasks: TaskTable;
}

export type TaskRow = Selectable<TaskTable>;
export type NewTaskRow = Insertable<TaskTable>;
export type TaskRowUpdate = Updateable<TaskTable>;
