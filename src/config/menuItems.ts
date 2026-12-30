import {
  Landmark,
  Trophy,
  LayoutDashboard,
  Scale,
  Users,
  FileText,
  ShieldCheck,
  Settings,
  Newspaper,
  UserCircle,
  Brain,
  Library,
  BookOpen,
  LayoutPanelTop,
  ArrowRightLeft,
  FileDiff,
  Sparkles,
  Mail,
  Server,
  ClipboardList,
  BookMarked,
  History,
  Tag,
  BarChart3,
  Bell,
  Radar,
  Workflow,
  Gavel,
  Upload,
} from "lucide-react";

export type BlocoMenu = "amarelo" | "branco" | "azul" | "verde" | "roxo" | "administracao";

/** Sequência dos blocos no menu lateral, de cima para baixo. */
export const ORDEM_BLOCOS_MENU: BlocoMenu[] = ["amarelo", "branco", "azul", "verde", "roxo", "administracao"];

/** Cor do texto de cada bloco (branco e administração usam a cor padrão do menu). */
export const COR_BLOCO_MENU: Record<BlocoMenu, string> = {
  amarelo: "text-amber-400",
  branco: "",
  azul: "text-sky-400",
  verde: "text-emerald-400",
  roxo: "text-purple-400",
  administracao: "",
};

export type MenuItem = {
  icon: typeof LayoutDashboard;
  label: string;
  path: string;
  /** Bloco de cor do menu lateral; define a cor do texto e a posição. */
  bloco: BlocoMenu;
  adminOnly?: boolean;
  adminOrCoordOnly?: boolean;
  restrictedCoordenacoes?: string[];
};

const TST_COORDS = ["Coordenação Dra. Renata Oficial", "Coordenação Dra. Renata com termos do João", "Dr. Renata com termos do João", "Coordenação Dra. Renata Santander"];

