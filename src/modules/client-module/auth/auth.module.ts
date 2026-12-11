import { forwardRef, Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { UsersModule } from '../users/users.module';
import { JwtGuard } from './jwt.guard';
import { MailModule } from '../mail/mail.modules';
import { TokenService } from './token/token.service';
import { NotificationModule } from 'src/modules/notification/notification.module';
import { OtpService } from './otp/otp.service';

@Module({
  imports:[forwardRef(()=>UsersModule), MailModule, NotificationModule],
  controllers: [AuthController],
  providers: [AuthService, JwtGuard, TokenService, OtpService],
  exports: [TokenService],
})
export class AuthModule {}
