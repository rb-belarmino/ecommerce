export interface UploadedImageResult {
  url: string;
}

export interface UploadImageInput {
  fileName: string;
  mimeType: string;
  bytes: Uint8Array;
}

export interface ImageStoragePort {
  upload(input: UploadImageInput): Promise<UploadedImageResult>;
  delete(url: string): Promise<void>;
}
