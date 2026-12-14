# Ciclohub - Grupo 2

Proyecto común del máster en Ingeniería del Software en la Universidad de Murcia.

## Arquitectura

El proyecto se organiza en un único repositorio que contiene las aplicaciones de frontend y backend.

- **Backend:** monorepo de NestJS compuesto por un API Gateway y tres microservicios.
- **Frontend:** aplicación web independiente para transportistas, desarrollada con NestJS (la de usuarios de ciclohub se hace en el segundo cuatri).

## Requisitos previos

- Git.
- Node.js 24.
- npm.

La versión de Node.js utilizada por el proyecto se encuentra definida en el fichero `.nvmrc`.

Si se dispone de NVM, se puede seleccionar la versión correspondiente mediante:

```bash
nvm install 24
nvm use 24
```

## Instalación

Clonar el repo.

Instalar las dependencias del backend y del frontend desde la raíz del repositorio:

```bash
npm --prefix backend ci
npm --prefix frontend/transportistas ci
```

## Ejecución con Docker

### Requisitos

- Docker.
- Docker Compose.

Antes de levantar el proyecto en Docker comprueba si lo tienes disponible con los siguientes comandos:

```bash
docker --version
docker compose version
docker run hello-world
```

### Configuración y arranque

Desde la raíz del repositorio:

```bash
cp .env.example .env
docker compose up --build -d
```

Docker Compose construye las imágenes del frontend y del backend y ejecuta los cinco componentes de CicloHub junto con Nginx como proxy inverso.

### Acceso a la aplicación

| Recurso                     | URL                                |
| --------------------------- | ---------------------------------- |
| Frontend                    | <http://localhost:8080/>           |
| Healthcheck del frontend    | <http://localhost:8080/health>     |
| Healthcheck del API Gateway | <http://localhost:8080/api/health> |

El puerto de acceso puede modificarse mediante la variable `NGINX_PORT` del fichero `.env`.

### Gestión de contenedores

```bash
# Consultar el estado de los servicios
docker compose ps

# Detener los servicios
docker compose down
```

## Scripts disponibles

Los siguientes scripts están disponibles tanto en el backend como en el frontend de transportistas.

| Comando                | Descripción                                            |
| ---------------------- | ------------------------------------------------------ |
| `npm run build`        | Compilar el proyecto                                   |
| `npm run start`        | Ejecutar la aplicación                                 |
| `npm run start:dev`    | Ejecutar en modo desarrollo                            |
| `npm run lint`         | Analizar el código con ESLint                          |
| `npm run lint:fix`     | Corregir automáticamente errores de ESLint             |
| `npm run format`       | Formatear el código con Prettier                       |
| `npm run format:check` | Comprobar el formato del código                        |
| `npm run test`         | Ejecutar las pruebas unitarias                         |
| `npm run test:ci`      | Ejecutar las pruebas para integración continua         |
| `npm run test:cov`     | Ejecutar las pruebas y generar el informe de cobertura |

En el backend, el comando `npm run build` compila todas las aplicaciones del monorepo.

## Integración continua

El proyecto utiliza GitHub Actions para automatizar las comprobaciones sobre los Pull Requests dirigidos a `main` y los cambios incorporados a dicha rama.

El pipeline se organiza en tres etapas:

1. **Lint:** ESLint, Prettier y comprobación de tipos con TypeScript.
2. **Test:** pruebas unitarias con Jest y pruebas HTTP con Supertest.
3. **Build:** compilación y publicación de artefactos.

La configuración del pipeline se encuentra en `.github/workflows/ci.yml`.

## Contribuciones

El equipo sigue un flujo de trabajo basado en GitHub Flow y utiliza Conventional Commits para los mensajes de commit.

Consultar [CONTRIBUTING.md](CONTRIBUTING.md) antes de realizar cualquier contribución al repositorio.
