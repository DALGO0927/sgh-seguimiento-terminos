-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMINISTRADOR', 'MONITOR', 'FUNCIONARIO');

-- CreateEnum
CREATE TYPE "UnidadTermino" AS ENUM ('DIAS_HABILES', 'DIAS_CALENDARIO', 'MESES_CALENDARIO');

-- CreateEnum
CREATE TYPE "EstadoTramite" AS ENUM ('HOLGADO', 'PROXIMO', 'VENCE_HOY_MANANA', 'VENCIDO', 'COMUNICACION_PENDIENTE', 'RESPONDIDO');

-- CreateEnum
CREATE TYPE "Cumplimiento" AS ENUM ('PENDIENTE', 'EN_TERMINO', 'FUERA_DE_TERMINO');

-- CreateEnum
CREATE TYPE "NotificacionTipo" AS ENUM ('ALERTA_TERMINO', 'ALERTA_COMUNICACION', 'RECORDATORIO', 'RESUMEN_DIARIO', 'COMENTARIO');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "rol" "Role" NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Tipologia" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "valor" INTEGER NOT NULL,
    "unidad" "UnidadTermino" NOT NULL,
    "comunicacionIntermediaDias" INTEGER,
    "comunicacionEtiqueta" TEXT,
    "descripcion" TEXT,
    "activa" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Tipologia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Festivo" (
    "id" TEXT NOT NULL,
    "fecha" DATE NOT NULL,
    "descripcion" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Festivo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Parametro" (
    "clave" TEXT NOT NULL,
    "valor" TEXT NOT NULL,
    "descripcion" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Parametro_pkey" PRIMARY KEY ("clave")
);

-- CreateTable
CREATE TABLE "Tramite" (
    "id" TEXT NOT NULL,
    "radicado" TEXT NOT NULL,
    "canal" TEXT NOT NULL,
    "tipologiaId" TEXT NOT NULL,
    "asunto" TEXT NOT NULL,
    "remitente" TEXT NOT NULL,
    "dependencia" TEXT NOT NULL,
    "responsableId" TEXT NOT NULL,
    "fechaRadicacion" DATE NOT NULL,
    "fechaLimite" DATE NOT NULL,
    "fechaLimiteComunicacion" DATE,
    "fechaComunicacionRealizada" DATE,
    "fechaRespuesta" DATE,
    "radicadoSalida" TEXT,
    "estado" "EstadoTramite" NOT NULL DEFAULT 'HOLGADO',
    "cumplimiento" "Cumplimiento" NOT NULL DEFAULT 'PENDIENTE',
    "comunicacionRealizada" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Tramite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Comentario" (
    "id" TEXT NOT NULL,
    "tramiteId" TEXT NOT NULL,
    "autorId" TEXT NOT NULL,
    "texto" TEXT NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Comentario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notificacion" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "tramiteId" TEXT,
    "tipo" "NotificacionTipo" NOT NULL,
    "mensaje" TEXT NOT NULL,
    "leida" BOOLEAN NOT NULL DEFAULT false,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notificacion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Auditoria" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT,
    "entidad" TEXT NOT NULL,
    "entidadId" TEXT NOT NULL,
    "accion" TEXT NOT NULL,
    "detalle" JSONB NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Auditoria_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Tipologia_nombre_key" ON "Tipologia"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "Festivo_fecha_key" ON "Festivo"("fecha");

-- CreateIndex
CREATE UNIQUE INDEX "Tramite_radicado_key" ON "Tramite"("radicado");

-- CreateIndex
CREATE INDEX "Tramite_estado_idx" ON "Tramite"("estado");

-- CreateIndex
CREATE INDEX "Tramite_responsableId_idx" ON "Tramite"("responsableId");

-- CreateIndex
CREATE INDEX "Tramite_fechaLimite_idx" ON "Tramite"("fechaLimite");

-- CreateIndex
CREATE INDEX "Auditoria_entidad_entidadId_idx" ON "Auditoria"("entidad", "entidadId");

-- AddForeignKey
ALTER TABLE "Tramite" ADD CONSTRAINT "Tramite_tipologiaId_fkey" FOREIGN KEY ("tipologiaId") REFERENCES "Tipologia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tramite" ADD CONSTRAINT "Tramite_responsableId_fkey" FOREIGN KEY ("responsableId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comentario" ADD CONSTRAINT "Comentario_tramiteId_fkey" FOREIGN KEY ("tramiteId") REFERENCES "Tramite"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comentario" ADD CONSTRAINT "Comentario_autorId_fkey" FOREIGN KEY ("autorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notificacion" ADD CONSTRAINT "Notificacion_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notificacion" ADD CONSTRAINT "Notificacion_tramiteId_fkey" FOREIGN KEY ("tramiteId") REFERENCES "Tramite"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Auditoria" ADD CONSTRAINT "Auditoria_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
