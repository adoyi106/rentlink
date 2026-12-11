import { KycDocumentType } from '@prisma/client';

export interface KycVerificationPayload {
  userId: string;
  documentType: KycDocumentType;
  documentNumber: string;
  firstName: string;
  lastName: string;
  frontImageKey?: string;
}

export interface KycVerificationResult {
  success: boolean;
  failureReason?: string;
  firstName?: string;
  lastName?: string;
  middleName?: string;
  dateOfBirth?: string;
  documentNumber?: string;
}

export interface KycVerificationStrategy {
  verify(payload: KycVerificationPayload): Promise<KycVerificationResult>;
}
