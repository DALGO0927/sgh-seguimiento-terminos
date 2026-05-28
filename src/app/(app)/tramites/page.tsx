import Link from "next/link";
import { Search } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { StatusBadge } from "@/components/ui/status-badge";
import { complianceLabel, formatDate } from "@/lib/labels";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{
    q?: string;
    estado?: string;
  }>;
};

export default async function TramitesPage({ searchParams }: PageProps) {
  const session = await auth();
  const params = await searchParams;
  const q = params.q?.trim();
  const estado = params.estado?.trim();
  const where: Prisma.TramiteWhereInput = {
    ...(session?.user.rol === "FUNCIONARIO" ? { responsableId: session.user.id } : {}),
    ...(q
      ? {
          OR: [
            { radicado: { contains: q, mode: "insensitive" } },
            { asunto: { contains: q, mode: "insensitive" } },
            { remitente: { contains: q, mode: "insensitive" } },
            { dependencia: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
    ...(estado ? { estado: estado as Prisma.EnumEstadoTramiteFilter<"Tramite"> } : {}),
  };

  const tramites = await prisma.tramite.findMany({
    where,
    orderBy: [{ fechaRespuesta: "asc" }, { fechaLimite: "asc" }],
    include: { responsable: true, tipologia: true },
    take: 100,
  });

  return (
    <div className="space-y-6">
      <section>
        <p className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
          {session?.user.rol === "FUNCIONARIO" ? "Bandeja personal" : "Bandeja centralizada"}
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">
          {session?.user.rol === "FUNCIONARIO" ? "Mis trámites y radicados" : "Trámites y radicados"}
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-600">
          {session?.user.rol === "FUNCIONARIO"
            ? "Consulta priorizada de los trámites asignados a tu usuario."
            : "Consulta priorizada por semáforo, responsable, tipología y fecha límite."}
        </p>
      </section>

      <form className="flex flex-col gap-3 rounded-lg border border-zinc-200 bg-white p-4 shadow-sm md:flex-row md:items-end">
        <label className="flex-1 space-y-2 text-sm font-medium text-zinc-700">
          <span>Buscar</span>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" aria-hidden="true" />
            <input
              name="q"
              defaultValue={q}
              placeholder="Radicado, asunto, remitente o dependencia"
              className="h-10 w-full rounded-md border border-zinc-300 pl-9 pr-3 outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-200"
            />
          </div>
        </label>
        <label className="space-y-2 text-sm font-medium text-zinc-700">
          <span>Estado</span>
          <select
            name="estado"
            defaultValue={estado}
            className="h-10 w-full rounded-md border border-zinc-300 bg-white px-3 outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-200 md:w-64"
          >
            <option value="">Todos</option>
            <option value="HOLGADO">En término holgado</option>
            <option value="PROXIMO">Próximo a vencer</option>
            <option value="VENCE_HOY_MANANA">Vence hoy/mañana</option>
            <option value="VENCIDO">Vencido</option>
            <option value="COMUNICACION_PENDIENTE">Comunicación pendiente</option>
            <option value="RESPONDIDO">Respondido/cerrado</option>
          </select>
        </label>
        <button className="h-10 rounded-md bg-zinc-950 px-4 text-sm font-semibold text-white hover:bg-zinc-800">Filtrar</button>
      </form>

      <section className="overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] text-left text-sm">
            <thead className="bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="px-5 py-3">Radicado</th>
                <th className="px-5 py-3">Asunto</th>
                <th className="px-5 py-3">Tipología</th>
                <th className="px-5 py-3">Responsable</th>
                <th className="px-5 py-3">Dependencia</th>
                <th className="px-5 py-3">Fuente</th>
                <th className="px-5 py-3">Límite</th>
                <th className="px-5 py-3">Estado</th>
                <th className="px-5 py-3">Cumplimiento</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {tramites.map((tramite) => (
                <tr key={tramite.id} className="align-top hover:bg-zinc-50">
                  <td className="px-5 py-4 font-semibold">
                    <Link href={`/tramites/${tramite.id}`} className="underline-offset-4 hover:underline">
                      {tramite.radicado}
                    </Link>
                  </td>
                  <td className="max-w-xs px-5 py-4 text-zinc-600">{tramite.asunto}</td>
                  <td className="px-5 py-4 text-zinc-600">{tramite.tipologia.nombre}</td>
                  <td className="px-5 py-4 text-zinc-600">{tramite.responsable.nombre}</td>
                  <td className="px-5 py-4 text-zinc-600">{tramite.dependencia}</td>
                  <td className="px-5 py-4 text-zinc-600">{tramite.fuente}</td>
                  <td className="px-5 py-4 text-zinc-600">{formatDate(tramite.fechaLimite)}</td>
                  <td className="px-5 py-4">
                    <StatusBadge estado={tramite.estado} />
                  </td>
                  <td className="px-5 py-4 text-zinc-600">{complianceLabel[tramite.cumplimiento]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
