import { ApiProperty } from '@nestjs/swagger';
import { ResponseCodes } from '../errors/response-codes';

/** Fields every successful response carries (see ResponseFormat.successResponse). `data` is added per endpoint. */
export class ApiEnvelopeDto {
  @ApiProperty({ example: 'OK' })
  status!: string;

  @ApiProperty({ example: '0000' })
  code!: string;

  @ApiProperty({ example: 'success' })
  message!: string;
}

const errorCodeList = Object.values(ResponseCodes)
  .filter((c) => c.status === 'FAILED')
  .map((c) => `\`${c.code}\` ${c.message}`)
  .join(', ');

/** Body of an AppError. Note: AppError is always sent with HTTP 400 — use `code` to tell errors apart. */
export class ApiErrorResponseDto {
  @ApiProperty({ example: 'FAILED' })
  status!: string;

  @ApiProperty({
    example: '0003',
    enum: Object.values(ResponseCodes).filter((c) => c.status === 'FAILED').map((c) => c.code),
    description: `Error code: ${errorCodeList}`,
  })
  code!: string;

  @ApiProperty({ example: 'Resource not found' })
  message!: string;
}

/** Nest's default error body — used by the role guard (403), request validation (400) and unhandled errors (500). */
export class NestHttpErrorDto {
  @ApiProperty({ example: 400 })
  statusCode!: number;

  @ApiProperty({
    example: ['email must be an email'],
    description: 'A string, or an array of strings for validation errors',
    oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
  })
  message!: string | string[];

  @ApiProperty({ example: 'Bad Request', required: false })
  error?: string;
}

/** `data` for endpoints that only confirm an action, e.g. `{ "message": "Fee removed" }`. */
export class MessageDataDto {
  @ApiProperty({ example: 'Done' })
  message!: string;
}

/** `data` for bulk updates (Prisma BatchPayload). */
export class BatchCountResponseDto {
  @ApiProperty({ example: 3, description: 'Number of rows updated' })
  count!: number;
}
