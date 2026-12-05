import { openDB, type IDBPDatabase } from 'idb';

const DB_NAME = 'eisenhower_matrix_db';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase> | null = null;

export async function getDb(): Promise<IDBPDatabase> {
  if (typeof window === 'undefined') {
    throw new Error('IndexedDB hanya dapat diakses di sisi browser (client-side)');
  }

  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        // Object Store: Tasks
        if (!db.objectStoreNames.contains('tasks')) {
          const taskStore = db.createObjectStore('tasks', { keyPath: 'id' });
          taskStore.createIndex('userId', 'userId', { unique: false });
          taskStore.createIndex('quadrant', 'quadrant', { unique: false });
          taskStore.createIndex('status', 'status', { unique: false });
          taskStore.createIndex('dueDate', 'dueDate', { unique: false });
          taskStore.createIndex('deletedAt', 'deletedAt', { unique: false });
          taskStore.createIndex('sortOrder', 'sortOrder', { unique: false });
        }

        // Object Store: Task Attachments
        if (!db.objectStoreNames.contains('attachments')) {
          const attachStore = db.createObjectStore('attachments', { keyPath: 'id' });
          attachStore.createIndex('taskId', 'taskId', { unique: false });
          attachStore.createIndex('deletedAt', 'deletedAt', { unique: false });
        }

        // Object Store: Users
        if (!db.objectStoreNames.contains('users')) {
          const userStore = db.createObjectStore('users', { keyPath: 'id' });
          userStore.createIndex('username', 'username', { unique: true });
          userStore.createIndex('deletedAt', 'deletedAt', { unique: false });
        }

        // Object Store: Sessions
        if (!db.objectStoreNames.contains('sessions')) {
          const sessionStore = db.createObjectStore('sessions', { keyPath: 'id' });
          sessionStore.createIndex('token', 'token', { unique: true });
          sessionStore.createIndex('userId', 'userId', { unique: false });
        }

        // Object Store: Binary Files (Blob Storage)
        if (!db.objectStoreNames.contains('files')) {
          db.createObjectStore('files', { keyPath: 'id' });
        }
      }
    });
  }

  return dbPromise;
}

export async function resetEntireDatabase(): Promise<void> {
  if (typeof window === 'undefined') return;
  const db = await getDb();
  const tx = db.transaction(['tasks', 'attachments', 'users', 'sessions', 'files'], 'readwrite');
  await Promise.all([
    tx.objectStore('tasks').clear(),
    tx.objectStore('attachments').clear(),
    tx.objectStore('users').clear(),
    tx.objectStore('sessions').clear(),
    tx.objectStore('files').clear(),
    tx.done
  ]);
  localStorage.removeItem('todolist_session_token');
}
