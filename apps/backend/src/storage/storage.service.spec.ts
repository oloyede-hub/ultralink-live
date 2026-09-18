import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { NotFoundException } from '@nestjs/common';
import { StorageService } from './storage.service';

describe('StorageService', () => {
  let service: StorageService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StorageService,
        {
          provide: ConfigService,
          useValue: {
            get: (key: string) => {
              if (key === 'SUPABASE_STORAGE_BUCKET') return 'test-bucket';
              return undefined;
            },
          },
        },
      ],
    }).compile();

    service = module.get<StorageService>(StorageService);
    await service.onModuleInit();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should upload and download a file in memory store when Supabase is unconfigured', async () => {
    const fileKey = 'test-file.png';
    const content = Buffer.from('test-image-content');
    const mimeType = 'image/png';

    const uploadedKey = await service.upload(fileKey, content, mimeType);
    expect(uploadedKey).toBe(fileKey);

    const exists = await service.exists(fileKey);
    expect(exists).toBe(true);

    const downloaded = await service.download(fileKey);
    expect(downloaded.buffer).toEqual(content);
    expect(downloaded.mimeType).toBe(mimeType);
  });

  it('should delete a file from memory store', async () => {
    const fileKey = 'delete-me.png';
    await service.upload(fileKey, Buffer.from('data'), 'image/png');

    expect(await service.exists(fileKey)).toBe(true);
    await service.delete(fileKey);
    expect(await service.exists(fileKey)).toBe(false);

    await expect(service.download(fileKey)).rejects.toThrow(NotFoundException);
  });

  it('should delete multiple files from memory store', async () => {
    const key1 = 'file1.png';
    const key2 = 'file2.png';
    await service.upload(key1, Buffer.from('data1'), 'image/png');
    await service.upload(key2, Buffer.from('data2'), 'image/png');

    await service.deleteMany([key1, key2]);
    expect(await service.exists(key1)).toBe(false);
    expect(await service.exists(key2)).toBe(false);
  });

  it('should throw NotFoundException if file does not exist', async () => {
    await expect(service.download('non-existent.png')).rejects.toThrow(
      NotFoundException,
    );
  });
});
