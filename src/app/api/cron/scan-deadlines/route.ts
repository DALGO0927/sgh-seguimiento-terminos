import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { calculateTrafficLight } from "@/lib/terms";

export async function POST(request: Request) {
  const secret = request.headers.get("authorization")?.replace("Bearer ", "");
  if (!process.env.CRON_SECRET || secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const [tramites, festivos, parametro] = await Promise.all([
    prisma.tramite.findMany({ where: { fechaRespuesta: null } }),
    prisma.festivo.findMany(),
    prisma.parametro.findUnique({ where: { clave: "UMBRAL_PROXIMO_DIAS_HABILES" } }),
  ]);

  const holidays = festivos.map((holiday) => holiday.fecha);
  const threshold = Number(parametro?.valor ?? 5);
  let actualizados = 0;

  for (const tramite of tramites) {
    const estado = calculateTrafficLight(
      {
        fechaLimite: tramite.fechaLimite,
        fechaRespuesta: tramite.fechaRespuesta,
        fechaLimiteComunicacion: tramite.fechaLimiteComunicacion,
        comunicacionRealizada: tramite.comunicacionRealizada,
      },
      new Date(),
      holidays,
      { proximoDiasHabiles: threshold },
    );

    if (estado !== tramite.estado) {
      await prisma.tramite.update({ where: { id: tramite.id }, data: { estado } });
      actualizados += 1;
    }
  }

  return NextResponse.json({ revisados: tramites.length, actualizados });
}
