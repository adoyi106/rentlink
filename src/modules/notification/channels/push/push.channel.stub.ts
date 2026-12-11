import { Injectable } from '@nestjs/common';
import { NotificationChannelStrategy } from '../notification-channel.interface';
import { AppError } from 'src/shared/errors/app-erro';
import { ErrorCode } from 'src/shared/errors/erros-codes';

/** No push provider is integrated yet — swap this out once one is chosen (e.g. Firebase Cloud Messaging, OneSignal). */
@Injectable()
export class PushChannelStub implements NotificationChannelStrategy {
  async send(): Promise<void> {
    throw new AppError(ErrorCode.Internal, 'Push channel is not configured yet');
  }
}
