"use client";

import { LogOut } from "lucide-react";
import { signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";

export function SignOutButton() {
  return (
    <Button type="button" variant="ghost" onClick={() => signOut({ callbackUrl: "/login" })} aria-label="Cerrar sesión">
      <LogOut className="size-4" aria-hidden="true" />
      Salir
    </Button>
  );
}
