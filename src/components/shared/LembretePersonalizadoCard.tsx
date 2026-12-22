import { useId } from "react";
import { Bell } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ControleLembrete } from "@/hooks/useLembretePersonalizado";

export function LembretePersonalizadoCard({ controle: c }: { controle: ControleLembrete }) {
  const id = useId();
  return <section aria-label="Lembrete personalizado" className="rounded-md border bg-muted/30 p-3 space-y-3">
    <Label htmlFor={id} className="flex items-center gap-2"><Bell className="h-4 w-4"/>Lembrete personalizado</Label>
    <Select value={c.ativo ? "sim" : "nao"} onValueChange={v => c.mudar({ dias: v === "sim" ? "1" : null, uteis: v === "sim" && c.uteis })} disabled={c.carregando}>
      <SelectTrigger id={id}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="nao">Não</SelectItem><SelectItem value="sim">Sim</SelectItem></SelectContent>
    </Select>
    {c.ativo && <>
      <div><Label htmlFor={`${id}-dias`}>Quantos dias antes?</Label><Input id={`${id}-dias`} type="number" min={0} max={3660} step={1} value={c.dias} onChange={e => c.mudar({ dias: e.target.value })} required /></div>
      <div className="flex gap-2 items-center"><Checkbox id={`${id}-uteis`} checked={c.uteis} onCheckedChange={v => c.mudar({ uteis: v === true })}/><Label htmlFor={`${id}-uteis`}>Considerar dias úteis e feriados</Label></div>
      <p aria-live="polite" className="text-sm">{c.erro || (c.calculando ? "Calculando data do lembrete…" : c.previa ? `Envio previsto em ${c.previa.split("-").reverse().join("/")}` : "Preencha as opções para conferir a data.")}</p>
      {c.avisoCanal && <p role="status" className="text-sm text-destructive">{c.avisoCanal}</p>}
      <p className="text-xs text-muted-foreground">Zero = no próprio dia. Envio pelos canais habilitados, respeitando suas preferências de notificações. Se e-mail e WhatsApp estiverem desligados, o lembrete não será enviado.</p>
    </>}
    {!c.ativo && c.erro && <p role="alert" className="text-sm text-destructive">{c.erro}</p>}
  </section>;
}
