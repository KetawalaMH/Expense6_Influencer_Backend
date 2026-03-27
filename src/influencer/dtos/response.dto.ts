import { User } from 'src/user/entities/user.entity';

export class SignupResponseDto {
  token: string;
  user: User;
}

export class ReferralCodeResponseDto {
  referral_code: string;
}

export class ReferralItemDto {
  user_name: string | null;
  unique_id: string | null;
  created_date: string | null;
  status: string | null;
}

export class ReferralsResponseDto {
  referral_code: string | null;
  items: ReferralItemDto[];
  total_referrals: number;
  total_earning: number;
  page: number;
  perPage: number;
  totalItems: number;
  totalPages: number;
}

export class RequestOtpResponseDto {
  otp_reference: string;
}

export class VerifyOtpResponseDto {
  verified: boolean;
}
