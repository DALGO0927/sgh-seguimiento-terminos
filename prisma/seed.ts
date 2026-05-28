import { hash } from "bcryptjs";
import { PrismaClient, type Role, type UnidadTermino } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { addCalendarDays, colombiaHolidays, toDateOnly } from "../src/lib/dates";
import { calculateCompliance, calculateDeadline, calculateIntermediateDeadline, calculateTrafficLight } from "../src/lib/terms";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

const currentYear = new Date().getFullYear();

const users: Array<{ nombre: string; email: string; rol: Role; password: string }> = [
  { nombre: "Adriana Rojas", email: "admin@sgh.local", rol: "ADMINISTRADOR", password: "Admin123*" },
  { nombre: "Mateo Silva", email: "monitor@sgh.local", rol: "MONITOR", password: "Monitor123*" },
  { nombre: "Laura Méndez", email: "funcionario@sgh.local", rol: "FUNCIONARIO", password: "Funcionario123*" },
  { nombre: "Camilo Torres", email: "camilo@sgh.local", rol: "FUNCIONARIO", password: "Funcionario123*" },
  { nombre: "Natalia Gómez", email: "natalia@sgh.local", rol: "FUNCIONARIO", password: "Funcionario123*" },
];

const tipologias: Array<{
  nombre: string;
  valor: number;
  unidad: UnidadTermino;
  comunicacionIntermediaDias?: number;
  comunicacionEtiqueta?: string;
}> = [
  { nombre: "Bono pensional Tipo A (fondos privados)", valor: 3, unidad: "MESES_CALENDARIO" },
  { nombre: "Bono pensional Tipo B (fondos públicos)", valor: 30, unidad: "DIAS_HABILES" },
  { nombre: "Indemnización sustitutiva", valor: 2, unidad: "MESES_CALENDARIO" },
  { nombre: "Sustitución pensional", valor: 2, unidad: "MESES_CALENDARIO", comunicacionIntermediaDias: 30, comunicacionEtiqueta: "Edicto 30 días" },
  { nombre: "Auxilio funerario", valor: 3, unidad: "MESES_CALENDARIO", comunicacionIntermediaDias: 15, comunicacionEtiqueta: "Aviso al solicitante a los 15 días" },
  { nombre: "Cálculo actuarial / liquidación y pago de aportes", valor: 60, unidad: "DIAS_HABILES" },
  { nombre: "Requerimiento de entes de control", valor: 10, unidad: "DIAS_HABILES" },
  { nombre: "Derecho de petición (interés general/particular)", valor: 15, unidad: "DIAS_HABILES" },
  { nombre: "Solicitud de documentos/información", valor: 10, unidad: "DIAS_HABILES" },
  { nombre: "Consulta", valor: 30, unidad: "DIAS_HABILES" },
];

function sampleDate(offsetDays: number) {
  return addCalendarDays(toDateOnly(new Date()), offsetDays);
}

