# Fit App

App de gimnasio para competir entre amigos: cada grupo tiene sus ejercicios, cada persona registra su marca, y el ranking se ordena solo. Las marcas dudosas se disputan por votación. También incluye rutina semanal y cronómetro.

- **App:** https://duver0.github.io/fit-app
- **API:** https://fit-app-lake-gamma.vercel.app/graphql

## Tecnologías

| Parte | Con qué está hecha | Dónde corre |
|---|---|---|
| App (web instalable) | React Native + Expo, Expo Router, Apollo Client, Zustand | GitHub Pages |
| API | NestJS, GraphQL (code-first), Prisma | Vercel (serverless) |
| Base de datos | PostgreSQL | Neon |
| Tareas programadas | GitHub Actions, cada hora | — |

## Mapa de carpetas

```
fit-app/
├── apps/
│   ├── api/                    API (NestJS)
│   │   ├── prisma/             Modelo de datos y migraciones
│   │   └── src/
│   │       ├── common/         Lo compartido: modelos GraphQL, guards, permisos de grupo
│   │       ├── modules/        Un módulo por tema (groups, exercises, disputes…)
│   │       └── app.module.ts   Une todos los módulos
│   └── mobile/                 App (Expo)
│       ├── app/                Pantallas: la ruta del archivo es la URL
│       ├── public/             Service worker, manifest e iconos
│       ├── src/                Todo lo que usan las pantallas (detalle abajo)
│       └── __tests__/
├── api/                        Puntos de entrada de Vercel (ver nota)
├── docs/                       Especificaciones y decisiones, por funcionalidad
└── scripts/                    Build de Vercel
```

> **¿Por qué hay dos `api`?** Vercel exige que sus funciones estén en `/api` en la raíz. Son dos archivos cortos que solo arrancan el código de `apps/api`.

### Dentro de `apps/mobile/src`

| Carpeta | Qué contiene |
|---|---|
| `components/ui/` | Piezas genéricas: botones, ventanas, avatares |
| `components/{exercises,groups,routine,disputes,ranking}/` | Ventanas y tarjetas de cada tema |
| `graphql/` | Consultas y mutaciones, un archivo por tema |
| `hooks/` | Lógica reutilizable (`useAuth`, `useRanking`, `useDisputes`…) |
| `stores/` | Estado global: sesión, tema, cronómetro |
| `lib/` | Conexión con el exterior: Apollo, sesión, avisos, sonido |
| `theme/` | Colores claro y oscuro |
| `constants/`, `utils/` | Unidades de medida, días, formato de números |

### Dentro de cada módulo de la API

`x.resolver.ts` recibe la petición → `x.service.ts` aplica las reglas → Prisma guarda. Los datos de entrada están en `dto/` y las pruebas en `*.spec.ts`.

## ¿Dónde toco para…?

| Quiero cambiar… | Voy a… |
|---|---|
| Una pantalla | `apps/mobile/app/(app)/…` |
| Una ventana o tarjeta | `apps/mobile/src/components/{tema}/` |
| Qué datos pide la app | `apps/mobile/src/graphql/{tema}.ts` |
| Un color | `apps/mobile/src/theme/colors.ts` |
| Una unidad de medida | `apps/mobile/src/constants/units.ts` y el enum en `schema.prisma` |
| Una regla (permisos, ranking, votación) | `apps/api/src/modules/{tema}/*.service.ts` |
| La foto automática de un ejercicio | `apps/api/src/modules/exercises/exercise-image-catalog.ts` |
| Los ejercicios que propone el timer | `apps/mobile/src/constants/coreExercises.ts` (y su dibujo en `components/timer/illustration/poses.ts`) |
| Una tabla | `apps/api/prisma/schema.prisma` + nueva migración |

## Ejecutar en local

Necesitas Node.js 20+ y PostgreSQL 15+.

```bash
npm install --legacy-peer-deps
cp apps/api/.env.example apps/api/.env    # y ajusta los valores

docker run -d --name fit-postgres \
  -e POSTGRES_USER=admin -e POSTGRES_PASSWORD=12345678 -e POSTGRES_DB=proyectos \
  -p 5432:5432 postgres:17

npm run db:generate
npm run db:migrate
npm run api:dev                           # http://localhost:4000/graphql
```

En otra terminal, la app apuntando a tu API (sin la variable usa la de producción):

```bash
EXPO_PUBLIC_API_URL=http://localhost:4000/graphql npm run mobile:dev
```

## Pruebas

```bash
npm run test -w apps/api
npm run test -w apps/mobile -- --run
```

También corren solas en cada pull request. `apps/api/src/client-operations.spec.ts` comprueba que todo lo que pide la app exista en la API: si renombras un campo en un lado y olvidas el otro, falla.

## Despliegue

Al fusionar en `main` se publica todo: Vercel aplica las migraciones y despliega la API (`scripts/vercel-build.sh`); GitHub Actions publica la app. Las vistas previas de Vercel compilan pero nunca migran la base de datos.

Variables en Vercel (**nunca en el repositorio**):

| Variable | Para qué |
|---|---|
| `DATABASE_URL` | Conexión a Neon con pool |
| `DIRECT_URL` | Conexión directa a Neon, para migraciones |
| `JWT_SECRET` | Firma de las sesiones |
| `CORS_ORIGIN` | Dominio de la app |
| `CRON_SECRET` | Autoriza la tarea que cierra disputas |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_EMAIL` | Notificaciones push |
| `UNSPLASH_ACCESS_KEY`, `PEXELS_API_KEY`, `PIXABAY_API_KEY` | Buscador de imágenes |

## Roles

| Rol | Puede |
|---|---|
| Integrante | Registrar marcas, disputar, votar y ver rankings de sus grupos |
| Dueño del grupo | Además, editar o eliminar el grupo y expulsar integrantes |
| `SUPER_ADMIN` | Administrar todos los grupos, usuarios y ejercicios |
