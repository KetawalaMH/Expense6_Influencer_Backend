import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { ReferralEntry, User } from 'src/user/entities/user.entity';
import { PaymentPlan } from 'src/master-data/entities/payment-plan.entity';
import { handleHttpException } from 'src/common/utils/exception.util';
import { ERROR_MESSAGES } from 'src/common/constants/error-messages';
import { ServiceResponse } from 'src/common/utils/response.util';
import {
  SignupDto,
  RequestOtpDto,
  VerifyOtpDto,
  SetPasswordDto,
} from './dtos/signup.dto';
import {
  SignupResponseDto,
  ReferralCodeResponseDto,
  ReferralsResponseDto,
  RequestOtpResponseDto,
  VerifyOtpResponseDto,
} from './dtos/response.dto';
import { EmailService } from 'src/common/services/email.service';
import { generateOtp } from 'src/common/utils/otp.util';
import { generateOtpReferenceCode } from 'src/common/utils/reference.util';
import { generateOtpEmailTemplate } from 'src/common/templates/emails/otp-email.template';

@Injectable()
export class InfluencerService {
  private readonly logger = new Logger(InfluencerService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,

    @InjectRepository(PaymentPlan)
    private readonly paymentPlanRepository: Repository<PaymentPlan>,

    private jwtService: JwtService,
    private readonly emailService: EmailService,
  ) {}

  /* -------------------- Helpers -------------------- */

  private generateCode(): string {
    return crypto.randomBytes(3).toString('hex').toUpperCase(); // 6-char HEX
  }

  private async isCodeTaken(code: string): Promise<boolean> {
    const count = await this.userRepository
      .createQueryBuilder('u')
      .where(`u.referral_codes @> :needle`, {
        needle: JSON.stringify([{ code }]),
      })
      .getCount();
    return count > 0;
  }

  async generateUniqueUserId(): Promise<string> {
    const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    const ALPHABET_LEN = ALPHABET.length;
    const MAX_RETRIES = 10;
    const ID_REGEX = /^[A-Z0-9]{8}$/;

    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      let timestamp = Date.now();
      let timestampPart = '';
      while (timestamp > 0 && timestampPart.length < 5) {
        const idx = timestamp % ALPHABET_LEN;
        timestampPart = ALPHABET[idx] + timestampPart;
        timestamp = Math.floor(timestamp / ALPHABET_LEN);
      }
      timestampPart = timestampPart.padStart(5, ALPHABET[0]);

      const randomBytes = crypto.randomBytes(3);
      let randomPart = '';
      for (let i = 0; i < 3; i++) {
        const idx = randomBytes[i] % ALPHABET_LEN;
        randomPart += ALPHABET[idx];
      }

      const uniqueId = `${timestampPart}${randomPart}`;

      if (!ID_REGEX.test(uniqueId)) continue;

      const exists = await this.userRepository.findOne({
        where: { unique_id: uniqueId },
      });

      if (!exists) return uniqueId;
    }

