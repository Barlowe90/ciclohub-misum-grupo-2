import { NestExpressApplication } from '@nestjs/platform-express';
import hbs from 'hbs';
import { join } from 'node:path';
import { AppExceptionFilter } from './common/filters/http-exception.filter';
import { registerHelpers } from './common/hbs-helpers';

/**
 * Configuración MVC compartida por main.ts y los tests e2e:
 * vistas Handlebars, parciales, helpers, ficheros estáticos y filtro de errores.
 */
export function configureApp(app: NestExpressApplication): void {
  app.useGlobalFilters(new AppExceptionFilter());
  app.useStaticAssets(join(process.cwd(), 'public'));
  app.setBaseViewsDir(join(process.cwd(), 'src/views'));
  app.setViewEngine('hbs');
  app.set('view options', { layout: 'layouts/main' });
  hbs.registerPartials(join(process.cwd(), 'src/views/partials'));
  registerHelpers();
}
