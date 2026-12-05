import { getDb } from '../indexeddb-base';
import type { FileStoragePort } from '../../modules/storage/port';
import type { StoredFile, UploadFileInput } from '../../modules/storage/types';
import type { ApiResponse } from '../../modules/common/types';

export class IndexedDbFileStorageAdapter implements FileStoragePort {
  async upload(input: UploadFileInput): Promise<ApiResponse<StoredFile>> {
    try {
      const db = await getDb();
      const id = 'file_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
      const now = new Date().toISOString();

      const blob = input.file instanceof Blob ? input.file : new Blob([input.file], { type: input.type });
      const url = URL.createObjectURL(blob);

      const record: StoredFile = {
        id,
        name: input.name,
        size: input.size,
        type: input.type,
        url,
        blob,
        createdAt: now
      };

      await db.put('files', record);
      return { success: true, data: record, message: 'Berkas berhasil disimpan di IndexedDB' };
    } catch (error) {
      console.error('IndexedDbFileStorageAdapter.upload error:', error);
      return { success: false, data: null as unknown as StoredFile, error: 'Gagal mengunggah berkas' };
    }
  }

  async getFile(id: string): Promise<ApiResponse<StoredFile | null>> {
    try {
      const db = await getDb();
      const file: StoredFile | undefined = await db.get('files', id);
      if (!file) return { success: true, data: null };

      if (file.blob && !file.url) {
        file.url = URL.createObjectURL(file.blob);
      }

      return { success: true, data: file };
    } catch (error) {
      console.error('IndexedDbFileStorageAdapter.getFile error:', error);
      return { success: false, data: null, error: 'Gagal mengambil berkas' };
    }
  }

  async deleteFile(id: string): Promise<ApiResponse<boolean>> {
    try {
      const db = await getDb();
      await db.delete('files', id);
      return { success: true, data: true, message: 'Berkas berhasil dihapus' };
    } catch (error) {
      console.error('IndexedDbFileStorageAdapter.deleteFile error:', error);
      return { success: false, data: false, error: 'Gagal menghapus berkas' };
    }
  }
}
