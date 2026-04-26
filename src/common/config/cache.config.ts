import { ConfigService } from '@nestjs/config';
import { CacheModuleOptions } from '@nestjs/cache-manager';

export const cacheConfig = (config: ConfigService): CacheModuleOptions => {
  const useRedis = config.get<string>('USE_REDIS') === 'true';

  if (useRedis) {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const redisStore = require('cache-manager-redis-store');
    return {
      store: redisStore,
      host: config.get<string>('REDIS_HOST', 'localhost'),
      port: config.get<number>('REDIS_PORT', 6379),
      password: config.get<string>('REDIS_PASSWORD') || undefined,
      ttl: 300, // default 5 min
    };
  }

  // In-memory fallback (great for development)
  return {
    ttl: 300,
    max: 1000, // max 1000 items in memory
  };
};
