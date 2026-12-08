import { useState } from "react";
import DOMPurify from "dompurify";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { BookOpen, ChevronDown, ChevronUp, Copy, FileDown, Link2 } from "lucide-react";
import { toast } from "sonner";
import { DecisaoTst, dataBr, referenciaDecisao, tituloCaso } from "@/lib/jurisprudenciaTst";

interface Props {
  decisao: DecisaoTst;
  selecionada: boolean;
  onSelecionar: (v: boolean) => void;
  onInteiroTeor: () => void;
  onWord: () => void;
  onVincular: () => void;
}

export function CartaoDecisao({ decisao: d, selecionada, onSelecionar, onInteiroTeor, onWord, onVincular }: Props) {
  const [verDispositivo, setVerDispositivo] = useState(false);
  const [ementaAberta, setEmentaAberta] = useState(false);
  const copiar = async () => {
    await navigator.clipboard.writeText(`${d.ementa}\n\n(${referenciaDecisao(d)})`);
    toast.success("Ementa copiada com a referência");
  };
  return (
    <Card className={selecionada ? "border-primary" : ""}>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start gap-3">
          <Checkbox checked={selecionada} onCheckedChange={(v) => onSelecionar(!!v)} aria-label="Selecionar decisão" className="mt-1" />
          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold">{d.numero_formatado}</span>
              {d.tipo && <Badge variant="secondary">{d.tipo}</Badge>}
              {d.orgao_judicante && <Badge variant="outline">{d.orgao_judicante}</Badge>}
            </div>
            <div className="text-sm text-muted-foreground flex flex-wrap gap-x-4">
              {d.relator && <span>Relator: Min. {tituloCaso(d.relator)}</span>}
              {d.dta_julgamento && <span>Julgamento: {dataBr(d.dta_julgamento)}</span>}
              {d.dta_publicacao && <span>Publicação: {dataBr(d.dta_publicacao)}</span>}
            </div>
          </div>
        </div>
        <div className={`text-sm text-justify leading-relaxed [&_mark]:bg-yellow-200 [&_mark]:text-foreground [&_p]:!m-0 [&_p]:!ml-0 [&_*]:!font-[inherit] [&_*]:!text-[inherit] ${ementaAberta ? "" : "line-clamp-6"}`}>
          {d.ementa_html
            ? <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(d.ementa_html) }} />
            : <p className="whitespace-pre-line">{d.ementa}</p>}
        </div>
        <button type="button" className="text-xs text-primary hover:underline" onClick={() => setEmentaAberta((v) => !v)}>
          {ementaAberta ? "Mostrar menos" : "Ler ementa completa"}
        </button>
        {d.dispositivo && (
          <div>
            <button type="button" className="text-sm font-medium flex items-center gap-1" onClick={() => setVerDispositivo((v) => !v)}>
              Dispositivo {verDispositivo ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            {verDispositivo && <p className="text-sm mt-1 whitespace-pre-line text-muted-foreground">{d.dispositivo}</p>}
          </div>
        )}
        <div className="flex flex-wrap gap-2 pt-1">
          <Button size="sm" onClick={onInteiroTeor}><BookOpen className="h-4 w-4 mr-1" />Inteiro teor</Button>
          <Button size="sm" variant="outline" onClick={copiar}><Copy className="h-4 w-4 mr-1" />Copiar ementa</Button>
          <Button size="sm" variant="outline" onClick={onWord}><FileDown className="h-4 w-4 mr-1" />Word</Button>
          <Button size="sm" variant="outline" onClick={onVincular}><Link2 className="h-4 w-4 mr-1" />Vincular a processo</Button>
        </div>
      </CardContent>
    </Card>
  );
}
