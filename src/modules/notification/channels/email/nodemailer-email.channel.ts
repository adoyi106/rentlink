import { Injectable } from '@nestjs/common';
import { MailService } from 'src/modules/client-module/mail/mail.service';
import { NotificationChannelStrategy, NotificationPayload } from '../notification-channel.interface';
import { AppError } from 'src/shared/errors/app-erro';
import { ErrorCode } from 'src/shared/errors/erros-codes';

@Injectable()
export class NodemailerEmailChannel implements NotificationChannelStrategy {
  constructor(private readonly mailService: MailService) {}

  async send(payload: NotificationPayload): Promise<void> {
    if (!payload.to) {
      throw new AppError(ErrorCode.BadRequest, 'Email channel requires a "to" address');
    }
    await this.mailService.sendGenericMail(payload.to, payload.title, payload.body);
  }
}
