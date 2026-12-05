import type { FileStorageRepository } from './repository';
import type { StoredFile, UploadFileInput } from './types';
import type { ApiResponse } from '../common/types';

export class FileStorageService {
  constructor(private readonly repo: FileStorageRepository) {}

  async upload(input: UploadFileInput): Promise<ApiResponse<StoredFile>> {
    if (!input.file) {
      return { success: false, data: null as unknown as StoredFile, error: 'File tidak ditemukan' };
    }
    if (input.size > 10 * 1024 * 1024) {
      return { success: false, data: null as unknown as StoredFile, error: 'Ukuran file melebihi batas 10 MB' };
    }
    return this.repo.upload(input);
  }

  async getFile(id: string): Promise<ApiResponse<StoredFile | null>> {
    if (!id) return { success: false, data: null, error: 'ID file tidak valid' };
    return this.repo.getFile(id);
  }

  async deleteFile(id: string): Promise<ApiResponse<boolean>> {
    if (!id) return { success: false, data: false, error: 'ID file tidak valid' };
    return this.repo.deleteFile(id);
  }
}
