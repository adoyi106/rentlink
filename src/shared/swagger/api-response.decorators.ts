import { applyDecorators, Type } from '@nestjs/common';
import { ApiExtraModels, ApiResponse, ApiResponseSchemaHost, getSchemaPath } from '@nestjs/swagger';
import { ApiEnvelopeDto, ApiErrorResponseDto, NestHttpErrorDto } from './envelope.dto';

// @nestjs/swagger doesn't export SchemaObject/ReferenceObject from its root, so derive the type from a public one.
type SchemaObject = ApiResponseSchemaHost['schema'];
type DataSchema = SchemaObject;

/** `{ status, code, message }` plus an optional `data` schema. */
function envelope(data?: DataSchema): SchemaObject {
  return {
    allOf: [
      { $ref: getSchemaPath(ApiEnvelopeDto) },
      ...(data ? [{ type: 'object', required: ['data'], properties: { data } } as SchemaObject] : []),
    ],
  };
}

/**
 * Documents a successful response whose `data` is `model` (or `model[]` with `isArray`).
 * Every endpoint currently responds with HTTP 200, creates included.
 */
export const ApiDataResponse = (
  model: Type<unknown>,
  opts: { isArray?: boolean; description?: string } = {},
) =>
  applyDecorators(
    ApiExtraModels(ApiEnvelopeDto, model),
    ApiResponse({
      status: 200,
      description: opts.description ?? 'Success',
      schema: envelope(
        opts.isArray
          ? { type: 'array', items: { $ref: getSchemaPath(model) } }
          : { $ref: getSchemaPath(model) },
      ),
    }),
  );

/** Same as ApiDataResponse, for `data` that isn't a class (e.g. an enum array). */
export const ApiDataSchemaResponse = (data: DataSchema, description = 'Success') =>
  applyDecorators(
    ApiExtraModels(ApiEnvelopeDto),
    ApiResponse({ status: 200, description, schema: envelope(data) }),
  );

/** `data` is `{ results: model[], page, limit, total, totalPages }`. */
export const ApiPaginatedResponse = (model: Type<unknown>, description = 'Success') =>
  applyDecorators(
    ApiExtraModels(model),
    ApiDataSchemaResponse(
      {
        type: 'object',
        required: ['results', 'page', 'limit', 'total', 'totalPages'],
        properties: {
          results: { type: 'array', items: { $ref: getSchemaPath(model) } },
          page: { type: 'integer', example: 1 },
          limit: { type: 'integer', example: 20 },
          total: { type: 'integer', example: 57 },
          totalPages: { type: 'integer', example: 3 },
        },
      },
      description,
    ),
  );

/** A successful response with no `data` key (the service returned null/undefined). */
export const ApiMessageResponse = (description = 'Success') =>
  applyDecorators(
    ApiExtraModels(ApiEnvelopeDto),
    ApiResponse({ status: 200, description, schema: envelope() }),
  );

/**
 * Error responses shared by every route in a controller. Apply at class level.
 * - 400: an AppError (any `code`, including not-found/unauthorized — AppError always uses HTTP 400) or a validation error.
 * - 403: only when the controller is behind @Roles — the role guard rejects with Nest's default body.
 * - 500: unhandled error.
 */
export const ApiStandardErrors = (opts: { roles?: boolean } = {}) =>
  applyDecorators(
    ApiExtraModels(ApiErrorResponseDto, NestHttpErrorDto),
    ApiResponse({
      status: 400,
      description:
        'Business error (AppError — check `code`; not-found, unauthorized and conflict errors also use HTTP 400) or request validation error (Nest default body).',
      schema: { oneOf: [{ $ref: getSchemaPath(ApiErrorResponseDto) }, { $ref: getSchemaPath(NestHttpErrorDto) }] },
    }),
    ...(opts.roles
      ? [ApiResponse({ status: 403, description: 'Your role is not allowed to use this endpoint', type: NestHttpErrorDto })]
      : []),
    ApiResponse({ status: 500, description: 'Unexpected server error', type: NestHttpErrorDto }),
  );
