import type { ApiResponse } from '../common/types';
import type { StoredFile, UploadFileInput } from './types';

export interface FileStoragePort {
  upload(input: UploadFileInput): Promise<ApiResponse<StoredFile>>;
  getFile(id: string): Promise<ApiResponse<StoredFile | null>>;
  deleteFile(id: string): Promise<ApiResponse<boolean>>;
}
