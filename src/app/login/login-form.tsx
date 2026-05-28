"use client";

import { useState, useTransition } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      const result = await signIn("credentials", {
        email: formData.get("email"),
        password: formData.get("password"),
        redirect: false,
      });

      if (result?.error) {
        setError("Correo o contraseña inválidos.");
        return;
      }

      router.push(searchParams.get("callbackUrl") ?? "/");
      router.refresh();
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <label className="block space-y-2 text-sm font-medium text-zinc-700">
        <span>Correo institucional</span>
        <input
          className="h-11 w-full rounded-md border border-zinc-300 bg-white px-3 text-zinc-950 outline-none transition focus:border-zinc-900 focus:ring-2 focus:ring-zinc-200"
          name="email"
          type="email"
          defaultValue="admin@sgh.local"
          autoComplete="email"
          required
        />
      </label>
      <label className="block space-y-2 text-sm font-medium text-zinc-700">
        <span>Contraseña</span>
        <input
          className="h-11 w-full rounded-md border border-zinc-300 bg-white px-3 text-zinc-950 outline-none transition focus:border-zinc-900 focus:ring-2 focus:ring-zinc-200"
          name="password"
          type="password"
          defaultValue="Admin123*"
          autoComplete="current-password"
          required
        />
      </label>
      {error ? <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p> : null}
      <Button className="w-full" disabled={pending}>
        <LogIn className="size-4" aria-hidden="true" />
        {pending ? "Ingresando..." : "Ingresar"}
      </Button>
    </form>
  );
}
