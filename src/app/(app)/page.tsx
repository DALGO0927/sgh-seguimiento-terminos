import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, FileWarning, Users } from "lucide-react";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { percent } from "@/lib/labels";
import { StatusBadge } from "@/components/ui/status-badge";
import { statusMeta } from "@/lib/labels";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await auth();
  const isFuncionario = session?.user.rol === "FUNCIONARIO";
  const scope = isFuncionario ? { responsableId: session.user.id } : {};
  const [total, enTermino, vencidos, proximos, respondidos, tramites, porResponsable, porTipologia, porEstado] = await Promise.all([
    prisma.tramite.count({ where: scope }),
    prisma.tramite.count({ where: { ...scope, cumplimiento: "EN_TERMINO" } }),
    prisma.tramite.count({ where: { ...scope, estado: "VENCIDO" } }),
    prisma.tramite.count({ where: { ...scope, estado: { in: ["PROXIMO", "VENCE_HOY_MANANA", "COMUNICACION_PENDIENTE"] } } }),
    prisma.tramite.count({ where: { ...scope, estado: "RESPONDIDO" } }),
    prisma.tramite.findMany({
      where: scope,
      orderBy: [{ estado: "desc" }, { fechaLimite: "asc" }],
      take: 8,
      include: { responsable: true, tipologia: true },
    }),
    prisma.tramite.groupBy({
      by: ["responsableId"],
      _count: { _all: true },
      where: { ...scope, fechaRespuesta: null },
    }),
    prisma.tramite.groupBy({
      by: ["tipologiaId"],
      _count: { _all: true },
      where: { ...scope, fechaRespuesta: null },
      orderBy: { _count: { tipologiaId: "desc" } },
      take: 5,
    }),
    prisma.tramite.groupBy({
      by: ["estado"],
      _count: { _all: true },
      where: scope,
    }),
  ]);

  const responsables = await prisma.user.findMany({
    where: { id: { in: porResponsable.map((item) => item.responsableId) } },
  });
  const tipologias = await prisma.tipologia.findMany({
    where: { id: { in: porTipologia.map((item) => item.tipologiaId) } },
  });

  const kpis = [
    { label: "Cumplimiento global", value: `${percent(enTermino + respondidos, total)}%`, icon: CheckCircle2, helper: `${enTermino + respondidos} de ${total} cerrados o en término` },
    { label: "Pendientes críticos", value: proximos, icon: Clock, helper: "Próximos, vence hoy/mañana o comunicación" },
    { label: "Vencidos", value: vencidos, icon: FileWarning, helper: "Sin respuesta registrada" },
    { label: "Funcionarios con carga", value: porResponsable.length, icon: Users, helper: "Responsables con trámites pendientes" },
  ];

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
            {isFuncionario ? "Bandeja del funcionario" : session?.user.rol === "ADMINISTRADOR" ? "Administración" : "Tablero del monitor"}
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-zinc-950">
            {isFuncionario ? "Mis trámites asignados" : "Control diario de términos"}
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-600">
            {isFuncionario
              ? "Bandeja personal para priorizar respuestas, registrar avances y atender retroalimentación del monitor."
              : "Vista consolidada para priorizar respuestas, revisar riesgo de vencimiento y coordinar seguimiento interno."}
          </p>
        </div>
        <Link
          href="/tramites"
          className="inline-flex h-10 items-center gap-2 rounded-md bg-zinc-950 px-4 text-sm font-semibold text-white hover:bg-zinc-800"
        >
          {isFuncionario ? "Ver mi bandeja" : "Ver trámites"}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <article key={kpi.label} className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-zinc-500">{kpi.label}</p>
                  <p className="mt-2 text-3xl font-bold text-zinc-950">{kpi.value}</p>
                </div>
                <div className="grid size-10 place-items-center rounded-md bg-zinc-100 text-zinc-700">
                  <Icon className="size-5" aria-hidden="true" />
                </div>
              </div>
              <p className="mt-3 text-sm text-zinc-600">{kpi.helper}</p>
            </article>
          );
        })}
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="rounded-lg border border-zinc-200 bg-white shadow-sm">
          <div className="border-b border-zinc-200 px-5 py-4">
            <h2 className="text-lg font-bold">Prioridad operativa</h2>
            <p className="mt-1 text-sm text-zinc-500">Trámites ordenados para revisión inmediata.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500">
                <tr>
                  <th className="px-5 py-3">Radicado</th>
                  <th className="px-5 py-3">Tipología</th>
                  <th className="px-5 py-3">Responsable</th>
                  <th className="px-5 py-3">Estado</th>
                  <th className="px-5 py-3">Límite</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {tramites.map((tramite) => (
                  <tr key={tramite.id} className="hover:bg-zinc-50">
                    <td className="px-5 py-4 font-semibold">
                      <Link href={`/tramites/${tramite.id}`} className="text-zinc-950 underline-offset-4 hover:underline">
                        {tramite.radicado}
                      </Link>
                    </td>
                    <td className="px-5 py-4 text-zinc-600">{tramite.tipologia.nombre}</td>
                    <td className="px-5 py-4 text-zinc-600">{tramite.responsable.nombre}</td>
                    <td className="px-5 py-4">
                      <StatusBadge estado={tramite.estado} />
                    </td>
                    <td className="px-5 py-4 text-zinc-600">{tramite.fechaLimite.toISOString().slice(0, 10)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-6">
          <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold">Distribución del semáforo</h2>
            <div className="mt-4 space-y-3">
              {Object.entries(statusMeta).map(([estado, meta]) => (
                <div key={estado} className="flex items-center justify-between gap-3 text-sm">
                  <span className="flex items-center gap-2 text-zinc-700">
                    <span className={`size-2.5 rounded-full ${meta.dot}`} />
                    {meta.label}
                  </span>
                  <span className="font-semibold text-zinc-950">
                    {porEstado.find((item) => item.estado === estado)?._count._all ?? 0}
                  </span>
                </div>
              ))}
            </div>
          </section>
          <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold">Carga pendiente</h2>
            <div className="mt-4 space-y-3">
              {porResponsable.map((item) => {
                const responsable = responsables.find((user) => user.id === item.responsableId);
                return (
                  <div key={item.responsableId} className="flex items-center justify-between gap-3 rounded-md bg-zinc-50 px-3 py-2 text-sm">
                    <span className="font-medium text-zinc-700">{responsable?.nombre ?? "Sin responsable"}</span>
                    <span className="font-bold text-zinc-950">{item._count._all}</span>
                  </div>
                );
              })}
            </div>
          </section>
          <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold">Tipologías más activas</h2>
            <div className="mt-4 space-y-3">
              {porTipologia.map((item) => {
                const tipologia = tipologias.find((row) => row.id === item.tipologiaId);
                return (
                  <div key={item.tipologiaId} className="flex items-center justify-between gap-3 text-sm">
                    <span className="text-zinc-700">{tipologia?.nombre}</span>
                    <span className="font-bold text-zinc-950">{item._count._all}</span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </section>
    </div>
  );
}
