import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  NotFoundException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UserService } from '../user/user.service';
import { handleHttpException } from 'src/common/utils/exception.util';
import { ERROR_MESSAGES } from 'src/common/constants/error-messages';
import { ServiceResponse } from 'src/common/utils/response.util';
import { LoginResponseDto } from './dtos/response.dto';
import { User } from 'src/user/entities/user.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InfluencerService } from '../influencer/influencer.service';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private jwtService: JwtService,
    private usersService: UserService,

    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly influencerService: InfluencerService,
  ) {}

  async loginWithEmail(params: {
    email?: string;
    push_id?: string;
    pin: string;
  }): Promise<ServiceResponse<LoginResponseDto>> {
    const { email, push_id, pin } = params;

    if (!email?.trim() || !pin?.trim()) {
      throw new BadRequestException('Email and PIN are required.');
    }

    try {
      const user = await this.usersService.findByEmail(email.trim());

      if (!user) {
        throw new UnauthorizedException(
          ERROR_MESSAGES.USER_NOT_FOUND || 'User not found',
        );
      }

      if (!user.latest_password) {
        throw new UnauthorizedException('User authentication data not found');
      }

      if (user.is_disabled) {
        throw new UnauthorizedException(
          'Your account has been disabled. Please contact support.',
        );
      }

      // Verify PIN
      const isMatch = await bcrypt.compare(pin.trim(), user.latest_password);
      if (!isMatch) {
        throw new UnauthorizedException('Invalid PIN');
      }

      // If logging into the portal for the first time, make them an influencer
      if (!user.is_influencer) {
        user.is_influencer = true;
      }

      // Ensure they have a referral code
      if (!user.referral_code) {
        const referralCode =
          await this.influencerService.getOrCreateReferralCodeForUser(user.id);
        if (referralCode) {
          const codes = user.referral_codes || [];
          codes.push({
            code: referralCode,
            created_at: new Date().toISOString(),
            used_at: null,
          });
          user.referral_code = referralCode;
          user.referral_codes = codes;
        }
      }

      // Generate JWT token
      const token = this.jwtService.sign({ sub: user.id });

      user.push_id = push_id || '';
      user.token = token;
      await this.userRepository.save(user);

      this.logger.log(`Influencer login successful for user: ${user.id}`);

      return {
        success: true,
        message: 'Login successful.',
        data: { token, user },
      };
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException ||
        error instanceof UnauthorizedException
      ) {
        throw error;
      }

      this.logger.error('Error in influencer login:', error.stack);
      handleHttpException(error, this.logger, ERROR_MESSAGES.LOGIN_FAILED);
      throw new InternalServerErrorException(
        ERROR_MESSAGES.LOGIN_FAILED || 'Login operation failed',
      );
    }
  }

  async logout(dto: { user_id: string }): Promise<ServiceResponse<null>> {
    try {
      const { user_id } = dto;

      if (!user_id) {
        throw new BadRequestException('User ID is required to logout.');
      }

      const user = await this.usersService.findByUserIdToLogOut(user_id);
      if (!user) {
        throw new NotFoundException(ERROR_MESSAGES.USER_NOT_FOUND);
      }

      const flag = await this.usersService.invalidateToken(user_id);
      this.logger.log(`Influencer logout successful: ${user_id}`);

      if (!flag) {
        throw new InternalServerErrorException(
          'Failed to invalidate user session.',
        );
      }

      return {
        success: true,
        message: 'Logged out successfully.',
        data: null,
      };
    } catch (error) {
      this.logger.error('Error during influencer logout', error.stack);
      handleHttpException(error, this.logger, 'Logout failed.');
      return {
        success: false,
        message: 'Logout failed.',
        data: null,
      };
    }
  }
}
