import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { LoginForm } from "@/app/login/login-form";

export default async function LoginPage() {
  const session = await auth();
  if (session) {
    redirect("/");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-100 px-4 py-10">
      <section className="w-full max-w-md rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="mb-6">
          <p className="text-sm font-semibold uppercase tracking-wide text-zinc-500">SGH</p>
          <h1 className="mt-2 text-2xl font-bold text-zinc-950">Seguimiento de términos</h1>
          <p className="mt-2 text-sm leading-6 text-zinc-600">
            Acceso interno para monitorear trámites, alertas y cumplimiento de respuestas.
          </p>
        </div>
        <Suspense>
          <LoginForm />
        </Suspense>
        <div className="mt-5 rounded-md bg-zinc-50 p-3 text-xs leading-5 text-zinc-600">
          Usuarios seed: admin@sgh.local, monitor@sgh.local y funcionario@sgh.local.
        </div>
      </section>
    </main>
  );
}
