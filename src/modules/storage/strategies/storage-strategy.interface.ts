export interface UploadParams {
  buffer: Buffer;
  fileName: string;
  contentType: string;
  folder?: string;
}

export interface UploadResult {
  key: string;
}

export interface StorageStrategy {
  upload(params: UploadParams): Promise<UploadResult>;
  getSignedUrl(key: string, expiresInSeconds?: number): Promise<string>;
  delete(key: string): Promise<void>;
}
