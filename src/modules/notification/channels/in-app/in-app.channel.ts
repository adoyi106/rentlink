import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/modules/db/prisma.service';
import { NotificationChannelStrategy, NotificationPayload } from '../notification-channel.interface';

@Injectable()
export class InAppChannel implements NotificationChannelStrategy {
  constructor(private readonly prisma: PrismaService) {}

  async send(payload: NotificationPayload): Promise<void> {
    await this.prisma.notification.create({
      data: { userId: payload.userId, title: payload.title, body: payload.body },
    });
  }
}
