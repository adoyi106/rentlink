import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { SendNotificationDto } from './dto/send-notification.dto';

@Injectable()
export class NotificationService {
  constructor(@InjectQueue('notifications') private readonly queue: Queue) {}

  async send(dto: SendNotificationDto): Promise<void> {
    await this.queue.add('dispatch', dto);
  }
}
