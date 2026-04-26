import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';

export const databaseConfig = (config: ConfigService): TypeOrmModuleOptions => ({
  type: 'postgres',
  url: config.get<string>('DB_URL'),

  // Auto-discover all entities from feature modules
  autoLoadEntities: true,

  // Auto-sync schema in dev – set to false in production and use migrations
  synchronize: config.get<string>('NODE_ENV') !== 'production',

  // Enable logging in development
  logging: config.get<string>('NODE_ENV') === 'development' ? ['error', 'warn'] : false,

  // Connection pooling for scalability
  extra: {
    max: 20,      // max pool connections
    min: 2,       // min pool connections
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  },

  // SSL for Neon (Neon requires SSL)
  ssl: { rejectUnauthorized: false },

  // Migrations folder
  migrations: ['dist/common/migrations/*.js'],
  migrationsTableName: 'migrations_history',
});
