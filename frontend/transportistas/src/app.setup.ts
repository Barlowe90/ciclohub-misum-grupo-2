import { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import hbs from 'hbs';
import { join } from 'node:path';
import { AppExceptionFilter } from './common/filters/http-exception.filter';
import { registerHelpers } from './common/hbs-helpers';
import { sessionMiddleware } from './common/session';

/**
 * Configuración MVC compartida por main.ts y los tests e2e:
 * ficheros estáticos, sesión, vistas Handlebars, parciales, helpers y filtro de errores.
 */
export function configureApp(app: NestExpressApplication): void {
  app.useGlobalFilters(new AppExceptionFilter());
  app.useStaticAssets(join(process.cwd(), 'public'));

  // nginx indica en X-Forwarded-Proto si el navegador entró por HTTPS.
  app.set('trust proxy', 1);
  app.use(sessionMiddleware());
  // Datos de sesión disponibles en todas las vistas (cabecera, menú...).
  app.use((req: Request, res: Response, next: NextFunction) => {
    res.locals.isAuthenticated = Boolean(req.session.transportistaId);
    res.locals.userName = req.session.nombre;
    next();
  });

  app.setBaseViewsDir(join(process.cwd(), 'src/views'));
  app.setViewEngine('hbs');
  app.set('view options', { layout: 'layouts/main' });
  hbs.registerPartials(join(process.cwd(), 'src/views/partials'));
  registerHelpers();
}
