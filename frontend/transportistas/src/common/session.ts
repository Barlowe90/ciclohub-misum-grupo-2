import type { RequestHandler } from 'express';
import session from 'express-session';
import { config } from '../config';

export const SESSION_COOKIE = 'transportistas.sid';
const SESSION_MAX_AGE = 8 * 60 * 60 * 1000;

/** Sesión web con cookie: solo identifica al transportista en el frontend. */
export function sessionMiddleware(): RequestHandler {
  return session({
    name: SESSION_COOKIE,
    secret: config.sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      // Solo por HTTPS si la petición llegó por HTTPS (en Docker se entra por HTTP).
      secure: 'auto',
      maxAge: SESSION_MAX_AGE,
    },
  });
}
