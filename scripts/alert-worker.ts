import cron from "node-cron";
import nodemailer from "nodemailer";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { calculateTrafficLight } from "../src/lib/terms";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

function createTransport() {
  if (!process.env.SMTP_HOST) {
    return null;
  }

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: Number(process.env.SMTP_PORT ?? 587) === 465,
    auth: process.env.SMTP_USER
      ? {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        }
      : undefined,
  });
}

async function notifyByEmail(to: string, subject: string, text: string) {
  const transport = createTransport();
  if (!transport) {
    return;
  }

  await transport.sendMail({
    from: process.env.SMTP_FROM ?? "SGH Terminos <no-reply@sgh.local>",
    to,
    subject,
    text,
  });
}

export async function scanDeadlines() {
  const [tramites, festivos, parametro, monitores] = await Promise.all([
    prisma.tramite.findMany({
      where: { fechaRespuesta: null },
      include: { responsable: true, tipologia: true },
    }),
    prisma.festivo.findMany(),
    prisma.parametro.findUnique({ where: { clave: "UMBRAL_PROXIMO_DIAS_HABILES" } }),
    prisma.user.findMany({ where: { rol: "MONITOR", activo: true } }),
  ]);

  const holidays = festivos.map((holiday) => holiday.fecha);
  const threshold = Number(parametro?.valor ?? 5);
  const summary: string[] = [];

  for (const tramite of tramites) {
    const previous = tramite.estado;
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

    if (estado !== previous) {
      await prisma.tramite.update({
        where: { id: tramite.id },
        data: { estado },
      });
    }

    if (["PROXIMO", "VENCE_HOY_MANANA", "COMUNICACION_PENDIENTE", "VENCIDO"].includes(estado)) {
      const mensaje = `${tramite.radicado} - ${tramite.tipologia.nombre}: ${estado}`;
      summary.push(mensaje);
      await prisma.notificacion.create({
        data: {
          usuarioId: tramite.responsableId,
          tramiteId: tramite.id,
          tipo: estado === "COMUNICACION_PENDIENTE" ? "ALERTA_COMUNICACION" : "ALERTA_TERMINO",
          mensaje,
        },
      });
      await notifyByEmail(tramite.responsable.email, `Alerta de término ${tramite.radicado}`, mensaje);
    }
  }

  if (summary.length > 0) {
    const mensaje = `Resumen diario SGH:\n\n${summary.join("\n")}`;
    for (const monitor of monitores) {
      await prisma.notificacion.create({
        data: {
          usuarioId: monitor.id,
          tipo: "RESUMEN_DIARIO",
          mensaje,
        },
      });
      await notifyByEmail(monitor.email, "Resumen diario de términos SGH", mensaje);
    }
  }

  return { revisados: tramites.length, alertas: summary.length };
}

if (process.argv.includes("--once")) {
  scanDeadlines()
    .then((result) => {
      console.log(result);
    })
    .finally(async () => {
      await prisma.$disconnect();
      await pool.end();
    });
} else {
  cron.schedule("0 7 * * 1-5", async () => {
    const result = await scanDeadlines();
    console.log(`[alert-worker] ${new Date().toISOString()} revisados=${result.revisados} alertas=${result.alertas}`);
  });
  console.log("[alert-worker] Programado: lunes a viernes 07:00.");
}
