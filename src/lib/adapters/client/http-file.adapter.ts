import type { FileStoragePort } from '../../modules/storage/port';
import type { StoredFile, UploadFileInput } from '../../modules/storage/types';
import type { ApiResponse } from '../../modules/common/types';

export class HttpFileStorageAdapter implements FileStoragePort {
  async upload(input: UploadFileInput): Promise<ApiResponse<StoredFile>> {
    const formData = new FormData();
    formData.set('file', input.file, input.name);

    const response = await fetch('/api/attachments', {
      method: 'POST',
      body: formData
    });
    const json = await response.json();
    if (json.success && json.data) {
      return {
        success: true,
        data: {
          id: json.data.id,
          name: json.data.fileName,
          size: json.data.fileSize,
          type: json.data.fileType,
          url: `/uploads/${json.data.filePath || json.data.fileName}`,
          createdAt: json.data.createdAt
        }
      };
    }
    return {
      success: false,
      data: null as unknown as StoredFile,
      error: json.error || 'Gagal mengunggah file'
    };
  }

  async getFile(id: string): Promise<ApiResponse<StoredFile | null>> {
    const response = await fetch(`/uploads/${id}`);
    if (response.ok) {
      const blob = await response.blob();
      return {
        success: true,
        data: {
          id,
          name: id,
          size: blob.size,
          type: blob.type,
          url: `/uploads/${id}`,
          blob,
          createdAt: new Date().toISOString()
        }
      };
    }
    return { success: false, data: null, error: 'File tidak ditemukan' };
  }

  async deleteFile(id: string): Promise<ApiResponse<boolean>> {
    const response = await fetch(`/api/attachments/${id}`, { method: 'DELETE' });
    return response.json();
  }
}
