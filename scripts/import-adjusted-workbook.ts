import "dotenv/config";
import ExcelJS from "exceljs";
import { hash } from "bcryptjs";
import { PrismaClient, type Cumplimiento, type EstadoTramite, type UnidadTermino } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { calculateCompliance, calculateDeadline, calculateIntermediateDeadline, calculateTrafficLight } from "../src/lib/terms";
import { toDateOnly } from "../src/lib/dates";

const workbookPath = process.argv[2] ?? "C:/Users/diele/OneDrive/Documentos/Cumplimiento_SGH_Ajustado.xlsx";
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

type CellValue = string | number | Date | boolean | null;

function value(cell: ExcelJS.Cell): CellValue {
  const raw = cell.value;
  if (raw === undefined || raw === null) return null;
  if (raw instanceof Date) return raw;
  if (typeof raw === "object") {
    if ("result" in raw) return raw.result as CellValue;
    if ("text" in raw) return raw.text as string;
    if ("richText" in raw) return raw.richText.map((item) => item.text).join("");
  }
  return raw as CellValue;
}

function text(cell: ExcelJS.Cell) {
  const raw = value(cell);
  if (raw === null || raw === undefined) return "";
  return String(raw).trim();
}

function date(cell: ExcelJS.Cell) {
  const raw = value(cell);
  if (!raw) return null;
  if (raw instanceof Date) return toDateOnly(raw);
  if (typeof raw === "number") {
    const epoch = Date.UTC(1899, 11, 30);
    return toDateOnly(new Date(epoch + raw * 86_400_000));
  }
  const parsed = new Date(String(raw));
  return Number.isNaN(parsed.getTime()) ? null : toDateOnly(parsed);
}

function int(cell: ExcelJS.Cell) {
  const raw = value(cell);
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? Math.trunc(parsed) : null;
}

function normalizeUnit(raw: string): UnidadTermino {
  const unit = raw.toLowerCase();
  if (unit.includes("mes")) return "MESES_CALENDARIO";
  if (unit.includes("calend")) return "DIAS_CALENDARIO";
  return "DIAS_HABILES";
}

function fallbackTerm(tipo: string): { valor: number; unidad: UnidadTermino } {
  const upper = tipo.toUpperCase();
  if (upper.includes("SOLICITUD DE DOCUMENTOS")) return { valor: 10, unidad: "DIAS_HABILES" };
  if (upper.includes("CONSULTA")) return { valor: 30, unidad: "DIAS_HABILES" };
  if (upper.includes("REQUERIMIENTO")) return { valor: 10, unidad: "DIAS_HABILES" };
  if (upper.includes("NO REQUIERE") || upper.includes("INFORME") || upper.includes("RESPUESTA")) return { valor: 24, unidad: "MESES_CALENDARIO" };
  return { valor: 15, unidad: "DIAS_HABILES" };
}

function mapCompliance(raw: string, fechaRespuesta: Date | null, fechaLimite: Date): Cumplimiento {
  const upper = raw.toUpperCase();
  if (upper.includes("NO REQUIERE")) return "EN_TERMINO";
  if (upper.includes("VENCIDO")) return "FUERA_DE_TERMINO";
  if (upper.includes("EN TERMINO")) return "EN_TERMINO";
  return calculateCompliance(fechaLimite, fechaRespuesta);
}

function slugUser(usuario: string, nombre: string) {
  if (usuario) return usuario;
  return nombre
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/(^\.|\.$)/g, "");
}

