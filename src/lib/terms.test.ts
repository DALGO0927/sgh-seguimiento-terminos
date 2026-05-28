import { describe, expect, it } from "vitest";
import { addBusinessDaysInclusive, colombiaHolidays, dateKey, toDateOnly } from "@/lib/dates";
import { calculateCompliance, calculateDeadline, calculateIntermediateDeadline, calculateTrafficLight } from "@/lib/terms";

describe("motor de terminos", () => {
  it("cuenta el dia de radicacion como dia habil 1", () => {
    const holidays: Date[] = [];
    const deadline = addBusinessDaysInclusive(toDateOnly("2026-05-04"), 3, holidays);
    expect(dateKey(deadline)).toBe("2026-05-06");
  });

  it("omite fines de semana y festivos en dias habiles", () => {
    const holidays = [toDateOnly("2026-05-06")];
    const deadline = calculateDeadline(toDateOnly("2026-05-04"), { valor: 5, unidad: "DIAS_HABILES" }, holidays);
    expect(dateKey(deadline)).toBe("2026-05-11");
  });

  it("suma dias calendario como dias corridos no inclusivos", () => {
    const deadline = calculateDeadline(toDateOnly("2026-05-04"), { valor: 10, unidad: "DIAS_CALENDARIO" }, []);
    expect(dateKey(deadline)).toBe("2026-05-14");
  });

  it("suma meses calendario de fecha a fecha", () => {
    const deadline = calculateDeadline(toDateOnly("2026-01-15"), { valor: 2, unidad: "MESES_CALENDARIO" }, []);
    expect(dateKey(deadline)).toBe("2026-03-15");
  });

  it("calcula comunicacion intermedia y cumplimiento", () => {
    const radicacion = toDateOnly("2026-05-01");
    expect(dateKey(calculateIntermediateDeadline(radicacion, 15)!)).toBe("2026-05-16");
    expect(calculateCompliance(toDateOnly("2026-05-10"), toDateOnly("2026-05-11"))).toBe("FUERA_DE_TERMINO");
  });

  it("clasifica semaforo vencido, proximo y respondido", () => {
    const holidays = colombiaHolidays(2026).map((holiday) => holiday.fecha);
    expect(
      calculateTrafficLight({ fechaLimite: toDateOnly("2026-05-20") }, toDateOnly("2026-05-28"), holidays),
    ).toBe("VENCIDO");
    expect(
      calculateTrafficLight({ fechaLimite: toDateOnly("2026-05-29") }, toDateOnly("2026-05-28"), holidays),
    ).toBe("VENCE_HOY_MANANA");
    expect(
      calculateTrafficLight({ fechaLimite: toDateOnly("2026-05-20"), fechaRespuesta: toDateOnly("2026-05-19") }, toDateOnly("2026-05-28"), holidays),
    ).toBe("RESPONDIDO");
  });
});
