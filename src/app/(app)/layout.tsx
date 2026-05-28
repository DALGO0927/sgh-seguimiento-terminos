import Link from "next/link";
import { redirect } from "next/navigation";
import { Gauge, ListChecks, Settings } from "lucide-react";
import { auth } from "@/auth";
import { SignOutButton } from "@/components/layout/sign-out-button";
import { NotificationLink } from "@/components/layout/notification-link";
import { roleLabel } from "@/lib/labels";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session) {
    redirect("/login");
  }

  const navItems = [
    { href: "/", label: session.user.rol === "FUNCIONARIO" ? "Mi bandeja" : "Tablero", icon: Gauge },
    { href: "/tramites", label: "Trámites", icon: ListChecks },
    ...(session.user.rol === "ADMINISTRADOR" ? [{ href: "/parametrizacion", label: "Parametrización", icon: Settings }] : []),
  ];

  return (
    <div className="min-h-screen bg-zinc-100 text-zinc-950">
      <header className="sticky top-0 z-20 border-b border-zinc-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-md bg-zinc-950 text-sm font-bold text-white">SGH</div>
            <div>
              <p className="text-sm font-bold leading-none">Seguimiento de términos</p>
              <p className="mt-1 text-xs text-zinc-500">Secretaría Distrital de Gestión Humana</p>
            </div>
          </Link>
          <div className="flex items-center gap-2">
            <NotificationLink userId={session.user.id} />
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold">{session.user.name}</p>
              <p className="text-xs text-zinc-500">{roleLabel[session.user.rol]}</p>
            </div>
            <SignOutButton />
          </div>
        </div>
        <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 pb-3 sm:px-6 lg:px-8">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="inline-flex h-10 items-center gap-2 rounded-md px-3 text-sm font-medium text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950"
              >
                <Icon className="size-4" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{children}</main>
    </div>
  );
}
