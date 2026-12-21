# Pruebas de aceptación de SCRUM-28

Historia de usuario: [Activar un gestor](https://gap-adrianrr-um.atlassian.net/browse/SCRUM-28).

Subtarea: [SCRUM-111](https://gap-adrianrr-um.atlassian.net/browse/SCRUM-111).

## Ejecución

La suite `backend/apps/api-gateway/test/activar-gestor.e2e-spec.ts` levanta los módulos reales de API Gateway y Usuarios. El microservicio Usuarios escucha en un puerto libre y el cliente HTTP del gateway lo invoca sin simular su respuesta. La suite utiliza PostgreSQL y obtiene el JWT de administrador a través del endpoint de login del gateway.

Desde la raíz del repositorio, con las dependencias instaladas y una base PostgreSQL exclusiva de pruebas, configurar `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_NAME`, `DB_SYNCHRONIZE=true` y `JWT_SECRET`. Ejecutar:

```bash
npm --prefix backend run test:e2e:gateway
```

Las 18 pruebas de aceptación se ejecutan automáticamente con la suite E2E del backend, incluida en la CI. Se crean gestores de prueba en estado pendiente y un administrador con identificadores propios. La limpieza elimina los registros creados por estos escenarios.

## Resultados de la ejecución del 21/12/2026

| Criterio | Verificación | Resultado |
| --- | --- | --- |
| Activación válida | HTTP 200 para ambos planes; conserva el identificador, nombre, CIF y política de uso; persiste una suscripción activa. | Superado |
| Acceso tras activación | Antes de activar se deniega la generación de códigos (409); después se genera y persiste el código (201) con ambos planes. La generación se comprueba directamente en Usuarios porque todavía no tiene ruta en el gateway. | Superado para SCRUM-13; acceso a Flota pendiente |
| Plan Básico | La respuesta contiene 10 estaciones, 10 anclajes por estación y 100 bicicletas; el plan queda persistido. | Superado para la API de activación; aplicación de límites pendiente |
| Plan Premium | La respuesta contiene límites nulos y se persiste Premium. | Superado para la API de activación; aplicación en Flota pendiente |
| Plan inválido | Plan ausente, nulo, vacío o desconocido devuelve 400; el gestor y el número de suscripciones quedan sin cambios. | Superado |
| Acceso no autorizado | Token ausente, inválido o caducado devuelve 401; el rol GESTOR recibe 403; sin cambios en persistencia. | Superado |
| Gestor inexistente o identificador inválido | 404 o 400 respectivamente; sin creación accidental. | Superado |
| Estado incompatible | Gestor activo, suspendido o dado de baja devuelve 409; conserva su suscripción. | Superado |
| Activación concurrente | Dos peticiones simultáneas obtienen 200 y 409; se conserva únicamente la suscripción aceptada. | Superado |

La generación de códigos usa un JWT de gestor firmado para la prueba, ya que aún no existe un login de gestores en el proyecto. Todas las peticiones de activación se ejecutan mediante el gateway.

## Verificación y limitaciones

- 18/18 pruebas de aceptación de SCRUM-28.
- 123/123 pruebas unitarias y de controlador del backend.
- 37/37 pruebas E2E del backend, incluidas las 18 de aceptación.
- TypeScript, ESLint, Prettier y compilación del backend correctos.

Pendiente de verificar tras la integración de Kafka y las funcionalidades de Flota (SCRUM-14 y SCRUM-15):

- Que el gestor Básico pueda registrar la décima estación y la bicicleta número 100, pero no la siguiente.
- Que una estación Básica deba tener exactamente diez anclajes.
- Que Premium no tenga los límites de cantidad del plan Básico.

La suite actual verifica los datos devueltos por la API y guardados en Usuarios. La aplicación efectiva de las restricciones en Flota es una comprobación pendiente.
