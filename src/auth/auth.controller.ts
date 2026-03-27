import {
  Controller,
  Post,
  Body,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { ResponseUtil, ApiResponse } from 'src/common/utils/response.util';
import { LoginResponseDto } from './dtos/response.dto';
import { LoginDto } from './dtos/login.dto';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('login-email')
  async loginWithEmail(
    @Body() dto: LoginDto,
  ): Promise<ApiResponse<LoginResponseDto>> {
    const response = await this.authService.loginWithEmail({
      email: dto.email,
      pin: dto.pin,
      push_id: dto.push_id,
    });
    return ResponseUtil.ok(response.data, response.message);
  }

  @Post('logout')
  async logout(@Body() dto: { user_id: string }): Promise<ApiResponse<null>> {
    const response = await this.authService.logout(dto);
    return ResponseUtil.ok(null, response.message);
  }
}
