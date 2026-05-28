import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { formatDate, unitLabel } from "@/lib/labels";

export const dynamic = "force-dynamic";

export default async function ParametrizacionPage() {
  const session = await auth();
  if (session?.user.rol !== "ADMINISTRADOR") {
    redirect("/");
  }
  const [tipologias, festivos, parametros] = await Promise.all([
    prisma.tipologia.findMany({ orderBy: { nombre: "asc" } }),
    prisma.festivo.findMany({ orderBy: { fecha: "asc" } }),
    prisma.parametro.findMany({ orderBy: { clave: "asc" } }),
  ]);

  return (
    <div className="space-y-6">
      <section>
        <p className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Administración</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Parametrización</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-600">
          Base editable para tipologías, términos legales, festivos y umbrales de alerta.
        </p>
      </section>

      <section className="rounded-lg border border-zinc-200 bg-white shadow-sm">
        <div className="border-b border-zinc-200 px-5 py-4">
          <h2 className="text-lg font-bold">Tipologías y términos</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="px-5 py-3">Tipología</th>
                <th className="px-5 py-3">Valor</th>
                <th className="px-5 py-3">Unidad</th>
                <th className="px-5 py-3">Comunicación intermedia</th>
                <th className="px-5 py-3">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {tipologias.map((tipologia) => (
                <tr key={tipologia.id}>
                  <td className="px-5 py-4 font-medium">{tipologia.nombre}</td>
                  <td className="px-5 py-4 text-zinc-600">{tipologia.valor}</td>
                  <td className="px-5 py-4 text-zinc-600">{unitLabel[tipologia.unidad]}</td>
                  <td className="px-5 py-4 text-zinc-600">
                    {tipologia.comunicacionIntermediaDias
                      ? `${tipologia.comunicacionEtiqueta ?? "Aviso"} (${tipologia.comunicacionIntermediaDias} días)`
                      : "No aplica"}
                  </td>
                  <td className="px-5 py-4 text-zinc-600">{tipologia.activa ? "Activa" : "Inactiva"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-zinc-200 bg-white shadow-sm">
          <div className="border-b border-zinc-200 px-5 py-4">
            <h2 className="text-lg font-bold">Festivos cargados</h2>
          </div>
          <div className="max-h-[520px] overflow-auto">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500">
                <tr>
                  <th className="px-5 py-3">Fecha</th>
                  <th className="px-5 py-3">Descripción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {festivos.map((festivo) => (
                  <tr key={festivo.id}>
                    <td className="px-5 py-3 font-medium">{formatDate(festivo.fecha)}</td>
                    <td className="px-5 py-3 text-zinc-600">{festivo.descripcion}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-lg border border-zinc-200 bg-white shadow-sm">
          <div className="border-b border-zinc-200 px-5 py-4">
            <h2 className="text-lg font-bold">Parámetros globales</h2>
          </div>
          <div className="divide-y divide-zinc-100">
            {parametros.map((parametro) => (
              <div key={parametro.clave} className="px-5 py-4">
                <p className="font-semibold">{parametro.clave}</p>
                <p className="mt-1 text-sm text-zinc-600">{parametro.descripcion}</p>
                <p className="mt-2 rounded-md bg-zinc-50 px-3 py-2 font-mono text-sm text-zinc-800">{parametro.valor}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
