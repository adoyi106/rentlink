import { Injectable, Logger } from "@nestjs/common";
import { KycVerificationPayload, KycVerificationResult, KycVerificationStrategy } from "./kyc-verification-strategy.interface";
import { AppError } from "src/shared/errors/app-erro";
import { ErrorCode } from "src/shared/errors/erros-codes";
import { StorageService } from "src/modules/storage/storage.service";
import { KycDocumentType } from "@prisma/client";
import { ModeOfIdentification } from "src/shared/enum/identification.enum";
import configuration from "src/libs/configuration";

interface DojahLookupEntity {
    first_name?: string;
    last_name?: string;
    middle_name?: string;
    date_of_birth?: string;
}

interface DojahTextDataField {
    field_key: string;
    status: number;
    value: string;
}

interface DojahDocumentAnalysisEntity{
    status? : {overall_status: number; reason?: string};
    text_data?: DojahTextDataField[];
}





@Injectable()
export class KycProviderDojah implements KycVerificationStrategy {
        private readonly logger = new Logger(KycProviderDojah.name);
    constructor (private readonly storageService: StorageService){}

    async verify(payload: KycVerificationPayload): Promise<KycVerificationResult> {
        switch (payload.documentType){
            case KycDocumentType.nin:
                return this.lookup("nin", payload.documentNumber, ModeOfIdentification.NationalIdentificationNumber)
                 case KycDocumentType.bvn:
        return this.lookup('bvn/full', payload.documentNumber, ModeOfIdentification.BVN);
      case KycDocumentType.drivers_license:
      case KycDocumentType.international_passport:
        return this.analyzeDocument(payload);
        default:   throw new AppError(ErrorCode.Internal, "Kyc");
        }
      
    }

    private async lookup(path: string, documentNumber: string, queryKey: string):Promise<KycVerificationResult> {
        const { baseurl, appId, secretkey } = configuration().dojah;
    const url = `${baseurl}/api/v1/kyc/${path}?${queryKey}=${encodeURIComponent(documentNumber)}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: { AppId: appId!, Authorization: secretkey!, Accept: 'application/json' },
    });

    if (response.status === 404) {
      return { success: false, failureReason: 'No record found for the provided number' };
    }
    if (!response.ok) {
      throw new AppError(ErrorCode.DependencyFailure, 'Dojah verification request failed');
    }

    const body = (await response.json()) as { entity: DojahLookupEntity };
    return {
      success: true,
      firstName: body.entity.first_name,
      lastName: body.entity.last_name,
      middleName: body.entity.middle_name,
      dateOfBirth: body.entity.date_of_birth,
    };

    }

    private async analyzeDocument(payload: KycVerificationPayload): Promise<KycVerificationResult> {
    if (!payload.frontImageKey) {
      throw new AppError(ErrorCode.BadRequest, 'A front image is required for this document type');
    }
    const { baseurl, appId, secretkey } = configuration().dojah;
    const imageUrl = await this.storageService.getSignedUrl(payload.frontImageKey);

    const response = await fetch(`${baseurl}/api/v1/document/analysis`, {
      method: 'POST',
      headers: {
        AppId: appId!,
        Authorization: secretkey!,
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ input_type: 'url', imagefrontside: imageUrl }),
    });

    if (!response.ok) {
      throw new AppError(ErrorCode.DependencyFailure, 'Dojah document analysis request failed');
    }

    const body = (await response.json()) as { entity: DojahDocumentAnalysisEntity };
    const entity = body.entity;

        this.logger.log(`Dojah document analysis raw entity: ${JSON.stringify(entity)}`);

    if (entity.status && entity.status.overall_status !== 1) {
      return { success: false, failureReason: entity.status.reason ?? 'Document failed authenticity checks' };
    }

    const fields = new Map<string, string>();
    for (const field of entity.text_data ?? []) {
      if (field.value) fields.set(field.field_key, field.value);
    }

    let firstName = fields.get('first_name');
    let lastName = fields.get('last_name');
    const givenNames = fields.get('given_names');

    if (!firstName && !lastName && givenNames) {
      const tokens = givenNames.trim().split(/\s+/);
      firstName = tokens[0];
      lastName = tokens[tokens.length - 1];
    }

    return {
      success: true,
      firstName,
      lastName,
      middleName: fields.get('middle_name'),
      dateOfBirth: fields.get('dob'),
      documentNumber: fields.get('document_number'),
    };
  }
}