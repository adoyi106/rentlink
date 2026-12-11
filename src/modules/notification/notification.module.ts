import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { MailModule } from 'src/modules/client-module/mail/mail.modules';
import { NotificationService } from './notification.service';
import { NotificationProcessor } from './notification.processor';
import { NotificationProviderFactory } from './notification-provider.factory';
import { NodemailerEmailChannel } from './channels/email/nodemailer-email.channel';
import { InAppChannel } from './channels/in-app/in-app.channel';
import { SmsChannelStub } from './channels/sms/sms.channel.stub';
import { PushChannelStub } from './channels/push/push.channel.stub';
import { ResendEmailChannel } from './channels/email/resend-email.channel';

@Module({
  imports: [BullModule.registerQueue({ name: 'notifications' }), MailModule],
  providers: [
    NotificationService,
    NotificationProcessor,
    NotificationProviderFactory,
    NodemailerEmailChannel,
    ResendEmailChannel,
    InAppChannel,
    SmsChannelStub,
    PushChannelStub,
  ],
  exports: [NotificationService],
})
export class NotificationModule {}
