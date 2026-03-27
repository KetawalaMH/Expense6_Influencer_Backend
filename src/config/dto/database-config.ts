import { IsString, IsInt, Min, IsBoolean } from 'class-validator';

export class DatabaseConfig {
  @IsString()
  DB_HOST: string;

  @IsInt()
  @Min(1)
  DB_PORT: number;

  @IsString()
  DB_USERNAME: string;

  @IsString()
  DB_PASSWORD: string;

  @IsString()
  DB_NAME: string;

  @IsBoolean()
  DB_SYNCHRONIZE: boolean;
}
