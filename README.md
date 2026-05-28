# SGH - Seguimiento y alertas de términos

Aplicación web interna para seguimiento de trámites/PQRSD, cálculo de términos legales, semáforo de vencimiento, comunicación interna y alertas.

## Stack elegido

- Next.js 16 App Router + TypeScript sobre Node.js.
- PostgreSQL + Prisma ORM 7.
- Auth.js/NextAuth con credenciales y roles.
- Tailwind CSS con componentes estilo shadcn/ui.
- Worker Node con `node-cron` para alertas.
- Nodemailer para correo.
- Vitest para pruebas unitarias del motor de términos.

La decisión fue mantener frontend y backend en Next.js porque simplifica despliegue Node.js, sesiones, rutas internas y vistas protegidas sin separar dos aplicaciones.

## Requisitos

- Node.js 22+.
- Docker Desktop para PostgreSQL local.
- npm.

## Instalación local

1. Instala dependencias:

```bash
npm install
```

2. Crea variables de entorno:

```bash
copy .env.example .env
```

3. Levanta PostgreSQL:

```bash
docker compose up -d
```

4. Genera Prisma Client y aplica migraciones:

```bash
npm run prisma:generate
npm run prisma:migrate -- --name init
```

5. Carga datos de ejemplo:

```bash
npm run prisma:seed
```

6. Importa la base ajustada de correspondencia, si la tienes disponible:

```bash
npm run import:adjusted -- "C:\Users\diele\OneDrive\Documentos\Cumplimiento_SGH_Ajustado.xlsx"
```

7. Ejecuta la app:

```bash
npm run dev
```

Abre `http://localhost:3000`.

## Usuarios seed

- Administrador: `admin@sgh.local` / `Admin123*`
- Monitor: `monitor@sgh.local` / `Monitor123*`
- Funcionario: `funcionario@sgh.local` / `Funcionario123*`

## Scripts útiles

```bash
npm test
npm run lint
npm run build
npm run worker -- --once
npm run worker
npm run import:adjusted -- "C:\ruta\al\Cumplimiento_SGH_Ajustado.xlsx"
```

`npm run worker -- --once` ejecuta un escaneo manual. `npm run worker` deja programado el escaneo de lunes a viernes a las 07:00.

## Cron externo

También existe un endpoint protegido:

```bash
POST /api/cron/scan-deadlines
Authorization: Bearer $CRON_SECRET
```

Sirve para desplegar en servidores donde prefieras invocar el cálculo diario desde un cron externo.

## Qué incluye esta primera versión

- Modelo Prisma para usuarios, roles, tipologías, festivos, parámetros, trámites, comentarios, notificaciones y auditoría.
- Seed con usuarios de los tres roles, tipologías legales, festivos de Colombia del año actual y 20 trámites de muestra.
- Motor centralizado de cálculo de fechas:
  - días hábiles con día de radicación inclusivo;
  - exclusión de sábados, domingos y festivos;
  - días calendario;
  - meses calendario;
  - comunicación intermedia;
  - cumplimiento y semáforo.
- Pruebas unitarias del motor de términos.
- Login protegido con Auth.js.
- Tablero del monitor con KPIs.
- Bandeja/listado filtrable de trámites.
- Vista de parametrización.
- Detalle de trámite con comentarios, comunicación intermedia y registro de respuesta.
- Vistas diferenciadas por rol: tablero global para monitor/admin y bandeja personal para funcionario.
- Notificaciones in-app por comentarios/retroalimentación y alertas de términos.
- Importador de la base ajustada de correspondencia con responsables reales, categorías de recálculo y campos del aplicativo.
- Worker de alertas y endpoint cron.

## Nota de negocio

En esta versión, `DIAS_CALENDARIO` se interpreta tal como estaba escrito en el prompt: fecha de radicación + N días corridos. Para `DIAS_HABILES` sí se usa conteo inclusivo, donde el día de radicación cuenta como día 1 si es hábil.
