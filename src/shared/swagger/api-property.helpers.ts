import { ApiProperty } from '@nestjs/swagger';

/** Prisma Decimal fields are serialised as JSON strings. */
export const ApiDecimal = (opts: { nullable?: boolean; example?: string; description?: string } = {}) =>
  ApiProperty({
    type: String,
    example: opts.example ?? '150000.00',
    nullable: opts.nullable ?? false,
    description: opts.description ?? 'Decimal amount, serialised as a string',
  });

/** DateTime fields are serialised as ISO-8601 strings. */
export const ApiDate = (opts: { nullable?: boolean; description?: string } = {}) =>
  ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-12-01T10:00:00.000Z',
    nullable: opts.nullable ?? false,
    description: opts.description,
  });

/** A Prisma enum (a plain object of string values) as a named, reusable Swagger enum. */
export const ApiPrismaEnum = (
  enumObject: Record<string, string>,
  enumName: string,
  opts: { nullable?: boolean; isArray?: boolean; description?: string } = {},
) =>
  ApiProperty({
    enum: Object.values(enumObject),
    enumName,
    nullable: opts.nullable ?? false,
    isArray: opts.isArray ?? false,
    description: opts.description,
  });
