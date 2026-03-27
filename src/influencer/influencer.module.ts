import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { User } from 'src/user/entities/user.entity';
import { PaymentPlan } from 'src/master-data/entities/payment-plan.entity';
import { InfluencerService } from './influencer.service';
import { InfluencerController } from './influencer.controller';
import { EmailService } from 'src/common/services/email.service';

@Module({
  imports: [
    ConfigModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET') || 'defaultSecret',
        signOptions: { expiresIn: '30d' },
      }),
    }),
    TypeOrmModule.forFeature([User, PaymentPlan]),
  ],
  providers: [InfluencerService, EmailService],
  controllers: [InfluencerController],
  exports: [InfluencerService],
})
export class InfluencerModule {}
