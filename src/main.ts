import { NestFactory } from '@nestjs/core';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { WinstonModule } from 'nest-winston';
import { winstonConfig } from './common/logger/winston.config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: WinstonModule.createLogger(winstonConfig),
    bufferLogs: true,
  });

  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT', 3000);
  const corsOrigin = configService.get<string>('CORS_ORIGIN', 'http://localhost:4200');
  const nodeEnv = configService.get<string>('NODE_ENV', 'development');
  const appName = configService.get<string>('APP_NAME', 'LegumeFrai API');

  // ── Security ────────────────────────────────────────────────────────────────
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  app.enableCors({
    origin: corsOrigin.split(',').map((o) => o.trim()),
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  });

  // ── Versioning ──────────────────────────────────────────────────────────────
  app.setGlobalPrefix('api');

  // ── Global Pipes ────────────────────────────────────────────────────────────
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,        // strip unknown props
      forbidNonWhitelisted: true, // reject requests with unknown props
      transform: true,        // auto-transform payloads
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // ── Global Filters & Interceptors ───────────────────────────────────────────
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(new LoggingInterceptor(), new ResponseInterceptor());

  // ── Swagger ─────────────────────────────────────────────────────────────────
  if (nodeEnv !== 'production') {
    const config = new DocumentBuilder()
      .setTitle(appName)
      .setDescription('API complète pour la plateforme e-commerce LegumeFrai 🥦')
      .setVersion('1.0')
      .addBearerAuth({ type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }, 'access-token')
      .addTag('auth', 'Authentification & gestion des sessions')
      .addTag('users', 'Gestion des utilisateurs')
      .addTag('products', 'Catalogue produits & catégories')
      .addTag('cart', 'Panier utilisateur')
      .addTag('orders', 'Commandes & suivi')
      .addTag('search', 'Recherche full-text')
      .addTag('admin', 'Dashboard administration')
      .addTag('upload', 'Upload d\'images')
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document, {
      swaggerOptions: { persistAuthorization: true },
      customSiteTitle: 'LegumeFrai API Docs',
    });
  }

  await app.listen(port);
  console.log(`\n🚀 ${appName} running on: http://localhost:${port}/api`);
  if (nodeEnv !== 'production') {
    console.log(`📚 Swagger Docs: http://localhost:${port}/api/docs\n`);
  }
}

bootstrap();
