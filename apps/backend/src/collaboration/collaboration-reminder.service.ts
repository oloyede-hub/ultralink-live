import {
  Injectable,
  Logger,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeService } from '../realtime/realtime.service';
import type { Notification } from '../generated/prisma/client';
import { collaborationInclude } from './collaboration.present';

@Injectable()
export class CollaborationReminderService
  implements OnModuleInit, OnModuleDestroy
{
  private timer?: ReturnType<typeof setInterval>;
  private running = false;
  private readonly logger = new Logger(CollaborationReminderService.name);
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeService,
  ) {}
  onModuleInit() {
    this.timer = setInterval(() => {
      void this.remind();
    }, 60_000);
    this.timer.unref();
    void this.remind();
  }
  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }
  async remind() {
    if (this.running) return;
    this.running = true;
    try {
      const now = new Date();
      const due = await this.prisma.scheduledCollaboration.findMany({
        where: {
          status: 'ACCEPTED',
          reminderSentAt: null,
          startsAt: { gt: now, lte: new Date(now.getTime() + 15 * 60_000) },
        },
        include: collaborationInclude,
        take: 100,
      });
      for (const record of due) {
        const notifications = await this.prisma.$transaction(async (tx) => {
          const claimed = await tx.scheduledCollaboration.updateMany({
            where: {
              id: record.id,
              status: 'ACCEPTED',
              reminderSentAt: null,
              startsAt: { gt: new Date() },
            },
            data: { reminderSentAt: new Date() },
          });
          if (!claimed.count) return [];
          const notifications: Notification[] = [];
          for (const userId of [record.requester.userId, record.expert.userId])
            notifications.push(
              await tx.notification.create({
                data: {
                  userId,
                  type: 'LIVE_SESSION_INVITATION',
                  title: 'Your collaboration starts soon',
                  body: 'Your scheduled 30-minute collaboration begins within 15 minutes.',
                  data: {
                    href:
                      '/dashboard/cases/' +
                      record.clinicalCaseId +
                      '/schedule-collaboration?workspace=' +
                      record.clinicalCase.workspaceId +
                      '&request=' +
                      record.id,
                  },
                },
              }),
            );
          return notifications;
        });
        for (const notification of notifications)
          this.realtime.emitToUser(
            notification.userId,
            'notification:new',
            notification,
          );
      }
    } catch (error) {
      this.logger.error(
        'Unable to send collaboration reminders',
        error instanceof Error ? error.message : 'Unknown error',
      );
    } finally {
      this.running = false;
    }
  }
}
