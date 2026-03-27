import { Controller, Post, Get, Body, Query, UseGuards } from '@nestjs/common';
import { InfluencerService } from './influencer.service';
import { ResponseUtil, ApiResponse } from 'src/common/utils/response.util';
import { SignupDto, RequestOtpDto, VerifyOtpDto, SetPasswordDto } from './dtos/signup.dto';
import {
  SignupResponseDto,
  ReferralCodeResponseDto,
  ReferralsResponseDto,
  RequestOtpResponseDto,
  VerifyOtpResponseDto,
} from './dtos/response.dto';
import { AuthGuard } from 'src/common/guards/auth.guard';

@Controller('influencer')
export class InfluencerController {
  constructor(private readonly influencerService: InfluencerService) {}

  @Post('signup/send-otp')
  async requestOtpViaEmail(
    @Body() dto: RequestOtpDto,
  ): Promise<ApiResponse<RequestOtpResponseDto>> {
    const response = await this.influencerService.requestOtpViaEmail(dto);
    return ResponseUtil.ok(response.data, response.message);
  }

  @Post('signup/verify-otp')
  async verifyOtpViaEmail(
    @Body() dto: VerifyOtpDto,
  ): Promise<ApiResponse<VerifyOtpResponseDto>> {
    const response = await this.influencerService.verifyOtpViaEmail(dto);
    return ResponseUtil.ok(response.data, response.message);
  }

  @Post('signup')
  async signup(
    @Body() dto: SignupDto,
  ): Promise<ApiResponse<SignupResponseDto>> {
    const response = await this.influencerService.signup(dto);
    return ResponseUtil.created(response.data, response.message);
  }

  @Post('set-password')
  async setPassword(
    @Body() dto: SetPasswordDto,
  ): Promise<ApiResponse<null>> {
    const response = await this.influencerService.setPassword(dto);
    return ResponseUtil.ok(null, response.message);
  }

  @UseGuards(AuthGuard)
  @Get('referral-code')
  async getReferralCode(
    @Query('user_id') user_id: string,
  ): Promise<ApiResponse<ReferralCodeResponseDto>> {
    const response = await this.influencerService.getMyReferralCode(user_id);
    return ResponseUtil.ok(response.data, response.message);
  }

  @UseGuards(AuthGuard)
  @Get('referrals')
  async getReferrals(
    @Query('user_id') user_id: string,
    @Query('search') search?: string,
    @Query('page') page?: number,
    @Query('perPage') perPage?: number,
  ): Promise<ApiResponse<ReferralsResponseDto>> {
    const response = await this.influencerService.getReferrals({
      user_id,
      search,
      page: page ? Number(page) : undefined,
      perPage: perPage ? Number(perPage) : undefined,
    });
    return ResponseUtil.ok(response.data, response.message);
  }
}
