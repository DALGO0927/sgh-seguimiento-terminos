-- Campos para importar y auditar la base ajustada de correspondencia SGH.
ALTER TABLE "User" ADD COLUMN "usuario" TEXT;
CREATE UNIQUE INDEX "User_usuario_key" ON "User"("usuario");

ALTER TABLE "Tramite" ADD COLUMN "tipoOriginal" TEXT;
ALTER TABLE "Tramite" ADD COLUMN "dependenciaNivel1" TEXT;
ALTER TABLE "Tramite" ADD COLUMN "dependenciaNivel2" TEXT;
ALTER TABLE "Tramite" ADD COLUMN "fechaFinPlazoFuente" DATE;
ALTER TABLE "Tramite" ADD COLUMN "tiemposRespuesta" INTEGER;
ALTER TABLE "Tramite" ADD COLUMN "estadoFuente" TEXT;
ALTER TABLE "Tramite" ADD COLUMN "cumplimientoFuente" TEXT;
ALTER TABLE "Tramite" ADD COLUMN "categoriaAjustada" TEXT;
ALTER TABLE "Tramite" ADD COLUMN "resultadoAjuste" TEXT;
ALTER TABLE "Tramite" ADD COLUMN "observacionRecalculo" TEXT;
ALTER TABLE "Tramite" ADD COLUMN "incidenteResp" TEXT;
ALTER TABLE "Tramite" ADD COLUMN "finalizaCopiaInformativa" BOOLEAN;
ALTER TABLE "Tramite" ADD COLUMN "requiereRespuesta" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "Tramite" ADD COLUMN "fuente" TEXT NOT NULL DEFAULT 'MANUAL';
