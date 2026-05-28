import { AlertCircle, CheckCircle2, Circle, Clock, MessageSquareWarning, TimerReset } from "lucide-react";

export const roleLabel = {
  ADMINISTRADOR: "Administrador",
  MONITOR: "Monitor",
  FUNCIONARIO: "Funcionario",
} as const;

export const unitLabel = {
  DIAS_HABILES: "Días hábiles",
  DIAS_CALENDARIO: "Días calendario",
  MESES_CALENDARIO: "Meses calendario",
} as const;

export const complianceLabel = {
  PENDIENTE: "Pendiente",
  EN_TERMINO: "En término",
  FUERA_DE_TERMINO: "Fuera de término",
} as const;

export const statusMeta = {
  HOLGADO: {
    label: "En término holgado",
    icon: Circle,
    className: "border-emerald-200 bg-emerald-50 text-emerald-800",
    dot: "bg-emerald-500",
  },
  PROXIMO: {
    label: "Próximo a vencer",
    icon: Clock,
    className: "border-amber-200 bg-amber-50 text-amber-800",
    dot: "bg-amber-500",
  },
  VENCE_HOY_MANANA: {
    label: "Vence hoy/mañana",
    icon: TimerReset,
    className: "border-orange-200 bg-orange-50 text-orange-800",
    dot: "bg-orange-500",
  },
  VENCIDO: {
    label: "Vencido",
    icon: AlertCircle,
    className: "border-rose-200 bg-rose-50 text-rose-800",
    dot: "bg-rose-500",
  },
  COMUNICACION_PENDIENTE: {
    label: "Comunicación pendiente",
    icon: MessageSquareWarning,
    className: "border-sky-200 bg-sky-50 text-sky-800",
    dot: "bg-sky-500",
  },
  RESPONDIDO: {
    label: "Respondido/cerrado",
    icon: CheckCircle2,
    className: "border-zinc-200 bg-zinc-100 text-zinc-700",
    dot: "bg-zinc-500",
  },
} as const;

export function formatDate(value?: Date | null) {
  if (!value) {
    return "Sin registrar";
  }
  return new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeZone: "UTC" }).format(value);
}

export function percent(numerator: number, denominator: number) {
  if (denominator === 0) {
    return 0;
  }
  return Math.round((numerator / denominator) * 100);
}