    throw new Error('Failed to generate unique ID after maximum retries');
  }

  async getOrCreateReferralCodeForUser(
    user_id: string,
  ): Promise<string | null> {
    const user = await this.userRepository.findOne({
      where: { id: user_id, is_active: true },
    });
    if (!user) return null;

    const codes: ReferralEntry[] = Array.isArray(user.referral_codes)
      ? [...user.referral_codes]
      : [];

    // Find existing unused code
    const activeEntry = codes.find((e) => !e.used_at && e.code);
    if (activeEntry) return activeEntry.code;

    // Count used codes
    const usedCount = codes.filter((e) => !!e.used_at).length;
    const MAX_USED_CODES = 2;
    if (usedCount >= MAX_USED_CODES) return null;

    // Generate new unique code
    let newCode = '';
    const MAX_RETRIES = 6;
    for (let i = 0; i < MAX_RETRIES; i++) {
      const candidate = this.generateCode();
      const taken = await this.isCodeTaken(candidate);
      if (!taken) {
        newCode = candidate;
        break;
      }
    }

    if (!newCode) {
      throw new Error('Could not create a unique referral code.');
    }

    return newCode;
  }

  /* -------------------- OTP Processing -------------------- */

  async requestOtpViaEmail(
    dto: RequestOtpDto,
  ): Promise<ServiceResponse<RequestOtpResponseDto>> {
    const email = dto.email.trim().toLowerCase();

    const { code: latest_otp, createdAt: latest_otp_created_at } =
      generateOtp();
    const latest_otp_reference = generateOtpReferenceCode();
    const html = generateOtpEmailTemplate(latest_otp);

    const existingUser = await this.userRepository.findOne({
      where: { email },
    });

    if (existingUser) {
      if (existingUser.is_active) {
        throw new BadRequestException(
          'An account with this email already exists. Please login using your existing credentials.',
        );
      }
      await this.userRepository.update(existingUser.id, {
        latest_otp,
        latest_otp_created_at,
        latest_otp_reference,
      });
    } else {
      const newUser = this.userRepository.create({
        email,
        latest_otp,
        latest_otp_created_at,
        latest_otp_reference,
        sign_up_via: 1, // APP
        is_active: false,
        is_email_verified: false,
        is_influencer: true,
      });
      await this.userRepository.save(newUser);
    }

    const emailResponse = await this.emailService.sendOtpEmail(email, html);
    if (!emailResponse.success) {
      throw new BadRequestException(
        'Failed to send OTP email. Please try again.',
      );
    }

    return {
      success: true,
      message: 'OTP sent successfully via email.',
      data: { otp_reference: latest_otp_reference },
    };
  }

  async verifyOtpViaEmail(
    dto: VerifyOtpDto,
  ): Promise<ServiceResponse<VerifyOtpResponseDto>> {
    const { email, otp, reference_code } = dto;
    const normalizedEmail = email.trim().toLowerCase();

    const user = await this.userRepository.findOne({
      where: {
        email: normalizedEmail,
        latest_otp: otp.trim(),
        latest_otp_reference: reference_code.trim(),
      },
    });

    if (!user) {
      throw new BadRequestException('Invalid OTP or reference code.');
    }

    if (
      user.latest_otp_created_at &&
      user.latest_otp_created_at < new Date(Date.now() - 2 * 60 * 1000)
    ) {
      throw new BadRequestException('OTP has expired.');
    }

    await this.userRepository.update(user.id, {
      latest_otp: undefined,
      latest_otp_created_at: undefined,
      latest_otp_reference: undefined,
      is_email_verified: true,
    });

    return {
      success: true,
      message:
        'OTP verified successfully. You can now complete your registration.',
      data: { verified: true },
    };
  }

  /* -------------------- Signup -------------------- */

  async signup(dto: SignupDto): Promise<ServiceResponse<SignupResponseDto>> {
    const email = dto.email.trim().toLowerCase();

    try {
      // Check if user already exists
      const existingUser = await this.userRepository.findOne({
        where: { email },
      });

      if (!existingUser || !existingUser.is_email_verified) {
        throw new BadRequestException(
          'Email not verified. Please verify your OTP first.',
        );
      }

      if (existingUser.is_active) {
        throw new BadRequestException(
          'An account with this email already exists. Please login using your existing credentials.',
        );
      }

      // Get Free Plan
      const free_plan = await this.paymentPlanRepository.findOne({
        where: { is_active: true, name: 'Free' },
        select: ['id'],
      });

      if (!free_plan) {
        throw new InternalServerErrorException(
          'Free plan not found in database.',
        );
      }

      // Update the verified user explicitly
      existingUser.full_name = dto.full_name.trim();
      existingUser.phone_number = dto.phone_number?.trim();
      existingUser.country_code = dto.country_code?.trim();
      existingUser.plan_id = free_plan.id;
      existingUser.is_payment_plan_set = true;
      existingUser.plan_activated_date = new Date();
      existingUser.current_plan_activated_date = new Date();
      existingUser.current_plan_expire_date = new Date('9999-12-31 23:59:59');
      existingUser.product_id = 'com.expen6.app.free';
      existingUser.sign_up_via = 1; // APP
      existingUser.is_influencer = true;
      existingUser.is_active = true;
      existingUser.is_profile_completed = true;

      let savedUser = await this.userRepository.save(existingUser);

      // Generate referral code
      const referralCode = await this.getOrCreateReferralCodeForUser(
        savedUser.id,
      );

      if (referralCode == null) {
        throw new BadRequestException(
          'Could not create a unique referral code.',
        );
      }

      // Add referral code to user
      const codes = savedUser.referral_codes || [];
      const entry: ReferralEntry = {
        code: referralCode,
        created_at: new Date().toISOString(),
        used_at: null,
      };
      codes.push(entry);

      savedUser.referral_code = referralCode;
      savedUser.referral_codes = codes;

      // Generate unique_id
      const unique_id = await this.generateUniqueUserId();
      savedUser.unique_id = unique_id;

      savedUser = await this.userRepository.save(savedUser);

      // Generate JWT token
      const token = this.jwtService.sign({ sub: savedUser.id });

      this.logger.log(`Influencer created successfully: ${email}`);

      return {
        success: true,
        message: 'Influencer account created successfully.',
        data: { token, user: savedUser },
      };
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      this.logger.error('Error creating influencer account', error.stack);
      handleHttpException(error, this.logger, ERROR_MESSAGES.USER_SAVE_FAILED);
      throw new InternalServerErrorException(ERROR_MESSAGES.USER_SAVE_FAILED);
    }
  }

  /* -------------------- Set Password -------------------- */

  async setPassword(params: {
    user_id: string;
    pin: string;
    confirm_pin: string;
  }): Promise<ServiceResponse<null>> {
    const { user_id, pin, confirm_pin } = params;

    // Input validation
    if (!user_id?.trim() || !pin?.trim() || !confirm_pin?.trim()) {
      throw new BadRequestException('All fields are required.');
    }

    if (pin !== confirm_pin) {
      throw new BadRequestException(
        'Password and confirm Password do not match.',
      );
    }

    try {
      // Find user
      const user = await this.userRepository.findOne({
        where: {
          id: user_id.trim(),
          is_active: true,
        },
      });

      if (!user) {
        throw new NotFoundException(ERROR_MESSAGES.USER_NOT_FOUND);
      }
      // Hash the new PIN
      const hashedPin = await bcrypt.hash(pin, 10);

      if (user.latest_password) {
        if (hashedPin === user.latest_password) {
          throw new BadRequestException(
            'New Password/PIN cannot be the same as the current Password/PIN.',
          );
        }
      }
      // Update user with new PIN
      await this.userRepository.update(user.id, {
        latest_password: hashedPin,
        last_password: user.latest_password || hashedPin,
        latest_password_created_at: new Date(),
        is_account_verified: true,
        token: undefined,
      });

      this.logger.log(`Password set successfully for user: ${user.id}`);

      return {
        success: true,
        message: 'Password/PIN set successfully.',
        data: null,
      };
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }

      this.logger.error('Error setting password', error.stack);
      handleHttpException(
        error,
        this.logger,
        ERROR_MESSAGES.USER_UPDATE_FAILED,
      );
      throw new InternalServerErrorException(ERROR_MESSAGES.USER_UPDATE_FAILED);
    }
  }

  /* -------------------- Referral Code -------------------- */

  async getMyReferralCode(
    user_id: string,
  ): Promise<ServiceResponse<ReferralCodeResponseDto>> {
    try {
      const user = await this.userRepository.findOne({
        where: { id: user_id, is_active: true, is_influencer: true },
      });

      if (!user) {
        throw new BadRequestException('Influencer not found.');
      }

      let referralCode = user.referral_code;

      // If no code yet, generate one
      if (!referralCode) {
        referralCode = await this.getOrCreateReferralCodeForUser(user_id);

        if (referralCode) {
          const codes = user.referral_codes || [];
          codes.push({
            code: referralCode,
            created_at: new Date().toISOString(),
            used_at: null,
          });
          user.referral_code = referralCode;
          user.referral_codes = codes;
          await this.userRepository.save(user);
        }
      }

      return {
        success: true,
        message: 'Referral code retrieved successfully.',
        data: { referral_code: referralCode || '' },
      };
    } catch (error) {
      this.logger.error('Error getting referral code', error.stack);
      handleHttpException(error, this.logger, 'Failed to get referral code.');
      throw new InternalServerErrorException('Failed to get referral code.');
    }
  }

  /* -------------------- Referral List -------------------- */

  async getReferrals(params: {
    user_id: string;
    search?: string;
    page?: number;
    perPage?: number;
  }): Promise<ServiceResponse<ReferralsResponseDto>> {
    try {
      const { user_id, search, page = 1, perPage = 10 } = params;

      const user = await this.userRepository.findOne({
        where: { id: user_id, is_active: true, is_influencer: true },
      });

      if (!user) {
        throw new BadRequestException('Influencer not found.');
      }

      // 1 USD per referral (calculated from the overall absolute total)
      const EARN_PER_REFERRAL_USD = 1;

      if (!user.referral_code) {
        return {
          success: true,
          message: 'Referrals retrieved successfully.',
          data: {
            referral_code: null,
            total_referrals: 0,
            total_earning: 0,
            page,
            perPage,
            totalItems: 0,
            totalPages: 0,
            items: [],
          },
        };
      }

      const qb = this.userRepository
        .createQueryBuilder('u')
        .where('u.activated_referral_code = :code', {
          code: user.referral_code,
        });

      if (search && search.trim() !== '') {
        qb.andWhere(
          '(u.full_name ILIKE :search OR u.user_name ILIKE :search)',
          { search: `%${search.trim()}%` },
        );
      }

      const totalCount = await qb.getCount();

      qb.orderBy('u.created_at', 'DESC')
        .skip((page - 1) * perPage)
        .take(perPage);

      qb.select([
        'u.id',
        'u.user_name',
        'u.full_name',
        'u.unique_id',
        'u.created_at',
        'u.is_active',
      ]);

      const users = await qb.getMany();

      const absoluteTotal = await this.userRepository.count({
        where: { activated_referral_code: user.referral_code },
      });

      const total_earning = absoluteTotal * EARN_PER_REFERRAL_USD;

      const referrals = users.map((u) => ({
        user_name: u.user_name || u.full_name || null,
        unique_id: u.unique_id || null,
        created_date: u.created_at ? u.created_at.toISOString() : null,
        status: u.is_active ? 'Active' : 'Inactive',
      }));

      const totalPages = Math.ceil(totalCount / perPage);

      return {
        success: true,
        message: 'Referrals retrieved successfully.',
        data: {
          referral_code: user.referral_code,
          total_referrals: totalCount,
          total_earning,
          page,
          perPage,
          totalItems: totalCount,
          totalPages,
          items: referrals,
        },
      };
    } catch (error) {
      this.logger.error('Error fetching referrals', error.stack);
      handleHttpException(error, this.logger, 'Failed to fetch referrals.');
      throw new InternalServerErrorException('Failed to fetch referrals.');
    }
  }
}
