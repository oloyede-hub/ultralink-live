import { AdminHealthService } from '../../src/admin/admin-health.service';
import type { PrismaService } from '../../src/prisma/prisma.service';
import type { LiveKitService } from '../../src/live-media/livekit.service';
import type { StorageService } from '../../src/storage/storage.service';
import type { RealtimeService } from '../../src/realtime/realtime.service';
jest.mock('../../src/prisma/prisma.service', () => ({
  PrismaService: class {},
}));
describe('Measured system checks', () => {
  it('reports failures and fallback modes without secrets and caches probes', async () => {
    const prisma = { $queryRaw: jest.fn().mockResolvedValue([{ value: 1 }]) };
    const livekit = {
      checkIntegration: jest
        .fn()
        .mockRejectedValue(new Error('LIVEKIT_SECRET must never leak')),
    };
    const storage = {
      checkIntegration: jest.fn().mockResolvedValue('Memory fallback'),
    };
    const realtime = { initialized: () => false };
    const service = new AdminHealthService(
      prisma as unknown as PrismaService,
      livekit as unknown as LiveKitService,
      storage as unknown as StorageService,
      realtime as unknown as RealtimeService,
    );
    const result = await service.health();
    expect(
      result.checks.find((c) => c.name === 'Database')?.latencyMs,
    ).toBeGreaterThanOrEqual(0);
    expect(result.checks.find((c) => c.name === 'LiveKit Cloud')?.status).toBe(
      'Unavailable',
    );
    expect(result.checks.find((c) => c.name === 'Storage')?.status).toBe(
      'Memory fallback',
    );
    expect(
      result.checks.find((c) => c.name === 'Socket.IO gateway')?.status,
    ).toBe('Not initialized');
    expect(JSON.stringify(result)).not.toContain('SECRET');
    await service.health();
    expect(livekit.checkIntegration).toHaveBeenCalledTimes(1);
  });
});
