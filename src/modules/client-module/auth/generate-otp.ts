import { randomInt } from 'crypto';
import configuration from 'src/libs/configuration';

const config = configuration();

export function generateOtp(): string {
  if (config.debug) {
    return '123456';
  }
  return randomInt(100000, 1000000).toString();
}
