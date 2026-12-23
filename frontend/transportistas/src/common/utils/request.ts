import type { Request } from 'express';

/** Peticiones fetch/AJAX que esperan JSON (las hacen los scripts de public/js). */
export function wantsJson(req: Request): boolean {
  const accept = req.headers.accept ?? '';
  return req.xhr || (accept.includes('application/json') && !accept.includes('text/html'));
}
