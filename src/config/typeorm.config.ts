import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { validateSync } from 'class-validator';
import { DatabaseConfig } from './dto/database-config';

@Injectable()
export class TypeOrmConfigService {
  private readonly logger = new Logger(TypeOrmConfigService.name);
  private readonly config: DatabaseConfig;

  constructor(private readonly configService: ConfigService) {
    this.config = this.validateConfig();
    this.logResolvedConfig();
  }

  private validateConfig(): DatabaseConfig {
    const config = new DatabaseConfig();

    config.DB_HOST = this.configService.get<string>('DB_HOST') ?? '';
    config.DB_PORT = Number(this.configService.get<string>('DB_PORT'));
    config.DB_USERNAME = this.configService.get<string>('DB_USERNAME') ?? '';
    config.DB_PASSWORD = this.configService.get<string>('DB_PASSWORD') ?? '';
    config.DB_NAME = this.configService.get<string>('DB_NAME') ?? '';
    config.DB_SYNCHRONIZE = false;

    const errors = validateSync(config, { skipMissingProperties: false });
    if (errors.length > 0) {
      this.logger.error(
        'Invalid database configuration:',
        JSON.stringify(errors, null, 2),
      );
      throw new Error('Database configuration validation failed');
    }
    return config;
  }

  private logResolvedConfig() {
    this.logger.log(
      `DB config -> host=${this.config.DB_HOST} port=${this.config.DB_PORT} ` +
        `db=${this.config.DB_NAME} user=${this.config.DB_USERNAME} ` +
        `synchronize=${this.config.DB_SYNCHRONIZE}`,
    );
  }

  getTypeOrmConfig(): TypeOrmModuleOptions {
    const useSsl = (process.env.DB_SSL ?? '').toLowerCase() === 'true';

    return {
      type: 'postgres',
      host: this.config.DB_HOST,
      port: this.config.DB_PORT,
      username: this.config.DB_USERNAME,
      password: this.config.DB_PASSWORD,
      database: this.config.DB_NAME,

      entities: [__dirname + '/../**/*.entity.{ts,js}'],
      synchronize: this.config.DB_SYNCHRONIZE,

      logger: 'advanced-console',
      logging: ['error', 'warn'],
      maxQueryExecutionTime: 1000,

      ssl: useSsl ? { rejectUnauthorized: false } : false,

      extra: {
        application_name: 'expen6-influencers',
        keepAlive: true,
        connectionTimeoutMillis: 30000,
        idleTimeoutMillis: 30000,
        max: 10,
      },
      retryAttempts: 10,
      retryDelay: 2000,
    };
  }
}
