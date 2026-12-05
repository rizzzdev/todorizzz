import type { TaskAttachment } from '../attachments/types';

/**
 * Kuadran Matriks Eisenhower selaras Prisma TaskQuadrant enum
 */
export type TaskQuadrant = 'DO_FIRST' | 'SCHEDULE' | 'DELEGATE' | 'ELIMINATE';

/**
 * Status Tugas selaras Prisma TaskStatus enum
 */
export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE' | 'CANCELLED';

/**
 * Entitas Task murni selaras model Task pada prisma/schema.prisma
 */
export interface Task {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  quadrant: TaskQuadrant;
  status: TaskStatus;
  dueDate: Date | string | null;
  completedAt: Date | string | null;
  sortOrder: number;

  // Audit Timestamps
  createdAt: Date | string;
  updatedAt: Date | string;
  deletedAt: Date | string | null;

  // Actor Attribution
  createdBy: string | null;
  updatedBy: string | null;
  deletedBy: string | null;

  // Relations
  attachments?: TaskAttachment[];
}

export interface QuadrantMeta {
  code: TaskQuadrant;
  title: string;
  subtitle: string;
  badgeClass: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
  accentClass: string;
  icon: string;
}

export const QUADRANT_DEFINITIONS: Record<TaskQuadrant, QuadrantMeta> = {
  DO_FIRST: {
    code: 'DO_FIRST',
    title: 'Lakukan Segera',
    subtitle: 'Mendesak & Penting',
    badgeClass: 'bg-q1-bg text-q1-text border border-q1-border',
    bgClass: 'bg-q1-bg',
    borderClass: 'border-q1-border',
    textClass: 'text-q1-text',
    accentClass: 'bg-q1-accent text-white',
    icon: 'priority_high'
  },
  SCHEDULE: {
    code: 'SCHEDULE',
    title: 'Jadwalkan',
    subtitle: 'Penting, Tidak Mendesak',
    badgeClass: 'bg-q2-bg text-q2-text border border-q2-border',
    bgClass: 'bg-q2-bg',
    borderClass: 'border-q2-border',
    textClass: 'text-q2-text',
    accentClass: 'bg-q2-accent text-white',
    icon: 'event'
  },
  DELEGATE: {
    code: 'DELEGATE',
    title: 'Delegasikan',
    subtitle: 'Mendesak, Tidak Penting',
    badgeClass: 'bg-q3-bg text-q3-text border border-q3-border',
    bgClass: 'bg-q3-bg',
    borderClass: 'border-q3-border',
    textClass: 'text-q3-text',
    accentClass: 'bg-q3-accent text-white',
    icon: 'group'
  },
  ELIMINATE: {
    code: 'ELIMINATE',
    title: 'Eliminasi',
    subtitle: 'Tidak Mendesak & Tidak Penting',
    badgeClass: 'bg-q4-bg text-q4-text border border-q4-border',
    bgClass: 'bg-q4-bg',
    borderClass: 'border-q4-border',
    textClass: 'text-q4-text',
    accentClass: 'bg-q4-accent text-white',
    icon: 'delete_sweep'
  }
};
