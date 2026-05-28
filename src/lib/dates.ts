export type Holiday = Date | string;

export function toDateOnly(value: Date | string) {
  if (typeof value === "string") {
    const [year, month, day] = value.slice(0, 10).split("-").map(Number);
    return new Date(Date.UTC(year, month - 1, day));
  }

  const date = value;
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export function dateKey(value: Date | string) {
  return toDateOnly(value).toISOString().slice(0, 10);
}

export function isHoliday(date: Date, holidays: Holiday[]) {
  const key = dateKey(date);
  return holidays.some((holiday) => dateKey(holiday) === key);
}

export function isBusinessDay(date: Date, holidays: Holiday[]) {
  const day = toDateOnly(date).getUTCDay();
  return day !== 0 && day !== 6 && !isHoliday(date, holidays);
}

export function addUtcDays(date: Date, amount: number) {
  const result = toDateOnly(date);
  result.setUTCDate(result.getUTCDate() + amount);
  return toDateOnly(result);
}

export function addUtcMonths(date: Date, amount: number) {
  const base = toDateOnly(date);
  const targetYear = base.getUTCFullYear();
  const targetMonth = base.getUTCMonth() + amount;
  const firstOfTarget = new Date(Date.UTC(targetYear, targetMonth, 1));
  const lastDayOfTarget = new Date(Date.UTC(firstOfTarget.getUTCFullYear(), firstOfTarget.getUTCMonth() + 1, 0)).getUTCDate();
  const day = Math.min(base.getUTCDate(), lastDayOfTarget);
  return new Date(Date.UTC(firstOfTarget.getUTCFullYear(), firstOfTarget.getUTCMonth(), day));
}

export function addBusinessDaysInclusive(startDate: Date, amount: number, holidays: Holiday[]) {
  if (amount < 1) {
    throw new Error("El termino en dias habiles debe ser mayor a cero.");
  }

  let current = toDateOnly(startDate);
  let counted = 0;

  while (counted < amount) {
    if (isBusinessDay(current, holidays)) {
      counted += 1;
    }
    if (counted < amount) {
      current = addUtcDays(current, 1);
    }
  }

  return current;
}

export function calendarDaysBetween(from: Date, to: Date) {
  const start = toDateOnly(from).getTime();
  const end = toDateOnly(to).getTime();
  return Math.round((end - start) / 86_400_000);
}

export function businessDaysUntil(from: Date, deadline: Date, holidays: Holiday[]) {
  const today = toDateOnly(from);
  const limit = toDateOnly(deadline);

  if (limit.getTime() < today.getTime()) {
    return -1;
  }

  if (limit.getTime() === today.getTime()) {
    return 0;
  }

  let current = addUtcDays(today, 1);
  let count = 0;
  while (current.getTime() <= limit.getTime()) {
    if (isBusinessDay(current, holidays)) {
      count += 1;
    }
    current = addUtcDays(current, 1);
  }

  return count;
}

export function moveToNextMonday(date: Date) {
  const normalized = toDateOnly(date);
  const day = normalized.getUTCDay();
  const diff = (1 - day + 7) % 7;
  return addUtcDays(normalized, diff);
}

export function calculateEasterSunday(year: number) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31) - 1;
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(year, month, day));
}

export function colombiaHolidays(year: number) {
  const fixed = (month: number, day: number) => new Date(Date.UTC(year, month - 1, day));
  const easter = calculateEasterSunday(year);

  return [
    { fecha: fixed(1, 1), descripcion: "Año Nuevo" },
    { fecha: moveToNextMonday(fixed(1, 6)), descripcion: "Día de los Reyes Magos" },
    { fecha: moveToNextMonday(fixed(3, 19)), descripcion: "Día de San José" },
    { fecha: addUtcDays(easter, -3), descripcion: "Jueves Santo" },
    { fecha: addUtcDays(easter, -2), descripcion: "Viernes Santo" },
    { fecha: fixed(5, 1), descripcion: "Día del Trabajo" },
    { fecha: moveToNextMonday(addUtcDays(easter, 39)), descripcion: "Ascensión del Señor" },
    { fecha: moveToNextMonday(addUtcDays(easter, 60)), descripcion: "Corpus Christi" },
    { fecha: moveToNextMonday(addUtcDays(easter, 68)), descripcion: "Sagrado Corazón" },
    { fecha: moveToNextMonday(fixed(6, 29)), descripcion: "San Pedro y San Pablo" },
    { fecha: fixed(7, 20), descripcion: "Independencia de Colombia" },
    { fecha: fixed(8, 7), descripcion: "Batalla de Boyacá" },
    { fecha: moveToNextMonday(fixed(8, 15)), descripcion: "Asunción de la Virgen" },
    { fecha: moveToNextMonday(fixed(10, 12)), descripcion: "Día de la Raza" },
    { fecha: moveToNextMonday(fixed(11, 1)), descripcion: "Todos los Santos" },
    { fecha: moveToNextMonday(fixed(11, 11)), descripcion: "Independencia de Cartagena" },
    { fecha: fixed(12, 8), descripcion: "Inmaculada Concepción" },
    { fecha: fixed(12, 25), descripcion: "Navidad" },
  ].map((holiday) => ({ ...holiday, fecha: toDateOnly(holiday.fecha) }));
}

export function addCalendarDays(startDate: Date, amount: number) {
  return addUtcDays(toDateOnly(startDate), amount);
}

export function addCalendarMonths(startDate: Date, amount: number) {
  return addUtcMonths(toDateOnly(startDate), amount);
}
