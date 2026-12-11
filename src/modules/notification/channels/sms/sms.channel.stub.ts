import { Injectable } from '@nestjs/common';
import { NotificationChannelStrategy } from '../notification-channel.interface';
import { AppError } from 'src/shared/errors/app-erro';
import { ErrorCode } from 'src/shared/errors/erros-codes';

/** No SMS provider is integrated yet — swap this out once one is chosen (e.g. Twilio, Africa's Talking). */
@Injectable()
export class SmsChannelStub implements NotificationChannelStrategy {
  async send(): Promise<void> {
    throw new AppError(ErrorCode.Internal, 'SMS channel is not configured yet');
  }
}
