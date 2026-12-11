import { SignUpDto } from './dto/signUp.dto';
import { normalizePhoneNumber } from 'src/shared/decorators/phone-format.decorator';

function toTitleCase(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/** Reshapes already-validated signup input into its canonical stored form. */
export function normalizeSignupInput(dto: SignUpDto): SignUpDto {
  return {
    ...dto,
    firstName: toTitleCase(dto.firstName),
    lastName: toTitleCase(dto.lastName),
    phone: normalizePhoneNumber(dto.phone, dto.countryCode),
  };
}
