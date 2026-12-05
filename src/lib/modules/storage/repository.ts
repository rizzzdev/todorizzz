import type { FileStoragePort } from './port';
import type { StoredFile, UploadFileInput } from './types';
import type { ApiResponse } from '../common/types';

export class FileStorageRepository {
  constructor(private readonly adapter: FileStoragePort) {}

  async upload(input: UploadFileInput): Promise<ApiResponse<StoredFile>> {
    return this.adapter.upload(input);
  }

  async getFile(id: string): Promise<ApiResponse<StoredFile | null>> {
    return this.adapter.getFile(id);
  }

  async deleteFile(id: string): Promise<ApiResponse<boolean>> {
    return this.adapter.deleteFile(id);
  }
}
