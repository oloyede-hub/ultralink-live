import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { LiveKitService } from '../live-media/livekit.service';
import { StorageService } from '../storage/storage.service';
import { RealtimeService } from '../realtime/realtime.service';
export interface Check {
  name: string;
  status: string;
  latencyMs?: number;
}
@Injectable()
export class AdminHealthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly livekit: LiveKitService,
    private readonly storage: StorageService,
    private readonly realtime: RealtimeService,
  ) {}
  private cached?: { checkedAt: string; checks: Check[] };
  private pending?: Promise<{ checkedAt: string; checks: Check[] }>;
  private async probe(
    name: string,
    run: () => Promise<string>,
  ): Promise<Check> {
    const start = performance.now();
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const status = await Promise.race([
        run(),
        new Promise<string>((_, reject) => {
          timer = setTimeout(() => reject(new Error('timeout')), 9000);
        }),
      ]);
      return {
        name,
        status,
        ...(status === 'Reachable'
          ? { latencyMs: Math.round(performance.now() - start) }
          : {}),
      };
    } catch {
      return { name, status: 'Unavailable' };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  async health() {
    if (
      this.cached &&
      Date.now() - new Date(this.cached.checkedAt).getTime() < 30000
    )
      return this.cached;
    if (this.pending) return this.pending;
    this.pending = (async () => {
      const checks = await Promise.all([
        this.probe('Database', async () => {
          await this.prisma.$queryRaw`SELECT 1`;
          return 'Reachable';
        }),
        this.probe('LiveKit Cloud', () => this.livekit.checkIntegration()),
        this.probe('Storage', () => this.storage.checkIntegration()),
      ]);
      const result = {
        checkedAt: new Date().toISOString(),
        checks: [
          { name: 'API Server', status: 'Responding' },
          ...checks,
          {
            name: 'Socket.IO gateway',
            status: this.realtime.initialized()
              ? 'Initialized'
              : 'Not initialized',
          },
        ],
      };
      this.cached = result;
      return result;
    })();
    try {
      return await this.pending;
    } finally {
      this.pending = undefined;
    }
  }
}
