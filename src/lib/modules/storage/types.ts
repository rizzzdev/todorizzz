export interface StoredFile {
  id: string;
  name: string;
  size: number;
  type: string;
  url: string;
  blob?: Blob;
  createdAt: Date | string;
}

export interface UploadFileInput {
  file: Blob | File;
  name: string;
  type: string;
  size: number;
}