// Itens visíveis para todos os usuários autenticados.
// A posição na tela vem de `ordenarMenu` (bloco + ordem alfabética), não da ordem desta lista;
// a lista em que o item está define apenas as regras de visibilidade.
export const menuItemsPublicos: MenuItem[] = [
  { icon: LayoutPanelTop, label: "Painel de Controle", path: "/painel-controle", bloco: "amarelo" },
  { icon: UserCircle, label: "Minhas responsabilidades", path: "/minhas-responsabilidades", bloco: "amarelo" },
  { icon: Radar, label: "Monitoramento", path: "/monitoramento", bloco: "amarelo" },
  { icon: Scale, label: "Processos e Casos", path: "/processos", bloco: "amarelo" },
  { icon: Newspaper, label: "Análise DJEN", path: "/analise-djen", bloco: "amarelo" },
  { icon: ClipboardList, label: "Modelos de checklist", path: "/modelos-checklist", bloco: "branco" },
  { icon: BookMarked, label: "Modelos de tarefas", path: "/modelos-tarefa", bloco: "branco" },
  { icon: BookOpen, label: "Assuntos", path: "/assuntos", bloco: "branco", adminOrCoordOnly: true },
  { icon: ShieldCheck, label: "Minhas credenciais PJe", path: "/credenciais-pje", bloco: "roxo" },
  { icon: BarChart3, label: "Indicadores", path: "/indicadores", bloco: "verde" },
  { icon: Brain, label: "Inteligência Jurídica", path: "/inteligencia-juridica", bloco: "roxo", adminOrCoordOnly: true },
  { icon: Trophy, label: "Ranking Atendimento", path: "/ranking-atendimento", bloco: "verde" },
  { icon: Users, label: "Coordenações", path: "/coordenacoes", bloco: "branco", adminOrCoordOnly: true },
  { icon: Upload, label: "Envio em lote de processos", path: "/envio-lote-processos", bloco: "branco" },
  { icon: ArrowRightLeft, label: "Reatribuir Processos", path: "/reatribuir-processos", bloco: "branco", adminOrCoordOnly: true },
  { icon: Bell, label: "Config. Notificações", path: "/notificacoes", bloco: "branco" },
  { icon: FileText, label: "Rel. Auditoria", path: "/auditoria-itens", bloco: "verde", adminOrCoordOnly: true },
  { icon: Workflow, label: "Workflow", path: "/workflow", bloco: "branco" },
  { icon: Gavel, label: "Banco de Teses", path: "/banco-teses", bloco: "roxo", adminOrCoordOnly: true },
  { icon: ArrowRightLeft, label: "Comparar DJEN", path: "/comparar-dj-santander", bloco: "administracao", adminOnly: true },
  { icon: BookOpen, label: "Termos DJEN", path: "/termos-djen", bloco: "amarelo", adminOrCoordOnly: true },
  { icon: Tag, label: "Etiquetas", path: "/etiquetas", bloco: "branco" },
  { icon: Landmark, label: "Jurisprudência TST", path: "/jurisprudencia-tst", bloco: "roxo" },
  { icon: Landmark, label: "Jurisprudência — Demais Tribunais", path: "/jurisprudencia-tribunais", bloco: "roxo" },
  { icon: Scale, label: "Distribuição TST", path: "/distribuicao-tst", bloco: "azul", restrictedCoordenacoes: TST_COORDS },
  { icon: Gavel, label: "Pautas de Julgamento TST", path: "/pautas-julgamento", bloco: "azul", restrictedCoordenacoes: ["Coordenação Dra. Renata Oficial"] },
  { icon: Gavel, label: "Prazos TST", path: "/prazos-tst", bloco: "azul", restrictedCoordenacoes: ["Coordenação Dra. Renata Oficial"] },
  { icon: FileDiff, label: "Compara Docs TST", path: "/compara-docs-tst", bloco: "azul", restrictedCoordenacoes: TST_COORDS },
  { icon: Mail, label: "Remessas Benner", path: "/remessas-benner", bloco: "azul", adminOnly: true },
  { icon: BookOpen, label: "Matérias Benner", path: "/materias-benner", bloco: "azul", restrictedCoordenacoes: TST_COORDS },
  { icon: ShieldCheck, label: "Admin. TST", path: "/admin-tst", bloco: "azul", adminOrCoordOnly: true, restrictedCoordenacoes: TST_COORDS },
  { icon: Sparkles, label: "Prompt IA TST", path: "/prompts-ia-tst", bloco: "roxo", adminOnly: true },
  { icon: Sparkles, label: "Prompt IA (Publicações)", path: "/prompt-ia-publicacoes", bloco: "roxo", adminOrCoordOnly: true },
  { icon: Library, label: "Repositório IA", path: "/repositorio", bloco: "roxo", adminOrCoordOnly: true },
  { icon: UserCircle, label: "Clientes", path: "/clientes", bloco: "branco" },
  { icon: FileText, label: "Documentos", path: "/documentos", bloco: "roxo" },
  { icon: BookOpen, label: "Manual Sistema", path: "/manual-sistema", bloco: "roxo" },
  { icon: Brain, label: "Assistente IA", path: "/assistente-juridico", bloco: "roxo", adminOnly: true },
  { icon: Server, label: "DJEN Servidor", path: "/djen-servidor", bloco: "administracao", adminOnly: true },
  { icon: FileText, label: "Análise DJEN Servidor", path: "/analise-djen-servidor", bloco: "administracao", adminOnly: true },
  { icon: Server, label: "DJEN Local", path: "/djen-local", bloco: "administracao", adminOnly: true },
  { icon: FileText, label: "DJEN Cadernos", path: "/djen-cadernos", bloco: "administracao", adminOnly: true },
  { icon: ArrowRightLeft, label: "Comparação Kurier × Teste", path: "/comparacao-kurier-teste", bloco: "administracao", adminOnly: true },
];

// Itens visíveis apenas para administradores/coordenadores (na seção inferior)
export const menuItemsAdmin: MenuItem[] = [
  { icon: ShieldCheck, label: "Administração", path: "/admin", bloco: "administracao", adminOnly: true },
  { icon: Settings, label: "Configurações", path: "/configuracoes", bloco: "administracao", adminOnly: true },
  { icon: History, label: "Auditoria de Itens", path: "/auditoria-itens", bloco: "administracao", adminOrCoordOnly: true },
  { icon: Server, label: "Pool de Proxies DJEN", path: "/pool-proxy-djen", bloco: "administracao", adminOnly: true },
  { icon: ArrowRightLeft, label: "Valida Kurier", path: "/valida-kurier", bloco: "administracao", adminOnly: true },
  { icon: ArrowRightLeft, label: "Migração Projuris", path: "/migracao-projuris", bloco: "administracao", adminOnly: true },
];

export const allMenuItems: MenuItem[] = [...menuItemsPublicos, ...menuItemsAdmin];

/** Ordena pelos blocos de cor (sem misturar) e, dentro de cada bloco, em ordem alfabética. */
export function ordenarMenu<T extends Pick<MenuItem, "bloco" | "label">>(itens: T[]): T[] {
  return [...itens].sort(
    (a, b) =>
      ORDEM_BLOCOS_MENU.indexOf(a.bloco) - ORDEM_BLOCOS_MENU.indexOf(b.bloco) ||
      a.label.localeCompare(b.label, "pt-BR", { sensitivity: "base" }),
  );
}
