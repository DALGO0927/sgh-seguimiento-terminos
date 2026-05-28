import Link from "next/link";
import { redirect } from "next/navigation";
import { BellRing, CheckCheck } from "lucide-react";
import { auth } from "@/auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/labels";
import { markAllNotificationsRead } from "@/app/(app)/notificaciones/actions";

export const dynamic = "force-dynamic";

const typeLabel = {
  ALERTA_TERMINO: "Alerta de término",
  ALERTA_COMUNICACION: "Comunicación intermedia",
  RECORDATORIO: "Recordatorio",
  RESUMEN_DIARIO: "Resumen diario",
  COMENTARIO: "Retroalimentación",
} as const;

export default async function NotificationsPage() {
  const session = await auth();
  if (!session) {
    redirect("/login");
  }

  const notifications = await prisma.notificacion.findMany({
    where: { usuarioId: session.user.id },
    orderBy: { fecha: "desc" },
    take: 80,
    include: { tramite: true },
  });

  const unread = notifications.filter((notification) => !notification.leida).length;

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Centro de alertas</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">Notificaciones</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-600">
            Alertas de términos, retroalimentaciones y resúmenes internos.
          </p>
        </div>
        <form action={markAllNotificationsRead}>
          <Button variant="secondary" disabled={unread === 0}>
            <CheckCheck className="size-4" aria-hidden="true" />
            Marcar leídas
          </Button>
        </form>
      </section>

      <section className="overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm">
        <div className="divide-y divide-zinc-100">
          {notifications.map((notification) => (
            <article key={notification.id} className="flex gap-4 p-5">
              <div className="mt-1 grid size-10 shrink-0 place-items-center rounded-md bg-zinc-100 text-zinc-700">
                <BellRing className="size-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className={notification.leida ? "border-zinc-200 bg-zinc-50 text-zinc-600" : "border-rose-200 bg-rose-50 text-rose-700"}>
                    {typeLabel[notification.tipo]}
                  </Badge>
                  {!notification.leida ? <span className="text-xs font-semibold text-rose-700">Sin leer</span> : null}
                  <span className="text-xs text-zinc-500">{formatDate(notification.fecha)}</span>
                </div>
                <p className="mt-2 text-sm leading-6 text-zinc-700">{notification.mensaje}</p>
                {notification.tramite ? (
                  <Link href={`/tramites/${notification.tramite.id}`} className="mt-2 inline-flex text-sm font-semibold text-zinc-950 underline-offset-4 hover:underline">
                    Abrir {notification.tramite.radicado}
                  </Link>
                ) : null}
              </div>
            </article>
          ))}
          {notifications.length === 0 ? (
            <div className="p-8 text-center text-sm text-zinc-500">No tienes notificaciones registradas.</div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
