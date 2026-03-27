import { Injectable, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AuthGuard as NestAuthGuard } from '@nestjs/passport';

@Injectable()
export class AuthGuard extends NestAuthGuard('jwt') {
    handleRequest(err, user, info) {
        if (err || !user) {
            throw new UnauthorizedException('Invalid or missing token');
        }
        return user;
    }
}
