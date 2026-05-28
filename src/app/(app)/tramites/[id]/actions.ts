"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { toDateOnly } from "@/lib/dates";
import { calculateCompliance, calculateTrafficLight } from "@/lib/terms";

async function requireSession() {
  const session = await auth();
  if (!session) {
    redirect("/login");
  }
  return session;
}

export async function addComment(formData: FormData) {
  const session = await requireSession();
  const tramiteId = String(formData.get("tramiteId") ?? "");
  const texto = String(formData.get("texto") ?? "").trim();

  if (!tramiteId || texto.length < 3) {
    return;
  }

  await prisma.comentario.create({
    data: {
      tramiteId,
      autorId: session.user.id,
      texto,
    },
  });

  const tramite = await prisma.tramite.findUnique({
    where: { id: tramiteId },
    include: { responsable: true },
  });

  if (tramite) {
    const recipients =
      session.user.id === tramite.responsableId
        ? await prisma.user.findMany({ where: { rol: "MONITOR", activo: true, id: { not: session.user.id } } })
        : [tramite.responsable].filter((user) => user.id !== session.user.id);

    if (recipients.length > 0) {
      await prisma.notificacion.createMany({
        data: recipients.map((user) => ({
          usuarioId: user.id,
          tramiteId,
          tipo: "COMENTARIO",
          mensaje: `${session.user.name ?? "Usuario"} dejó una retroalimentación en ${tramite.radicado}.`,
        })),
      });
    }
  }

  await prisma.auditoria.create({
    data: {
      usuarioId: session.user.id,
      entidad: "Tramite",
      entidadId: tramiteId,
      accion: "COMENTARIO_CREADO",
      detalle: { texto },
    },
  });

  revalidatePath(`/tramites/${tramiteId}`);
}

export async function registerResponse(formData: FormData) {
  const session = await requireSession();
  const tramiteId = String(formData.get("tramiteId") ?? "");
  const radicadoSalida = String(formData.get("radicadoSalida") ?? "").trim();
  const fechaRespuestaRaw = String(formData.get("fechaRespuesta") ?? "");

  if (!tramiteId || !radicadoSalida || !fechaRespuestaRaw) {
    return;
  }

  const tramite = await prisma.tramite.findUnique({ where: { id: tramiteId } });
  if (!tramite) {
    return;
  }

  const holidays = (await prisma.festivo.findMany()).map((holiday) => holiday.fecha);
  const fechaRespuesta = toDateOnly(fechaRespuestaRaw);
  const cumplimiento = calculateCompliance(tramite.fechaLimite, fechaRespuesta);
  const estado = calculateTrafficLight(
    {
      fechaLimite: tramite.fechaLimite,
      fechaRespuesta,
      fechaLimiteComunicacion: tramite.fechaLimiteComunicacion,
      comunicacionRealizada: tramite.comunicacionRealizada,
    },
    new Date(),
    holidays,
  );

  await prisma.tramite.update({
    where: { id: tramiteId },
    data: {
      fechaRespuesta,
      radicadoSalida,
      cumplimiento,
      estado,
    },
  });

  await prisma.auditoria.create({
    data: {
      usuarioId: session.user.id,
      entidad: "Tramite",
      entidadId: tramiteId,
      accion: "RESPUESTA_REGISTRADA",
      detalle: { radicadoSalida, fechaRespuesta: fechaRespuestaRaw, cumplimiento },
    },
  });

  revalidatePath(`/tramites/${tramiteId}`);
  revalidatePath("/tramites");
  revalidatePath("/");
}

export async function markIntermediateCommunication(formData: FormData) {
  const session = await requireSession();
  const tramiteId = String(formData.get("tramiteId") ?? "");
  if (!tramiteId) {
    return;
  }

  await prisma.tramite.update({
    where: { id: tramiteId },
    data: {
      comunicacionRealizada: true,
      fechaComunicacionRealizada: toDateOnly(new Date()),
    },
  });

  await prisma.auditoria.create({
    data: {
      usuarioId: session.user.id,
      entidad: "Tramite",
      entidadId: tramiteId,
      accion: "COMUNICACION_INTERMEDIA_MARCADA",
      detalle: { fecha: new Date().toISOString() },
    },
  });

  revalidatePath(`/tramites/${tramiteId}`);
}
