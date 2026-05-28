import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

type AppRole = "ADMINISTRADOR" | "MONITOR" | "FUNCIONARIO";
type TokenWithRole = {
  id?: string;
  rol?: AppRole;
};

declare module "next-auth" {
  interface User {
    rol: AppRole;
  }

  interface Session {
    user: {
      id: string;
      rol: AppRole;
    } & DefaultSession["user"];
  }
}

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  providers: [
    Credentials({
      name: "Credenciales",
      credentials: {
        email: { label: "Correo", type: "email" },
        password: { label: "Contraseña", type: "password" },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) {
          return null;
        }

        const user = await prisma.user.findUnique({
          where: { email: parsed.data.email.toLowerCase() },
        });

        if (!user || !user.activo) {
          return null;
        }

        const valid = await compare(parsed.data.password, user.passwordHash);
        if (!valid) {
          return null;
        }

        return {
          id: user.id,
          name: user.nombre,
          email: user.email,
          rol: user.rol,
        };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        Object.assign(token, { id: user.id, rol: user.rol });
      }
      return token;
    },
    session({ session, token }) {
      const typedToken = token as typeof token & TokenWithRole;
      session.user.id = typedToken.id ?? "";
      session.user.rol = typedToken.rol ?? "FUNCIONARIO";
      return session;
    },
  },
});
