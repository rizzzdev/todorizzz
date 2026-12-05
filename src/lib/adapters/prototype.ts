import type { AppAdapters } from './types';
import { IndexedDbTaskAdapter } from './tasks/indexeddb-task.adapter';
import { IndexedDbAttachmentAdapter } from './attachments/indexeddb-attachment.adapter';
import { IndexedDbAuthAdapter } from './auth/indexeddb-auth.adapter';
import { IndexedDbFileStorageAdapter } from './storage/indexeddb-file.adapter';
import { MockTaskLifecycleAdapter } from './lifecycle/mock-task-lifecycle.adapter';
import { getDb, resetEntireDatabase } from './indexeddb-base';
import type { Task } from '../modules/tasks/types';
import type { User } from '../modules/auth/types';
import type { TaskAttachment } from '../modules/attachments/types';

/**
 * Inisialisasi data seed dummy awal jika database masih kosong
 */
export async function seedPrototypeData(): Promise<void> {
  if (typeof window === 'undefined') return;

  try {
    const db = await getDb();
    const existingTasks = await db.getAll('tasks');
    if (existingTasks.length > 0) return; // Sudah memiliki data

    const now = new Date();
    const nowIso = now.toISOString();

    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(17, 0, 0, 0);

    const nextWeek = new Date(now);
    nextWeek.setDate(nextWeek.getDate() + 7);
    nextWeek.setHours(12, 0, 0, 0);

    const userId = 'user_demo_default';

    // 1. Seed User
    const demoUser: User = {
      id: userId,
      username: 'demo_user',
      fullName: 'Demo User',
      email: 'demo@eisenhower.local',
      passwordHash: 'argon2id_mock_hash',
      role: 'USER',
      createdAt: nowIso,
      updatedAt: nowIso,
      deletedAt: null,
      createdBy: 'system',
      updatedBy: 'system',
      deletedBy: null
    };
    await db.put('users', demoUser);

    // 2. Seed Tasks Across 4 Quadrants
    const initialTasks: Task[] = [
      {
        id: 'task_seed_1',
        userId,
        title: 'Selesaikan Laporan Pajak Tahunan',
        description: 'Rekap seluruh bukti potong PPh 21 dan kirimkan ke konsultan pajak.',
        quadrant: 'DO_FIRST',
        status: 'IN_PROGRESS',
        dueDate: tomorrow.toISOString(),
        completedAt: null,
        sortOrder: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
        deletedAt: null,
        createdBy: userId,
        updatedBy: userId,
        deletedBy: null
      },
      {
        id: 'task_seed_2',
        userId,
        title: 'Perbaiki Crash Login di Safari Mobile',
        description: 'Investigasi isu cookie sameSite di WebKit engine.',
        quadrant: 'DO_FIRST',
        status: 'TODO',
        dueDate: tomorrow.toISOString(),
        completedAt: null,
        sortOrder: 1,
        createdAt: nowIso,
        updatedAt: nowIso,
        deletedAt: null,
        createdBy: userId,
        updatedBy: userId,
        deletedBy: null
      },
      {
        id: 'task_seed_3',
        userId,
        title: 'Rancang Arsitektur Sistem Q4',
        description: 'Susun dokumen RFC untuk migrasi arsitektur event-driven.',
        quadrant: 'SCHEDULE',
        status: 'TODO',
        dueDate: nextWeek.toISOString(),
        completedAt: null,
        sortOrder: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
        deletedAt: null,
        createdBy: userId,
        updatedBy: userId,
        deletedBy: null
      },
      {
        id: 'task_seed_4',
        userId,
        title: 'Olahraga Pagi 30 Menit',
        description: 'Lari santai di taman kota menjaga kebugaran tubuh.',
        quadrant: 'SCHEDULE',
        status: 'TODO',
        dueDate: tomorrow.toISOString(),
        completedAt: null,
        sortOrder: 1,
        createdAt: nowIso,
        updatedAt: nowIso,
        deletedAt: null,
        createdBy: userId,
        updatedBy: userId,
        deletedBy: null
      },
      {
        id: 'task_seed_5',
        userId,
        title: 'Konfirmasi Jadwal Rapat Tim Marketing',
        description: 'Minta sekretaris menyesuaikan jadwal rapat mingguan.',
        quadrant: 'DELEGATE',
        status: 'TODO',
        dueDate: nowIso,
        completedAt: null,
        sortOrder: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
        deletedAt: null,
        createdBy: userId,
        updatedBy: userId,
        deletedBy: null
      },
      {
        id: 'task_seed_6',
        userId,
        title: 'Balas Surel Penawaran Kerjasama Vendor',
        description: 'Arahkan vendor logistik ke bagian procurement.',
        quadrant: 'DELEGATE',
        status: 'TODO',
        dueDate: nowIso,
        completedAt: null,
        sortOrder: 1,
        createdAt: nowIso,
        updatedAt: nowIso,
        deletedAt: null,
        createdBy: userId,
        updatedBy: userId,
        deletedBy: null
      },
      {
        id: 'task_seed_7',
        userId,
        title: 'Sortir Arsip Email Promosi',
        description: 'Unsubscribe dari newsletter yang sudah tidak dibaca.',
        quadrant: 'ELIMINATE',
        status: 'TODO',
        dueDate: null,
        completedAt: null,
        sortOrder: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
        deletedAt: null,
        createdBy: userId,
        updatedBy: userId,
        deletedBy: null
      },
      {
        id: 'task_seed_8',
        userId,
        title: 'Rapikan Tab Browser Menumpuk',
        description: 'Bookmark referensi penting dan tutup 50+ tab aktif.',
        quadrant: 'ELIMINATE',
        status: 'TODO',
        dueDate: null,
        completedAt: null,
        sortOrder: 1,
        createdAt: nowIso,
        updatedAt: nowIso,
        deletedAt: null,
        createdBy: userId,
        updatedBy: userId,
        deletedBy: null
      }
    ];

    for (const taskItem of initialTasks) {
      await db.put('tasks', taskItem);
    }

    // 3. Seed Attachment for Task 1
    const seedAttachment: TaskAttachment = {
      id: 'att_seed_1',
      taskId: 'task_seed_1',
      fileName: 'Draft_Formulir_Pajak_2026.pdf',
      fileSize: 245000,
      fileType: 'application/pdf',
      filePath: 'seed_file_1',
      createdAt: nowIso,
      updatedAt: nowIso,
      deletedAt: null,
      createdBy: userId,
      updatedBy: userId,
      deletedBy: null
    };
    await db.put('attachments', seedAttachment);

    console.log('✅ Data seed prototype IndexedDB berhasil dimuat!');
  } catch (error) {
    console.warn('Gagal melakukan seed IndexedDB:', error);
  }
}

/**
 * Bundel Adapter Prototipe (Tahap 3)
 */
export const prototypeAdapters: AppAdapters = {
  task: new IndexedDbTaskAdapter(),
  attachment: new IndexedDbAttachmentAdapter(),
  auth: new IndexedDbAuthAdapter(),
  fileStorage: new IndexedDbFileStorageAdapter(),
  taskLifecycle: new MockTaskLifecycleAdapter()
};

export { resetEntireDatabase };
