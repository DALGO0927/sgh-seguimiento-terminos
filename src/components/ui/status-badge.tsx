import type { EstadoTramite } from "@prisma/client";
import { Badge } from "@/components/ui/badge";
import { statusMeta } from "@/lib/labels";

export function StatusBadge({ estado }: { estado: EstadoTramite }) {
  const meta = statusMeta[estado];
  const Icon = meta.icon;

  return (
    <Badge className={meta.className}>
      <Icon className="size-3.5" aria-hidden="true" />
      {meta.label}
    </Badge>
  );
}
