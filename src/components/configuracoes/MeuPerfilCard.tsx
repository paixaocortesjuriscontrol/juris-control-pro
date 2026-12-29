import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useUserRole } from "@/hooks/useUserRole";
import { toast } from "sonner";
import { Loader2, User } from "lucide-react";

/**
 * Card de "Meu Perfil" — permite ao usuário definir a coordenação padrão
 * que será usada como pré-seleção em formulários (tarefas, prazos, publicação DJEN).
 */
export function MeuPerfilCard() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { podeVerTodasCoordenacoes, loading: roleLoading } = useUserRole();
  const [coordSelecionada, setCoordSelecionada] = useState<string>("");
  const [salvando, setSalvando] = useState(false);

  // Coordenações do usuário (membro OU coordenador)
  const { data: coordenacoes = [], isLoading, error: coordenacoesError } = useQuery({
    queryKey: ["meu-perfil-coordenacoes", user?.id, podeVerTodasCoordenacoes],
    enabled: !!user?.id && !roleLoading,
    queryFn: async () => {
      if (podeVerTodasCoordenacoes) {
        const { data, error } = await supabase.from("coordenacoes").select("id, nome").order("nome");
        if (error) throw error;
        return data ?? [];
      }
      const [membros, coordenador] = await Promise.all([
        supabase
          .from("membros_coordenacao")
          .select("coordenacao_id, coordenacao:coordenacoes(id, nome)")
          .eq("usuario_id", user!.id),
        supabase.from("coordenacoes").select("id, nome").eq("coordenador_id", user!.id),
      ]);
      if (membros.error) throw membros.error;
      if (coordenador.error) throw coordenador.error;
      const map = new Map<string, { id: string; nome: string }>();
      (membros.data || []).forEach((m: any) => {
        if (m.coordenacao) map.set(m.coordenacao.id, m.coordenacao);
      });
      (coordenador.data || []).forEach((c: any) => map.set(c.id, c));
      return Array.from(map.values()).sort((a, b) => a.nome.localeCompare(b.nome));
    },
  });

  // Valor atual em profiles.coordenacao_padrao_id
  const { data: profile, isLoading: profileLoading, error: profileError } = useQuery({
    queryKey: ["meu-perfil", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("coordenacao_padrao_id, nome")
        .eq("id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    setCoordSelecionada(profile?.coordenacao_padrao_id ?? "");
  }, [profile?.coordenacao_padrao_id]);

  const salvar = async () => {
    if (!user?.id) return;
    if (!coordenacoes.some((c) => c.id === coordSelecionada)) {
      toast.error("Selecione uma coordenação disponível");
      return;
    }
    setSalvando(true);
    try {
      const { data, error } = await supabase
        .from("profiles")
        .update({ coordenacao_padrao_id: coordSelecionada || null } as any)
        .eq("id", user.id)
        .select("id, coordenacao_padrao_id")
        .single();
      if (error) throw error;
      if (data?.coordenacao_padrao_id !== coordSelecionada) throw new Error("A coordenação não foi salva. Tente novamente.");
      await queryClient.invalidateQueries({ queryKey: ["coordenacao-padrao", user.id] });
      await queryClient.invalidateQueries({ queryKey: ["meu-perfil", user.id] });
      toast.success("Coordenação principal atualizada");
    } catch (e: any) {
      toast.error(e.message || "Erro ao salvar");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center gap-4">
        <div className="p-2 rounded-lg bg-primary/10">
          <User className="h-6 w-6 text-primary" />
        </div>
        <div>
          <CardTitle className="text-lg">Coordenação principal</CardTitle>
          <CardDescription>
            Quando houver mais de uma coordenação disponível, esta será a seleção inicial nos formulários e telas que usam sua preferência. Você pode escolher outra ao usar o sistema.
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2 max-w-md">
          <Label htmlFor="coord-principal">Coordenação principal</Label>
          <Select
            value={coordSelecionada}
            onValueChange={setCoordSelecionada}
            disabled={isLoading || roleLoading || profileLoading || !!coordenacoesError || !!profileError}
          >
            <SelectTrigger id="coord-principal">
              <SelectValue placeholder={isLoading || roleLoading ? "Carregando…" : "Selecione uma coordenação"} />
            </SelectTrigger>
            <SelectContent>
              {coordenacoes.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {(coordenacoesError || profileError) && <p role="alert" className="text-sm text-destructive">Não foi possível carregar sua preferência. Tente novamente.</p>}
        {!isLoading && !roleLoading && !coordenacoesError && coordenacoes.length === 0 && <p className="text-sm text-muted-foreground">Você não possui coordenações disponíveis.</p>}
        <div className="flex justify-end">
          <Button onClick={salvar} disabled={salvando || isLoading || roleLoading || profileLoading || !!coordenacoesError || !!profileError || !coordenacoes.some((c) => c.id === coordSelecionada)}>
            {salvando && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Salvar
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}