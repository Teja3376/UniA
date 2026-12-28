import { Module } from '@nestjs/common';
import { NeonJwtVerifier } from '@/modules/auth/services/neon-jwt.verifier';
import { JwtAuthGuard } from '@/modules/auth/guards/jwt-auth.guard';

@Module({
  providers: [NeonJwtVerifier, JwtAuthGuard],
  exports: [NeonJwtVerifier, JwtAuthGuard],
})
export class AuthModule {}
