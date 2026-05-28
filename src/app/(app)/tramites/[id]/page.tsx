import { notFound } from "next/navigation";
import { CalendarDays, CheckCheck, MessageSquare, Send } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { complianceLabel, formatDate, roleLabel, unitLabel } from "@/lib/labels";
import { addComment, markIntermediateCommunication, registerResponse } from "@/app/(app)/tramites/[id]/actions";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function TramiteDetailPage({ params }: PageProps) {
  const { id } = await params;
  const tramite = await prisma.tramite.findUnique({
    where: { id },
    include: {
      responsable: true,
      tipologia: true,
      comentarios: {
        orderBy: { fecha: "desc" },
        include: { autor: true },
      },
    },
  });

  if (!tramite) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-zinc-500">{tramite.radicado}</p>
            <h1 className="mt-2 max-w-4xl text-2xl font-bold tracking-tight">{tramite.asunto}</h1>
            <div className="mt-4 flex flex-wrap gap-2">
              <StatusBadge estado={tramite.estado} />
              <Badge className="border-zinc-200 bg-zinc-50 text-zinc-700">{complianceLabel[tramite.cumplimiento]}</Badge>
            </div>
          </div>
          <div className="rounded-md bg-zinc-50 p-4 text-sm">
            <p className="font-semibold text-zinc-950">{tramite.responsable.nombre}</p>
            <p className="mt-1 text-zinc-600">{roleLabel[tramite.responsable.rol]}</p>
            <p className="mt-1 text-zinc-600">{tramite.responsable.email}</p>
          </div>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <article className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold">Información del trámite</h2>
            <dl className="mt-5 grid gap-4 sm:grid-cols-2">
              <Info label="Canal" value={tramite.canal} />
              <Info label="Tipo original" value={tramite.tipoOriginal ?? "Sin registrar"} />
              <Info label="Dependencia" value={tramite.dependencia} />
              <Info label="Dependencia 1er nivel" value={tramite.dependenciaNivel1 ?? "Sin registrar"} />
              <Info label="Dependencia 2do nivel" value={tramite.dependenciaNivel2 ?? "Sin registrar"} />
              <Info label="Remitente" value={tramite.remitente} />
              <Info label="Tipología" value={tramite.tipologia.nombre} />
              <Info label="Término" value={`${tramite.tipologia.valor} ${unitLabel[tramite.tipologia.unidad].toLowerCase()}`} />
              <Info label="Fecha de radicación" value={formatDate(tramite.fechaRadicacion)} />
              <Info label="Fecha límite aplicativo" value={formatDate(tramite.fechaFinPlazoFuente)} />
              <Info label="Fecha límite" value={formatDate(tramite.fechaLimite)} />
              <Info label="Comunicación intermedia" value={tramite.fechaLimiteComunicacion ? formatDate(tramite.fechaLimiteComunicacion) : "No aplica"} />
              <Info label="Categoría ajustada" value={tramite.categoriaAjustada ?? "Sin recálculo"} />
              <Info label="Resultado ajuste" value={tramite.resultadoAjuste ?? "Sin ajuste"} />
              <Info label="Observación recálculo" value={tramite.observacionRecalculo ?? "Sin observación"} />
              <Info label="Fuente" value={tramite.fuente} />
            </dl>
          </article>

          <article className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2">
              <MessageSquare className="size-5 text-zinc-600" aria-hidden="true" />
              <h2 className="text-lg font-bold">Comunicación interna</h2>
            </div>
            <form action={addComment} className="mt-4 space-y-3">
              <input type="hidden" name="tramiteId" value={tramite.id} />
              <textarea
                name="texto"
                className="min-h-24 w-full rounded-md border border-zinc-300 p-3 text-sm outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-200"
                placeholder="Registrar comentario, avance o recordatorio interno"
                required
              />
              <Button>
                <Send className="size-4" aria-hidden="true" />
                Agregar comentario
              </Button>
            </form>
            <div className="mt-6 space-y-3">
              {tramite.comentarios.map((comentario) => (
                <div key={comentario.id} className="rounded-md border border-zinc-200 bg-zinc-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold">{comentario.autor.nombre}</p>
                    <p className="text-xs text-zinc-500">{formatDate(comentario.fecha)}</p>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-zinc-700">{comentario.texto}</p>
                </div>
              ))}
              {tramite.comentarios.length === 0 ? <p className="text-sm text-zinc-500">Aún no hay comentarios.</p> : null}
            </div>
          </article>
        </div>

        <aside className="space-y-6">
          <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2">
              <CalendarDays className="size-5 text-zinc-600" aria-hidden="true" />
              <h2 className="text-lg font-bold">Acciones rápidas</h2>
            </div>
            {tramite.fechaLimiteComunicacion && !tramite.comunicacionRealizada ? (
              <form action={markIntermediateCommunication} className="mt-4">
                <input type="hidden" name="tramiteId" value={tramite.id} />
                <Button variant="secondary" className="w-full">
                  <CheckCheck className="size-4" aria-hidden="true" />
                  Marcar comunicación
                </Button>
              </form>
            ) : null}
            <form action={registerResponse} className="mt-4 space-y-3">
              <input type="hidden" name="tramiteId" value={tramite.id} />
              <label className="block space-y-2 text-sm font-medium text-zinc-700">
                <span>Radicado de salida</span>
                <input
                  name="radicadoSalida"
                  defaultValue={tramite.radicadoSalida ?? ""}
                  className="h-10 w-full rounded-md border border-zinc-300 px-3 outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-200"
                  required
                />
              </label>
              <label className="block space-y-2 text-sm font-medium text-zinc-700">
                <span>Fecha de respuesta</span>
                <input
                  type="date"
                  name="fechaRespuesta"
                  defaultValue={tramite.fechaRespuesta?.toISOString().slice(0, 10)}
                  className="h-10 w-full rounded-md border border-zinc-300 px-3 outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-200"
                  required
                />
              </label>
              <Button className="w-full">Registrar respuesta</Button>
            </form>
          </section>

          <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold">Respuesta</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <Info label="Radicado salida" value={tramite.radicadoSalida ?? "Sin registrar"} />
              <Info label="Fecha respuesta" value={formatDate(tramite.fechaRespuesta)} />
              <Info label="Comunicación realizada" value={tramite.comunicacionRealizada ? "Sí" : "No"} />
              <Info label="Fecha comunicación" value={formatDate(tramite.fechaComunicacionRealizada)} />
            </dl>
          </section>
        </aside>
      </section>
    </div>
  );
}

function Info({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-zinc-500">{label}</dt>
      <dd className="mt-1 text-sm text-zinc-800">{value}</dd>
    </div>
  );
}
