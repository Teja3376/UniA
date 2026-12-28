import { Module } from '@nestjs/common';
import { SecretBox } from '@/infra/crypto/secret-box.service';

@Module({ providers: [SecretBox], exports: [SecretBox] })
export class CryptoModule {}
