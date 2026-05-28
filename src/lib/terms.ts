import { addBusinessDaysInclusive, addCalendarDays, addCalendarMonths, businessDaysUntil, type Holiday, toDateOnly } from "@/lib/dates";

export type TermUnit = "DIAS_HABILES" | "DIAS_CALENDARIO" | "MESES_CALENDARIO";
export type TrafficLight = "HOLGADO" | "PROXIMO" | "VENCE_HOY_MANANA" | "VENCIDO" | "COMUNICACION_PENDIENTE" | "RESPONDIDO";
export type Compliance = "PENDIENTE" | "EN_TERMINO" | "FUERA_DE_TERMINO";

export type TermDefinition = {
  valor: number;
  unidad: TermUnit;
  comunicacionIntermediaDias?: number | null;
};

export type Thresholds = {
  proximoDiasHabiles: number;
};

export type TramiteForStatus = {
  fechaLimite: Date;
  fechaRespuesta?: Date | null;
  fechaLimiteComunicacion?: Date | null;
  comunicacionRealizada?: boolean;
};

export function calculateDeadline(fechaRadicacion: Date, term: TermDefinition, holidays: Holiday[]) {
  if (term.valor < 1) {
    throw new Error("El valor del termino debe ser mayor a cero.");
  }

  if (term.unidad === "DIAS_HABILES") {
    return addBusinessDaysInclusive(fechaRadicacion, term.valor, holidays);
  }

  if (term.unidad === "DIAS_CALENDARIO") {
    return addCalendarDays(fechaRadicacion, term.valor);
  }

  return addCalendarMonths(fechaRadicacion, term.valor);
}

export function calculateIntermediateDeadline(fechaRadicacion: Date, days?: number | null) {
  if (!days) {
    return null;
  }
  return addCalendarDays(fechaRadicacion, days);
}

export function calculateCompliance(fechaLimite: Date, fechaRespuesta?: Date | null): Compliance {
  if (!fechaRespuesta) {
    return "PENDIENTE";
  }

  return toDateOnly(fechaRespuesta).getTime() <= toDateOnly(fechaLimite).getTime() ? "EN_TERMINO" : "FUERA_DE_TERMINO";
}

export function calculateTrafficLight(
  tramite: TramiteForStatus,
  today: Date,
  holidays: Holiday[],
  thresholds: Thresholds = { proximoDiasHabiles: 5 },
): TrafficLight {
  if (tramite.fechaRespuesta) {
    return "RESPONDIDO";
  }

  if (tramite.fechaLimiteComunicacion && !tramite.comunicacionRealizada) {
    const communicationDays = businessDaysUntil(today, tramite.fechaLimiteComunicacion, holidays);
    if (communicationDays >= 0 && communicationDays <= thresholds.proximoDiasHabiles) {
      return "COMUNICACION_PENDIENTE";
    }
  }

  const remaining = businessDaysUntil(today, tramite.fechaLimite, holidays);
  if (remaining < 0) {
    return "VENCIDO";
  }
  if (remaining <= 1) {
    return "VENCE_HOY_MANANA";
  }
  if (remaining <= thresholds.proximoDiasHabiles) {
    return "PROXIMO";
  }
  return "HOLGADO";
}
