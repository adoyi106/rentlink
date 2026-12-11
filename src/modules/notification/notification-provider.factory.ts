import { Injectable } from '@nestjs/common';
import { NotificationChannel } from '@prisma/client';
import { PrismaService } from 'src/modules/db/prisma.service';
import { AppError } from 'src/shared/errors/app-erro';
import { ErrorCode } from 'src/shared/errors/erros-codes';
import { NotificationChannelStrategy } from './channels/notification-channel.interface';
import { NodemailerEmailChannel } from './channels/email/nodemailer-email.channel';
import { InAppChannel } from './channels/in-app/in-app.channel';
import { SmsChannelStub } from './channels/sms/sms.channel.stub';
import { PushChannelStub } from './channels/push/push.channel.stub';
import { ResendEmailChannel } from './channels/email/resend-email.channel';

@Injectable()
export class NotificationProviderFactory {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailChannel: NodemailerEmailChannel,
    private readonly resendChannel: ResendEmailChannel,
    private readonly inAppChannel: InAppChannel,
    private readonly smsChannel: SmsChannelStub,
    private readonly pushChannel: PushChannelStub,
  ) {}

  async getChannel(channel: NotificationChannel): Promise<NotificationChannelStrategy> {
    const active = await this.prisma.notificationProvider.findFirst({ where: { channel, isActive: true } });
    if (!active) {
      throw new AppError(ErrorCode.NotFound, `No active provider configured for channel "${channel}"`);
    }

    // Currently one implementation per channel, so active.name isn't branched on yet —
    // once a second provider exists for a channel (e.g. SendGrid alongside nodemailer),
    // this switch grows a nested lookup keyed on active.name too.
    switch (channel) {
      case 'email':
        switch (active.name) {
          // case 'nodemailer':
          //   return this.nodemailerChannel;
          case 'resend':
            return this.resendChannel;
            default:
              throw new AppError(ErrorCode.NotFound, `Unsupported email provider ${active.name}`)
        }
        return this.emailChannel;
      case 'in_app':
        return this.inAppChannel;
      case 'sms':
        return this.smsChannel;
      case 'push':
        return this.pushChannel;
      default:
        throw new AppError(ErrorCode.NotFound, `Unknown notification channel "${channel}"`);
    }
  }
}
