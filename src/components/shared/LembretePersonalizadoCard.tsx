import { useId } from "react";
import { Bell, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ControleLembrete } from "@/hooks/useLembretePersonalizado";

export function LembretePersonalizadoCard({ controle: c }: { controle: ControleLembrete }) {
  const id = useId();
  return <section aria-label="Lembrete personalizado" className="rounded-md border bg-muted/30 p-3 space-y-3">
    <Label htmlFor={id} className="flex items-center gap-2"><Bell className="h-4 w-4"/>Lembrete personalizado</Label>
    <Select value={c.ativo ? "sim" : "nao"} onValueChange={v => c.ativar(v === "sim")} disabled={c.carregando}>
      <SelectTrigger id={id}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="nao">Não</SelectItem><SelectItem value="sim">Sim</SelectItem></SelectContent>
    </Select>
    {c.ativo && <>
      {c.lembretes.map((v, i) => <div key={i} role="group" aria-label={`Lembrete ${i + 1}`} className="rounded-md border bg-background p-3 space-y-3">
        <div className="flex items-center justify-between"><span className="text-sm font-medium">Lembrete {i + 1}</span><Button type="button" variant="ghost" size="icon" aria-label={`Remover lembrete ${i + 1}`} onClick={() => c.remover(i)}><Trash2 className="h-4 w-4" /></Button></div>
        <div><Label htmlFor={`${id}-${i}-dias`}>Quantos dias antes?</Label><Input id={`${id}-${i}-dias`} type="number" min={0} max={3660} step={1} value={v.dias} onChange={e => c.mudar(i, { dias: e.target.value })} required /></div>
        <div className="flex gap-2 items-center"><Checkbox id={`${id}-${i}-uteis`} checked={v.uteis} onCheckedChange={x => c.mudar(i, { uteis: x === true })}/><Label htmlFor={`${id}-${i}-uteis`}>Considerar dias úteis e feriados</Label></div>
        <p aria-live="polite" className="text-sm">{c.erro || (c.calculando ? "Calculando data do lembrete…" : c.previas?.[i] ? `Envio previsto em ${c.previas[i].split("-").reverse().join("/")}` : "Preencha as opções para conferir a data.")}</p>
      </div>)}
      <Button type="button" variant="outline" onClick={c.adicionar}><Plus className="h-4 w-4 mr-2"/>Adicionar outro lembrete</Button>
      {c.avisoCanal && <p role="status" className="text-sm text-destructive">{c.avisoCanal}</p>}
      <p className="text-xs text-muted-foreground">Zero = no próprio dia. Envio pelos canais habilitados, respeitando suas preferências de notificações. Se e-mail e WhatsApp estiverem desligados, o lembrete não será enviado.</p>
    </>}
    {!c.ativo && c.erro && <p role="alert" className="text-sm text-destructive">{c.erro}</p>}
  </section>;
}
