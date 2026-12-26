import type { Request, RequestHandler, Response } from 'express';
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

/** Abre la sesión con un id nuevo tras autenticar (evita la fijación de sesión). */
export function startSession(
  req: Request,
  transportista: { id: string; nombre: string },
): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.regenerate((regenerateError?: Error) => {
      if (regenerateError) {
        return reject(regenerateError);
      }
      req.session.transportistaId = transportista.id;
      req.session.nombre = transportista.nombre;
      req.session.save((saveError?: Error) => (saveError ? reject(saveError) : resolve()));
    });
  });
}

/** Cierra la sesión en el servidor y borra la cookie del navegador. */
export function endSession(req: Request, res: Response): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.destroy((error?: Error) => {
      if (error) {
        return reject(error);
      }
      res.clearCookie(SESSION_COOKIE);
      resolve();
    });
  });
}
