import { existsSync, mkdirSync, writeFileSync, readFileSync, unlinkSync } from 'node:fs';
import { resolve, join } from 'node:path';
import type { FileStoragePort } from '../../modules/storage/port';
import type { StoredFile, UploadFileInput } from '../../modules/storage/types';
import type { ApiResponse } from '../../modules/common/types';

export class DiskFileStorageAdapter implements FileStoragePort {
  private uploadDir: string;
  private inMemoryIndex = new Map<string, { name: string; size: number; type: string; filePath: string; createdAt: string }>();

  constructor(customUploadDir?: string) {
    this.uploadDir = resolve(process.cwd(), customUploadDir || process.env.UPLOAD_DIR || './uploads');
    try {
      if (!existsSync(this.uploadDir)) {
        mkdirSync(this.uploadDir, { recursive: true });
      }
    } catch (error: unknown) {
      console.warn('Gagal membuat direktori upload fisik (mode fallback aktif):', error);
    }
  }

  async upload(input: UploadFileInput): Promise<ApiResponse<StoredFile>> {
    try {
      const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB limit
      if (input.size > MAX_FILE_SIZE) {
        return {
          success: false,
          data: {
            id: '',
            name: input.name,
            size: input.size,
            type: input.type,
            url: '',
            createdAt: new Date().toISOString()
          },
          error: 'Ukuran file melebihi batas maksimal 5MB'
        };
      }

      // Netralkan potensi path traversal pada input.name
      const cleanBaseName = input.name.replace(/^.*[\\\/]/, '');
      const fileExt = cleanBaseName.includes('.') ? cleanBaseName.substring(cleanBaseName.lastIndexOf('.')) : '';
      const uuid = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Array.from(crypto.getRandomValues(new Uint8Array(16)))
        .map((byteItem) => byteItem.toString(16).padStart(2, '0'))
        .join('');
      const storedFileName = `${uuid}${fileExt}`;
      const targetFilePath = join(this.uploadDir, storedFileName);
      const now = new Date().toISOString();

      if (input.file && typeof input.file.arrayBuffer === 'function') {
        const buffer = Buffer.from(await input.file.arrayBuffer());
        writeFileSync(targetFilePath, buffer);
      }

      this.inMemoryIndex.set(storedFileName, {
        name: input.name,
        size: input.size,
        type: input.type,
        filePath: targetFilePath,
        createdAt: now
      });

      const storedFile: StoredFile = {
        id: storedFileName,
        name: input.name,
        size: input.size,
        type: input.type,
        url: `/uploads/${storedFileName}`,
        createdAt: now
      };

      return {
        success: true,
        data: storedFile,
        message: 'Berkas berhasil disimpan di penyimpanan lokal'
      };
    } catch (error: unknown) {
      console.error('DiskFileStorageAdapter.upload error:', error);
      return {
        success: false,
        data: {
          id: '',
          name: input.name,
          size: input.size,
          type: input.type,
          url: '',
          createdAt: new Date().toISOString()
        },
        error: 'Gagal menyimpan berkas ke disk'
      };
    }
  }

  async getFile(id: string): Promise<ApiResponse<StoredFile | null>> {
    try {
      const meta = this.inMemoryIndex.get(id);
      const filePath = meta ? meta.filePath : join(this.uploadDir, id);

      if (!existsSync(filePath)) {
        return { success: true, data: null };
      }

      const fileBuffer = readFileSync(filePath);
      const blob = new Blob([fileBuffer], { type: meta?.type || 'application/octet-stream' });

      const storedFile: StoredFile = {
        id,
        name: meta?.name || id,
        size: meta?.size || fileBuffer.length,
        type: meta?.type || 'application/octet-stream',
        url: `/uploads/${id}`,
        blob,
        createdAt: meta?.createdAt || new Date().toISOString()
      };

      return { success: true, data: storedFile };
    } catch (error: unknown) {
      console.error('DiskFileStorageAdapter.getFile error:', error);
      return { success: false, data: null, error: 'Gagal membaca berkas dari disk' };
    }
  }

  async deleteFile(id: string): Promise<ApiResponse<boolean>> {
    try {
      const meta = this.inMemoryIndex.get(id);
      const filePath = meta ? meta.filePath : join(this.uploadDir, id);

      if (existsSync(filePath)) {
        unlinkSync(filePath);
      }
      this.inMemoryIndex.delete(id);

      return { success: true, data: true, message: 'Berkas berhasil dihapus dari disk' };
    } catch (error: unknown) {
      console.error('DiskFileStorageAdapter.deleteFile error:', error);
      return { success: false, data: false, error: 'Gagal menghapus berkas dari disk' };
    }
  }
}
