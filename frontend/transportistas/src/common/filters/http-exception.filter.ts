import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { wantsJson } from '../utils/request';

/** Extrae el mensaje legible de una HttpException (texto o lista de textos). */
export function httpErrorMessages(exception: HttpException): string[] {
  const body = exception.getResponse();
  if (typeof body === 'string') {
    return [body];
  }
  const message = (body as { message?: unknown }).message;
  if (Array.isArray(message)) {
    return message.map(String);
  }
  return [typeof message === 'string' ? message : exception.message];
}

/**
 * Respuesta de error uniforme: JSON para las llamadas fetch de los scripts y
 * una vista Handlebars para la navegación normal.
 */
@Catch()
export class AppExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('Errors');

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request>();
    const res = ctx.getResponse<Response>();
    if (res.headersSent) {
      return;
    }

    let status: number = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Se ha producido un error inesperado.';
    if (exception instanceof HttpException) {
      status = exception.getStatus();
      message =
        exception instanceof NotFoundException
          ? 'La página que buscas no existe.'
          : httpErrorMessages(exception).join('. ');
    } else {
      this.logger.error(exception);
    }

    if (wantsJson(req)) {
      res.status(status).json({ statusCode: status, message });
      return;
    }
    res.status(status).render('errors/error', { title: `Error ${status}`, status, message });
  }
}
