import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';

console.log('cwd:', process.cwd());
console.log('NODE_ENV:', process.env.NODE_ENV);
console.log('JWT_SECRET:', process.env.JWT_SECRET);

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );
  app.use(
    helmet({
      crossOriginResourcePolicy: {
        policy: 'cross-origin',
      },
    }),
  );

  app.enableCors({
    origin: (
      origin,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      const allowedOrigin = [
        'http://localhost:3000',
        process.env.FRONTEND_URL,
      ].filter(Boolean);

      if (!origin) {
        return callback(null, true);
      }
      if (allowedOrigin.includes(origin)) {
        return callback(null, true);
      }

      callback(new Error('Origin not allowed'));
    },
    Credential: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });
  await app.listen(process.env.PORT ?? 3001);
}
bootstrap();
