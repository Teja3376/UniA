import { Module } from '@nestjs/common';
import { EgressProxy } from '@/infra/network/egress-proxy.service';
import { TargetPolicy } from '@/infra/network/target-policy.service';

@Module({ providers: [TargetPolicy, EgressProxy], exports: [TargetPolicy, EgressProxy] })
export class NetworkModule {}
