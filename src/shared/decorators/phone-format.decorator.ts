import { registerDecorator, ValidationOptions, ValidationArguments } from "class-validator";
import { AppError } from "src/shared/errors/app-erro";
import { ErrorCode } from "src/shared/errors/erros-codes";

/** Digits must be 10 long, or 11 long starting with a leading 0 (local-format numbers). */
export function IsValidPhoneFormat(validationOptions?: ValidationOptions) {
  return function (object: any, propertyName: string) {
    registerDecorator({
      name: 'IsValidPhoneFormat',
      target: object.constructor,
      propertyName,
      options: validationOptions,
      validator: {
        validate(value: any, _args: ValidationArguments) {
          if (typeof value !== 'string') return false;
          const digits = value.replace(/\D/g, '');
          if (digits.length !== 10 && digits.length !== 11) return false;
          if (digits.length === 11 && !digits.startsWith('0')) return false;
          return true;
        },
        defaultMessage(_args: ValidationArguments) {
          return 'Phone number must be 10 digits, or 11 digits starting with 0';
        },
      },
    });
  };
}


export function normalizePhoneNumber(phone: string, countryCode: string): string {
  const digits = phone.replace(/\D/g, '');
  const codeDigits = countryCode.replace('+', '');

  if (digits.length === 11 && digits.startsWith('0')) {
    return `${countryCode}${digits.slice(1)}`;
  }
  if (digits.length === 10 && !digits.startsWith('0') && !digits.startsWith(codeDigits)) {
    return `${countryCode}${digits}`;
  }
  if (digits.startsWith(codeDigits)) {
    return `+${digits}`;
  }
  if (!phone.startsWith('+')) {
    return `+${digits}`;
  }

  throw new AppError(ErrorCode.BadRequest, 'Invalid phone number format or length');
}
