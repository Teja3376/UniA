import { randomUUID } from 'node:crypto';
import {
  Catch,
  HttpException,
  HttpStatus,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import type { ApiError } from '@/common/dto/api-error.dto';
import type { ValidationIssue } from '@/common/pipes/validation.pipe';

const ERROR_CODES: Partial<Record<number, string>> = {
  [HttpStatus.BAD_REQUEST]: 'bad_request',
  [HttpStatus.UNAUTHORIZED]: 'unauthorized',
  [HttpStatus.FORBIDDEN]: 'forbidden',
  [HttpStatus.TOO_MANY_REQUESTS]: 'too_many_requests',
  [HttpStatus.NOT_FOUND]: 'not_found',
  [HttpStatus.CONFLICT]: 'conflict',
  [HttpStatus.SERVICE_UNAVAILABLE]: 'service_unavailable',
};

// Same envelope as money-tear. Never copies the request body into the response or the log,
// so credentials sent to /runs/:id/auth cannot leak through an error.
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const response = http.getResponse<Response>();
    const request = http.getRequest<Request>();

    const status =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const body = exception instanceof HttpException ? exception.getResponse() : null;
    const validation = this.extractValidationIssues(body);
    const message = this.resolveClientMessage(body, status);
    const requestId = randomUUID();

    const errorPayload: ApiError = {
      statusCode: status,
      error: ERROR_CODES[status] ?? (status >= 500 ? 'internal_server_error' : 'request_failed'),
      message,
      requestId,
      path: request.originalUrl ?? request.url,
      timestamp: new Date().toISOString(),
      ...(validation ? { errors: validation } : {}),
    };

    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(
        `${request.method} ${request.originalUrl} -> ${status} [${requestId}]`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    } else {
      this.logger.warn(`${request.method} ${request.originalUrl} -> ${status}: ${message}`);
    }

    response.status(status).json(errorPayload);
  }

  private extractValidationIssues(body: unknown): Record<string, string[]> | null {
    if (typeof body !== 'object' || body === null) return null;
    const errors = (body as { errors?: unknown }).errors;
    if (typeof errors !== 'object' || errors === null) return null;
    return errors as Record<string, string[]>;
  }

  private resolveClientMessage(body: unknown, status: number): string {
    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) return 'An unexpected error occurred';
    if (body && typeof body === 'object' && 'message' in body) {
      const message = (body as ValidationIssue).message;
      if (typeof message === 'string' && message.length > 0) return message;
      if (Array.isArray(message)) return message.join(', ');
    }
    if (typeof body === 'string' && body.length > 0) return body;
    return 'Request failed';
  }
}
