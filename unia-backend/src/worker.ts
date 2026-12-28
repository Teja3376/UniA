import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { WorkerModule } from '@/modules/worker/worker.module';

// The browser runs here, away from the API. Start as many of these as you need.
const app = await NestFactory.createApplicationContext(WorkerModule);
app.enableShutdownHooks();