async function main() {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(workbookPath);
  const sheet = workbook.getWorksheet("Base Ajustada");
  if (!sheet) throw new Error("No se encontró la hoja Base Ajustada.");

  const headerValues = sheet.getRow(1).values;
  const headers = (Array.isArray(headerValues) ? headerValues.slice(1) : []).map((item) => String(item));
  const index = Object.fromEntries(headers.map((header, idx) => [header, idx + 1]));
  const holidays = (await prisma.festivo.findMany()).map((holiday) => holiday.fecha);
  const passwordHash = await hash("Funcionario123*", 12);

  let imported = 0;
  for (let rowNumber = 2; rowNumber <= sheet.rowCount; rowNumber += 1) {
    const row = sheet.getRow(rowNumber);
    const radicado = text(row.getCell(index["Radicado de entrada"]));
    if (!radicado) continue;

    const responsableNombre = text(row.getCell(index.Responsable)) || "Sin responsable";
    const usuario = slugUser(text(row.getCell(index.USUARIO)), responsableNombre);
    const userEmail = `${usuario.replace("barranquilla.col/", "").replace(/[^a-zA-Z0-9._-]/g, ".")}@sgh.local`.toLowerCase();
    const responsable = await prisma.user.upsert({
      where: { email: userEmail },
      update: { nombre: responsableNombre, usuario, rol: "FUNCIONARIO", activo: true },
      create: {
        nombre: responsableNombre,
        email: userEmail,
        usuario,
        rol: "FUNCIONARIO",
        passwordHash,
      },
    });

    const tipoOriginal = text(row.getCell(index.Tipo));
    const categoriaAjustada = text(row.getCell(index.CATEGORIA_TRAMITE));
    const tipologiaNombre = categoriaAjustada || tipoOriginal || "Sin tipología";
    const termValueRaw = int(row.getCell(index.TERMINO_VALOR));
    const termValue = termValueRaw && termValueRaw > 0 ? termValueRaw : null;
    const termUnitRaw = text(row.getCell(index.TERMINO_UNIDAD));
    const fallback = fallbackTerm(tipologiaNombre || tipoOriginal);
    const valor = termValue ?? fallback.valor;
    const unidad = termUnitRaw ? normalizeUnit(termUnitRaw) : fallback.unidad;
    const tipologia = await prisma.tipologia.upsert({
      where: { nombre: tipologiaNombre },
      update: { valor, unidad, activa: true },
      create: { nombre: tipologiaNombre, valor, unidad, activa: true },
    });

    const fechaRadicacion = date(row.getCell(index["FechaRadicación"])) ?? toDateOnly(new Date());
    const fechaRespuesta = date(row.getCell(index.FECHA_RESPUESTA));
    const fechaFuente = date(row.getCell(index.FechaFinPlazo));
    const fechaCorregida = date(row.getCell(index.FECHA_FIN_PLAZO_CORREGIDA));
    const fechaLimite = fechaCorregida ?? fechaFuente ?? calculateDeadline(fechaRadicacion, { valor, unidad }, holidays);
    const fechaLimiteComunicacion = calculateIntermediateDeadline(fechaRadicacion, tipologia.comunicacionIntermediaDias);
    const cumplimientoFuente = text(row.getCell(index.CUMPLIMIENTO_CORREGIDO || index.VENCIDO_O_NO));
    const requiereRespuesta = !cumplimientoFuente.toUpperCase().includes("NO REQUIERE");
    const cumplimiento = requiereRespuesta ? mapCompliance(cumplimientoFuente, fechaRespuesta, fechaLimite) : "EN_TERMINO";
    const estado: EstadoTramite = !requiereRespuesta
      ? "RESPONDIDO"
      : calculateTrafficLight(
          { fechaLimite, fechaRespuesta, fechaLimiteComunicacion, comunicacionRealizada: false },
          new Date(),
          holidays,
        );

    await prisma.tramite.upsert({
      where: { radicado },
      update: {
        canal: text(row.getCell(index.Canal)) || "Sin canal",
        tipoOriginal,
        tipologiaId: tipologia.id,
        asunto: text(row.getCell(index.ASUNTO)) || "Sin asunto",
        remitente: text(row.getCell(index.REMITENTE)) || "Sin remitente",
        dependencia: text(row.getCell(index["Dependencia 2do Nivel"])) || text(row.getCell(index["Dependencia 1er Nivel"])) || "Sin dependencia",
        dependenciaNivel1: text(row.getCell(index["Dependencia 1er Nivel"])),
        dependenciaNivel2: text(row.getCell(index["Dependencia 2do Nivel"])),
        responsableId: responsable.id,
        fechaRadicacion,
        fechaFinPlazoFuente: fechaFuente,
        fechaLimite,
        fechaLimiteComunicacion,
        fechaRespuesta,
        radicadoSalida: text(row.getCell(index.RADICADO_SALIDA)) || null,
        tiemposRespuesta: int(row.getCell(index["Tiempos de respuesta"])),
        estadoFuente: text(row.getCell(index.ESTADO)),
        cumplimientoFuente: text(row.getCell(index.VENCIDO_O_NO)),
        categoriaAjustada,
        resultadoAjuste: text(row.getCell(index.RESULTADO_AJUSTE)),
        observacionRecalculo: text(row.getCell(index.OBS_RECALCULO)),
        incidenteResp: text(row.getCell(index.INCIDENTE_RESP)),
        finalizaCopiaInformativa: text(row.getCell(index.FINALIZA_COPIA_INFORMATIVA)).toUpperCase() === "SI",
        requiereRespuesta,
        fuente: "BASE_AJUSTADA_SGH",
        estado,
        cumplimiento,
      },
      create: {
        radicado,
        canal: text(row.getCell(index.Canal)) || "Sin canal",
        tipoOriginal,
        tipologiaId: tipologia.id,
        asunto: text(row.getCell(index.ASUNTO)) || "Sin asunto",
        remitente: text(row.getCell(index.REMITENTE)) || "Sin remitente",
        dependencia: text(row.getCell(index["Dependencia 2do Nivel"])) || text(row.getCell(index["Dependencia 1er Nivel"])) || "Sin dependencia",
        dependenciaNivel1: text(row.getCell(index["Dependencia 1er Nivel"])),
        dependenciaNivel2: text(row.getCell(index["Dependencia 2do Nivel"])),
        responsableId: responsable.id,
        fechaRadicacion,
        fechaFinPlazoFuente: fechaFuente,
        fechaLimite,
        fechaLimiteComunicacion,
        fechaRespuesta,
        radicadoSalida: text(row.getCell(index.RADICADO_SALIDA)) || null,
        tiemposRespuesta: int(row.getCell(index["Tiempos de respuesta"])),
        estadoFuente: text(row.getCell(index.ESTADO)),
        cumplimientoFuente: text(row.getCell(index.VENCIDO_O_NO)),
        categoriaAjustada,
        resultadoAjuste: text(row.getCell(index.RESULTADO_AJUSTE)),
        observacionRecalculo: text(row.getCell(index.OBS_RECALCULO)),
        incidenteResp: text(row.getCell(index.INCIDENTE_RESP)),
        finalizaCopiaInformativa: text(row.getCell(index.FINALIZA_COPIA_INFORMATIVA)).toUpperCase() === "SI",
        requiereRespuesta,
        fuente: "BASE_AJUSTADA_SGH",
        estado,
        cumplimiento,
      },
    });
    imported += 1;
  }

  console.log(`Importados/actualizados ${imported} trámites desde ${workbookPath}`);
}

main()
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
