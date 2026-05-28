import Link from "next/link";
import { Bell } from "lucide-react";
import { prisma } from "@/lib/prisma";

export async function NotificationLink({ userId }: { userId: string }) {
  const unread = await prisma.notificacion.count({
    where: { usuarioId: userId, leida: false },
  });

  return (
    <Link
      href="/notificaciones"
      className="relative grid size-10 place-items-center rounded-md text-zinc-600 hover:bg-zinc-100"
      aria-label={`Notificaciones${unread ? `, ${unread} sin leer` : ""}`}
    >
      <Bell className="size-5" aria-hidden="true" />
      {unread > 0 ? (
        <span className="absolute right-1 top-1 grid min-w-5 place-items-center rounded-full bg-rose-600 px-1 text-[11px] font-bold text-white">
          {unread > 99 ? "99+" : unread}
        </span>
      ) : null}
    </Link>
  );
}
