import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';
import configuration from 'src/libs/configuration';
import { AppError } from 'src/shared/errors/app-erro';
import { ErrorCode } from 'src/shared/errors/erros-codes';

const config = configuration();
const ALGORITHM = 'aes-256-gcm';

function getEncryptionKey(): string {
  if (!config.kyc.encryptionKey) {
    throw new AppError(ErrorCode.Internal, 'KYC_ENCRYPTION_KEY is not configured');
  }
  return config.kyc.encryptionKey;
}

export function encryptDocumentNumber(plainText: string): string {
  const key = Buffer.from(getEncryptionKey(), 'hex');
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return Buffer.concat([iv, authTag, encrypted]).toString('base64');
}

export function decryptDocumentNumber(cipherText: string): string {
  const key = Buffer.from(getEncryptionKey(), 'hex');
  const data = Buffer.from(cipherText, 'base64');
  const iv = data.subarray(0, 12);
  const authTag = data.subarray(12, 28);
  const encrypted = data.subarray(28);
  const decipher = createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
}
