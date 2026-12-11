import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { SendNotificationDto } from './dto/send-notification.dto';
import { NotificationProviderFactory } from './notification-provider.factory';

@Processor('notifications')
export class NotificationProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationProcessor.name);

  constructor(private readonly factory: NotificationProviderFactory) {
    super();
  }

  async process(job: Job<SendNotificationDto>): Promise<void> {
    const strategy = await this.factory.getChannel(job.data.channel);
    await strategy.send(job.data);
    this.logger.log(`Dispatched "${job.data.channel}" notification to user ${job.data.userId}`);
  }
}