async function main() {
  const passwordByEmail = new Map<string, string>();
  for (const user of users) {
    passwordByEmail.set(user.email, await hash(user.password, 12));
  }

  await Promise.all(
    users.map((user) =>
      prisma.user.upsert({
        where: { email: user.email },
        update: {
          nombre: user.nombre,
          rol: user.rol,
          activo: true,
        },
        create: {
          nombre: user.nombre,
          email: user.email,
          rol: user.rol,
          passwordHash: passwordByEmail.get(user.email)!,
        },
      }),
    ),
  );

  for (const tipologia of tipologias) {
    await prisma.tipologia.upsert({
      where: { nombre: tipologia.nombre },
      update: tipologia,
      create: tipologia,
    });
  }

  for (const holiday of colombiaHolidays(currentYear)) {
    await prisma.festivo.upsert({
      where: { fecha: holiday.fecha },
      update: { descripcion: holiday.descripcion },
      create: holiday,
    });
  }

  const parametros = [
    { clave: "UMBRAL_PROXIMO_DIAS_HABILES", valor: "5", descripcion: "Días hábiles para clasificar próximo a vencer" },
    { clave: "FECHA_CORTE", valor: new Date().toISOString().slice(0, 10), descripcion: "Fecha de corte para evaluaciones retrospectivas" },
  ];

  for (const parametro of parametros) {
    await prisma.parametro.upsert({
      where: { clave: parametro.clave },
      update: parametro,
      create: parametro,
    });
  }

  const dbUsers = await prisma.user.findMany({ where: { rol: "FUNCIONARIO" } });
  const dbTipologias = await prisma.tipologia.findMany();
  const holidays = (await prisma.festivo.findMany()).map((holiday) => holiday.fecha);
  const offsets = [-75, -45, -30, -20, -12, -8, -4, -2, -1, 0, 1, 2, 4, 6, 8, 12, 18, 24, 32, 45];
  const canales = ["Correo electrónico", "Ventanilla", "Bogotá te escucha", "Oficio físico"];
  const dependencias = ["Subdirección de Pensiones", "Talento Humano", "Jurídica", "Atención al Ciudadano"];

  for (let index = 0; index < offsets.length; index += 1) {
    const tipologia = dbTipologias[index % dbTipologias.length];
    const responsable = dbUsers[index % dbUsers.length];
    const fechaRadicacion = sampleDate(offsets[index]);
    const fechaLimite = calculateDeadline(
      fechaRadicacion,
      { valor: tipologia.valor, unidad: tipologia.unidad, comunicacionIntermediaDias: tipologia.comunicacionIntermediaDias },
      holidays,
    );
    const fechaLimiteComunicacion = calculateIntermediateDeadline(fechaRadicacion, tipologia.comunicacionIntermediaDias);
    const answered = index % 5 === 0 || index % 7 === 0;
    const fechaRespuesta = answered ? addCalendarDays(fechaLimite, index % 5 === 0 ? -1 : 2) : null;
    const cumplimiento = calculateCompliance(fechaLimite, fechaRespuesta);
    const estado = calculateTrafficLight(
      {
        fechaLimite,
        fechaRespuesta,
        fechaLimiteComunicacion,
        comunicacionRealizada: index % 3 === 0,
      },
      new Date(),
      holidays,
    );

    await prisma.tramite.upsert({
      where: { radicado: `SGH-${currentYear}-${String(index + 1).padStart(4, "0")}` },
      update: {
        estado,
        cumplimiento,
        fechaLimite,
        fechaLimiteComunicacion,
        fechaRespuesta,
      },
      create: {
        radicado: `SGH-${currentYear}-${String(index + 1).padStart(4, "0")}`,
        canal: canales[index % canales.length],
        tipologiaId: tipologia.id,
        asunto: `Seguimiento de ${tipologia.nombre.toLowerCase()}`,
        remitente: `Ciudadano ${index + 1}`,
        dependencia: dependencias[index % dependencias.length],
        responsableId: responsable.id,
        fechaRadicacion,
        fechaLimite,
        fechaLimiteComunicacion,
        fechaComunicacionRealizada: index % 3 === 0 && fechaLimiteComunicacion ? addCalendarDays(fechaLimiteComunicacion, -1) : null,
        fechaRespuesta,
        radicadoSalida: fechaRespuesta ? `SAL-${currentYear}-${String(index + 1).padStart(4, "0")}` : null,
        estado,
        cumplimiento,
        comunicacionRealizada: index % 3 === 0,
      },
    });
  }

  const monitor = await prisma.user.findUnique({ where: { email: "monitor@sgh.local" } });
  const sampleTramite = await prisma.tramite.findFirst();
  if (monitor && sampleTramite) {
    await prisma.comentario.create({
      data: {
        tramiteId: sampleTramite.id,
        autorId: monitor.id,
        texto: "Se solicita confirmar avance y fecha estimada de respuesta.",
      },
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
    await pool.end();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    await pool.end();
    process.exit(1);
  });
