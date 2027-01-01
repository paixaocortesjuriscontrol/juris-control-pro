export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      acompanhamento_especial_divergencias: {
        Row: {
          avisado_em: string | null
          campo: string
          created_at: string
          detectado_em: string
          execucao_id: string | null
          id: string
          processo_id: string
          processo_numero: string | null
          resolvido_em: string | null
          resolvido_por: string | null
          valor_atual: string | null
          valor_judit: string | null
        }
        ComputedFields: never
        Insert: {
          avisado_em?: string | null
          campo: string
          created_at?: string
          detectado_em?: string
          execucao_id?: string | null
          id?: string
          processo_id: string
          processo_numero?: string | null
          resolvido_em?: string | null
          resolvido_por?: string | null
          valor_atual?: string | null
          valor_judit?: string | null
        }
        Update: {
          avisado_em?: string | null
          campo?: string
          created_at?: string
          detectado_em?: string
          execucao_id?: string | null
          id?: string
          processo_id?: string
          processo_numero?: string | null
          resolvido_em?: string | null
          resolvido_por?: string | null
          valor_atual?: string | null
          valor_judit?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "acompanhamento_especial_divergencias_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
        ]
      }
      acompanhamento_especial_eventos: {
        Row: {
          anexos_count: number
          conteudo: string | null
          criado_em: string
          criou_tarefa_id: string | null
          email_enviado_em: string | null
          ia_categoria: string | null
          ia_confianca: string | null
          ia_erro: string | null
          ia_modelo: string | null
          ia_origem: string | null
          ia_pendente: boolean
          ia_processado_em: string | null
          ia_resumo: string | null
          id: string
          instancia: string | null
          lido_em: string | null
          notificou_em: string | null
          processo_id: string
          retroativo: boolean
          step_date: string | null
          step_id: string | null
          tribunal: string | null
        }
        ComputedFields: never
        Insert: {
          anexos_count?: number
          conteudo?: string | null
          criado_em?: string
          criou_tarefa_id?: string | null
          email_enviado_em?: string | null
          ia_categoria?: string | null
          ia_confianca?: string | null
          ia_erro?: string | null
          ia_modelo?: string | null
          ia_origem?: string | null
          ia_pendente?: boolean
          ia_processado_em?: string | null
          ia_resumo?: string | null
          id?: string
          instancia?: string | null
          lido_em?: string | null
          notificou_em?: string | null
          processo_id: string
          retroativo?: boolean
          step_date?: string | null
          step_id?: string | null
          tribunal?: string | null
        }
        Update: {
          anexos_count?: number
          conteudo?: string | null
          criado_em?: string
          criou_tarefa_id?: string | null
          email_enviado_em?: string | null
          ia_categoria?: string | null
          ia_confianca?: string | null
          ia_erro?: string | null
          ia_modelo?: string | null
          ia_origem?: string | null
          ia_pendente?: boolean
          ia_processado_em?: string | null
          ia_resumo?: string | null
          id?: string
          instancia?: string | null
          lido_em?: string | null
          notificou_em?: string | null
          processo_id?: string
          retroativo?: boolean
          step_date?: string | null
          step_id?: string | null
          tribunal?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "acompanhamento_especial_eventos_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
        ]
      }
      acompanhamento_especial_leituras: {
        Row: {
          evento_id: string
          id: string
          lido_em: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          evento_id: string
          id?: string
          lido_em?: string
          user_id?: string
        }
        Update: {
          evento_id?: string
          id?: string
          lido_em?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "acompanhamento_especial_leituras_evento_id_fkey"
            columns: ["evento_id"]
            isOneToOne: false
            referencedRelation: "acompanhamento_especial_eventos"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_usage_logs: {
        Row: {
          completion_tokens: number | null
          created_at: string
          custo_usd: number | null
          duracao_ms: number | null
          edge_function: string
          erro: string | null
          fornecedor: string | null
          id: string
          metadata: Json | null
          model: string
          origem: string | null
          origem_credencial: string
          prompt_tokens: number | null
          status: string
          total_tokens: number | null
          user_email: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          completion_tokens?: number | null
          created_at?: string
          custo_usd?: number | null
          duracao_ms?: number | null
          edge_function: string
          erro?: string | null
          fornecedor?: string | null
          id?: string
          metadata?: Json | null
          model: string
          origem?: string | null
          origem_credencial?: string
          prompt_tokens?: number | null
          status?: string
          total_tokens?: number | null
          user_email?: string | null
          user_id?: string | null
        }
        Update: {
          completion_tokens?: number | null
          created_at?: string
          custo_usd?: number | null
          duracao_ms?: number | null
          edge_function?: string
          erro?: string | null
          fornecedor?: string | null
          id?: string
          metadata?: Json | null
          model?: string
          origem?: string | null
          origem_credencial?: string
          prompt_tokens?: number | null
          status?: string
          total_tokens?: number | null
          user_email?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      alertas_audiencias: {
        Row: {
          audiencia_id: string
          created_at: string
          dias_restantes: number | null
          enviado_em: string
          id: string
          lido: boolean
          lido_em: string | null
          lido_por: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          audiencia_id: string
          created_at?: string
          dias_restantes?: number | null
          enviado_em?: string
          id?: string
          lido?: boolean
          lido_em?: string | null
          lido_por?: string | null
          tipo?: string
        }
        Update: {
          audiencia_id?: string
          created_at?: string
          dias_restantes?: number | null
          enviado_em?: string
          id?: string
          lido?: boolean
          lido_em?: string | null
          lido_por?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "alertas_audiencias_audiencia_id_fkey"
            columns: ["audiencia_id"]
            isOneToOne: false
            referencedRelation: "audiencias_detectadas"
            referencedColumns: ["id"]
          },
        ]
      }
      alertas_coordenacao_djen: {
        Row: {
          ativo: boolean
          coordenacao_id: string
          created_at: string
          horario_envio: string
          id: string
          membros_ids: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          coordenacao_id: string
          created_at?: string
          horario_envio?: string
          id?: string
          membros_ids?: string[]
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          coordenacao_id?: string
          created_at?: string
          horario_envio?: string
          id?: string
          membros_ids?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "alertas_coordenacao_djen_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: true
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      alertas_dejt_fonte_estado: {
        Row: {
          atraso_dias_uteis: number | null
          edicao: string | null
          estado: string
          notificado_em: string | null
          tribunal: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          atraso_dias_uteis?: number | null
          edicao?: string | null
          estado: string
          notificado_em?: string | null
          tribunal: string
          updated_at?: string
        }
        Update: {
          atraso_dias_uteis?: number | null
          edicao?: string | null
          estado?: string
          notificado_em?: string | null
          tribunal?: string
          updated_at?: string
        }
        Relationships: []
      }
      alertas_diferenca_execucoes_djen: {
        Row: {
          coordenacao_id: string | null
          created_at: string
          destinatarios: number
          dia_ymd: string | null
          diferenca: number
          enviado_em: string
          execucao_id: string
          fonte: string
          id: string
          total_anterior: number
          total_atual: number
        }
        ComputedFields: never
        Insert: {
          coordenacao_id?: string | null
          created_at?: string
          destinatarios?: number
          dia_ymd?: string | null
          diferenca?: number
          enviado_em?: string
          execucao_id: string
          fonte?: string
          id?: string
          total_anterior?: number
          total_atual?: number
        }
        Update: {
          coordenacao_id?: string | null
          created_at?: string
          destinatarios?: number
          dia_ymd?: string | null
          diferenca?: number
          enviado_em?: string
          execucao_id?: string
          fonte?: string
          id?: string
          total_anterior?: number
          total_atual?: number
        }
        Relationships: []
      }
      alertas_evento: {
        Row: {
          created_at: string
          enviado: boolean | null
          enviado_em: string | null
          evento_id: string
          id: string
          minutos_antes: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enviado?: boolean | null
          enviado_em?: string | null
          evento_id: string
          id?: string
          minutos_antes?: number
        }
        Update: {
          created_at?: string
          enviado?: boolean | null
          enviado_em?: string | null
          evento_id?: string
          id?: string
          minutos_antes?: number
        }
        Relationships: [
          {
            foreignKeyName: "alertas_evento_evento_id_fkey"
            columns: ["evento_id"]
            isOneToOne: false
            referencedRelation: "eventos_agenda"
            referencedColumns: ["id"]
          },
        ]
      }
      alertas_monitoramento: {
        Row: {
          contexto: string | null
          created_at: string
          id: string
          movimentacao_id: string | null
          observacoes: string | null
          prioridade: string
          processo_id: string
          status: string
          termo_encontrado: string
          termo_id: string
          tratado_em: string | null
          tratado_por: string | null
        }
        ComputedFields: never
        Insert: {
          contexto?: string | null
          created_at?: string
          id?: string
          movimentacao_id?: string | null
          observacoes?: string | null
          prioridade?: string
          processo_id: string
          status?: string
          termo_encontrado: string
          termo_id: string
          tratado_em?: string | null
          tratado_por?: string | null
        }
        Update: {
          contexto?: string | null
          created_at?: string
          id?: string
          movimentacao_id?: string | null
          observacoes?: string | null
          prioridade?: string
          processo_id?: string
          status?: string
          termo_encontrado?: string
          termo_id?: string
          tratado_em?: string | null
          tratado_por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "alertas_monitoramento_movimentacao_id_fkey"
            columns: ["movimentacao_id"]
            isOneToOne: false
            referencedRelation: "movimentacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alertas_monitoramento_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alertas_monitoramento_termo_id_fkey"
            columns: ["termo_id"]
            isOneToOne: false
            referencedRelation: "termos_monitoramento"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alertas_monitoramento_tratado_por_fkey"
            columns: ["tratado_por"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alertas_monitoramento_tratado_por_fkey"
            columns: ["tratado_por"]
            isOneToOne: false
            referencedRelation: "profiles_basic"
            referencedColumns: ["id"]
          },
        ]
      }
      alertas_parcela: {
        Row: {
          created_at: string
          enviado: boolean | null
          enviado_em: string | null
          id: string
          minutos_antes: number
          parcela_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enviado?: boolean | null
          enviado_em?: string | null
          id?: string
          minutos_antes?: number
          parcela_id: string
        }
        Update: {
          created_at?: string
          enviado?: boolean | null
          enviado_em?: string | null
          id?: string
          minutos_antes?: number
          parcela_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "alertas_parcela_parcela_id_fkey"
            columns: ["parcela_id"]
            isOneToOne: false
            referencedRelation: "parcelas_evento"
            referencedColumns: ["id"]
          },
        ]
      }
      alertas_processos_nao_cadastrados: {
        Row: {
          conteudo_publicacao: string | null
          contexto: string | null
          coordenacao_id: string | null
          created_at: string
          id: string
          observacoes: string | null
          prioridade: string
          processo_numero: string
          publicacao_id: string | null
          status: string
          termo_encontrado: string
          termo_id: string
          tratado_em: string | null
          tratado_por: string | null
          tribunal: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          conteudo_publicacao?: string | null
          contexto?: string | null
          coordenacao_id?: string | null
          created_at?: string
          id?: string
          observacoes?: string | null
          prioridade?: string
          processo_numero: string
          publicacao_id?: string | null
          status?: string
          termo_encontrado: string
          termo_id: string
          tratado_em?: string | null
          tratado_por?: string | null
          tribunal?: string | null
          updated_at?: string
        }
        Update: {
          conteudo_publicacao?: string | null
          contexto?: string | null
          coordenacao_id?: string | null
          created_at?: string
          id?: string
          observacoes?: string | null
          prioridade?: string
          processo_numero?: string
          publicacao_id?: string | null
          status?: string
          termo_encontrado?: string
          termo_id?: string
          tratado_em?: string | null
          tratado_por?: string | null
          tribunal?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "alertas_processos_nao_cadastrados_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: false
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alertas_processos_nao_cadastrados_termo_id_fkey"
            columns: ["termo_id"]
            isOneToOne: false
            referencedRelation: "termos_monitoramento"
            referencedColumns: ["id"]
          },
        ]
      }
      alertas_recebidos_leituras: {
        Row: {
          alerta_id: string
          created_at: string
          id: string
          lido_em: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          alerta_id: string
          created_at?: string
          id?: string
          lido_em?: string
          user_id: string
        }
        Update: {
          alerta_id?: string
          created_at?: string
          id?: string
          lido_em?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "alertas_recebidos_leituras_alerta_id_fkey"
            columns: ["alerta_id"]
            isOneToOne: false
            referencedRelation: "historico_alertas_enviados"
            referencedColumns: ["id"]
          },
        ]
      }
      areas_atuacao: {
        Row: {
          ativo: boolean
          cor: string | null
          created_at: string
          id: string
          nome: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          cor?: string | null
          created_at?: string
          id?: string
          nome: string
          slug: string
        }
        Update: {
          ativo?: boolean
          cor?: string | null
          created_at?: string
          id?: string
          nome?: string
          slug?: string
        }
        Relationships: []
      }
      assuntos_coordenacao: {
        Row: {
          coordenacao_id: string
          created_at: string
          id: string
          nome: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          coordenacao_id: string
          created_at?: string
          id?: string
          nome: string
          updated_at?: string
        }
        Update: {
          coordenacao_id?: string
          created_at?: string
          id?: string
          nome?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "assuntos_coordenacao_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: false
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      audiencia_envolvidos: {
        Row: {
          audiencia_id: string
          created_at: string
          id: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          audiencia_id: string
          created_at?: string
          id?: string
          usuario_id: string
        }
        Update: {
          audiencia_id?: string
          created_at?: string
          id?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "audiencia_envolvidos_audiencia_id_fkey"
            columns: ["audiencia_id"]
            isOneToOne: false
            referencedRelation: "audiencias_detectadas"
            referencedColumns: ["id"]
          },
        ]
      }
      audiencias_advogados: {
        Row: {
          advogado_id: string
          audiencia_id: string
          created_at: string
          id: string
        }
        ComputedFields: never
        Insert: {
          advogado_id: string
          audiencia_id: string
          created_at?: string
          id?: string
        }
        Update: {
          advogado_id?: string
          audiencia_id?: string
          created_at?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "audiencias_advogados_advogado_id_fkey"
            columns: ["advogado_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audiencias_advogados_advogado_id_fkey"
            columns: ["advogado_id"]
            isOneToOne: false
            referencedRelation: "profiles_basic"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audiencias_advogados_audiencia_id_fkey"
            columns: ["audiencia_id"]
            isOneToOne: false
            referencedRelation: "audiencias_detectadas"
            referencedColumns: ["id"]
          },
        ]
      }
      audiencias_detectadas: {
        Row: {
          advogado: string | null
          alerta_enviado: boolean | null
          alerta_unidade: string | null
          alerta_valor: number | null
          cliente: string | null
          comarca: string | null
          conteudo_publicacao: string | null
          contexto: string | null
          coordenacao_id: string | null
          created_at: string
          criado_por: string | null
          data_audiencia: string | null
          dossie: string | null
          equipe: string | null
          forum: string | null
          funcao: string | null
          hora: string | null
          hora_brasilia: string | null
          hora_fim: string | null
          hora_local: string | null
          id: string
          lembrete_data: string | null
          lembrete_dias: number | null
          lembrete_uteis: boolean
          lembretes_personalizados: Json | null
          local_audiencia: string | null
          modalidade: string | null
          monitoramento_id: string | null
          movimentacao_id: string | null
          nucleo_origem: string | null
          observacoes: string | null
          origem: string | null
          originada_de: string | null
          polo_ativo: string | null
          preposto: string | null
          processo_id: string | null
          processo_numero: string | null
          providencias_tomadas: string | null
          publicacao_id: string | null
          resumo_objeto: string | null
          sala_forum: string | null
          status: string
          tarefa_id: string | null
          terceirizado: string | null
          testemunhas: string | null
          tipo_audiencia: string | null
          titulo: string | null
          tratado_em: string | null
          tratado_por: string | null
          updated_at: string
          vara_camara: string | null
        }
        ComputedFields: never
        Insert: {
          advogado?: string | null
          alerta_enviado?: boolean | null
          alerta_unidade?: string | null
          alerta_valor?: number | null
          cliente?: string | null
          comarca?: string | null
          conteudo_publicacao?: string | null
          contexto?: string | null
          coordenacao_id?: string | null
          created_at?: string
          criado_por?: string | null
          data_audiencia?: string | null
          dossie?: string | null
          equipe?: string | null
          forum?: string | null
          funcao?: string | null
          hora?: string | null
          hora_brasilia?: string | null
          hora_fim?: string | null
          hora_local?: string | null
          id?: string
          lembrete_data?: string | null
          lembrete_dias?: number | null
          lembrete_uteis?: boolean
          lembretes_personalizados?: Json | null
          local_audiencia?: string | null
          modalidade?: string | null
          monitoramento_id?: string | null
          movimentacao_id?: string | null
          nucleo_origem?: string | null
          observacoes?: string | null
          origem?: string | null
          originada_de?: string | null
          polo_ativo?: string | null
          preposto?: string | null
          processo_id?: string | null
          processo_numero?: string | null
          providencias_tomadas?: string | null
          publicacao_id?: string | null
          resumo_objeto?: string | null
          sala_forum?: string | null
          status?: string
          tarefa_id?: string | null
          terceirizado?: string | null
          testemunhas?: string | null
          tipo_audiencia?: string | null
          titulo?: string | null
          tratado_em?: string | null
          tratado_por?: string | null
          updated_at?: string
          vara_camara?: string | null
        }
        Update: {
          advogado?: string | null
          alerta_enviado?: boolean | null
          alerta_unidade?: string | null
          alerta_valor?: number | null
          cliente?: string | null
          comarca?: string | null
          conteudo_publicacao?: string | null
          contexto?: string | null
          coordenacao_id?: string | null
          created_at?: string
          criado_por?: string | null
          data_audiencia?: string | null
          dossie?: string | null
          equipe?: string | null
          forum?: string | null
          funcao?: string | null
          hora?: string | null
          hora_brasilia?: string | null
          hora_fim?: string | null
          hora_local?: string | null
          id?: string
          lembrete_data?: string | null
          lembrete_dias?: number | null
          lembrete_uteis?: boolean
          lembretes_personalizados?: Json | null
          local_audiencia?: string | null
          modalidade?: string | null
          monitoramento_id?: string | null
          movimentacao_id?: string | null
          nucleo_origem?: string | null
          observacoes?: string | null
          origem?: string | null
          originada_de?: string | null
          polo_ativo?: string | null
          preposto?: string | null
          processo_id?: string | null
          processo_numero?: string | null
          providencias_tomadas?: string | null
          publicacao_id?: string | null
          resumo_objeto?: string | null
          sala_forum?: string | null
          status?: string
          tarefa_id?: string | null
          terceirizado?: string | null
          testemunhas?: string | null
          tipo_audiencia?: string | null
          titulo?: string | null
          tratado_em?: string | null
          tratado_por?: string | null
          updated_at?: string
          vara_camara?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audiencias_detectadas_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: false
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audiencias_detectadas_monitoramento_id_fkey"
            columns: ["monitoramento_id"]
            isOneToOne: false
            referencedRelation: "monitoramentos_djen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audiencias_detectadas_movimentacao_id_fkey"
            columns: ["movimentacao_id"]
            isOneToOne: false
            referencedRelation: "movimentacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audiencias_detectadas_originada_de_fkey"
            columns: ["originada_de"]
            isOneToOne: false
            referencedRelation: "audiencias_detectadas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audiencias_detectadas_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audiencias_detectadas_publicacao_id_fkey"
            columns: ["publicacao_id"]
            isOneToOne: false
            referencedRelation: "publicacoes_djen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audiencias_detectadas_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "tarefas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audiencias_detectadas_tratado_por_fkey"
            columns: ["tratado_por"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audiencias_detectadas_tratado_por_fkey"
            columns: ["tratado_por"]
            isOneToOne: false
            referencedRelation: "profiles_basic"
            referencedColumns: ["id"]
          },
        ]
      }
      audiencias_prazos: {
        Row: {
          audiencia_id: string
          created_at: string
          criado_por: string | null
          id: string
          prazo_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          audiencia_id: string
          created_at?: string
          criado_por?: string | null
          id?: string
          prazo_id: string
          updated_at?: string
        }
        Update: {
          audiencia_id?: string
          created_at?: string
          criado_por?: string | null
          id?: string
          prazo_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "audiencias_prazos_audiencia_id_fkey"
            columns: ["audiencia_id"]
            isOneToOne: false
            referencedRelation: "audiencias_detectadas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audiencias_prazos_prazo_id_fkey"
            columns: ["prazo_id"]
            isOneToOne: false
            referencedRelation: "tarefas"
            referencedColumns: ["id"]
          },
        ]
      }
      audiencias_publicacoes: {
        Row: {
          audiencia_id: string
          created_at: string
          id: string
          publicacao_id: string
        }
        ComputedFields: never
        Insert: {
          audiencia_id: string
          created_at?: string
          id?: string
          publicacao_id: string
        }
        Update: {
          audiencia_id?: string
          created_at?: string
          id?: string
          publicacao_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "audiencias_publicacoes_audiencia_id_fkey"
            columns: ["audiencia_id"]
            isOneToOne: false
            referencedRelation: "audiencias_detectadas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audiencias_publicacoes_publicacao_id_fkey"
            columns: ["publicacao_id"]
            isOneToOne: false
            referencedRelation: "publicacoes_djen"
            referencedColumns: ["id"]
          },
        ]
      }
      audiencias_publicacoes_descartadas: {
        Row: {
          audiencia_id: string
          created_at: string
          id: string
          publicacao_descartada_id: string
        }
        ComputedFields: never
        Insert: {
          audiencia_id: string
          created_at?: string
          id?: string
          publicacao_descartada_id: string
        }
        Update: {
          audiencia_id?: string
          created_at?: string
          id?: string
          publicacao_descartada_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "audiencias_publicacoes_descartada_publicacao_descartada_id_fkey"
            columns: ["publicacao_descartada_id"]
            isOneToOne: false
            referencedRelation: "publicacoes_djen_descartadas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audiencias_publicacoes_descartadas_audiencia_id_fkey"
            columns: ["audiencia_id"]
            isOneToOne: false
            referencedRelation: "audiencias_detectadas"
            referencedColumns: ["id"]
          },
        ]
      }
      audiencias_publicacoes_processos: {
        Row: {
          audiencia_id: string
          created_at: string
          id: string
          publicacao_processo_id: string
        }
        ComputedFields: never
        Insert: {
          audiencia_id: string
          created_at?: string
          id?: string
          publicacao_processo_id: string
        }
        Update: {
          audiencia_id?: string
          created_at?: string
          id?: string
          publicacao_processo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "audiencias_publicacoes_processos_audiencia_id_fkey"
            columns: ["audiencia_id"]
            isOneToOne: false
            referencedRelation: "audiencias_detectadas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audiencias_publicacoes_processos_publicacao_processo_id_fkey"
            columns: ["publicacao_processo_id"]
            isOneToOne: false
            referencedRelation: "publicacoes_djen_processos"
            referencedColumns: ["id"]
          },
        ]
      }
      audiencias_workflows: {
        Row: {
          audiencia_id: string
          created_at: string
          criado_por: string | null
          execucao_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          audiencia_id: string
          created_at?: string
          criado_por?: string | null
          execucao_id: string
          id?: string
        }
        Update: {
          audiencia_id?: string
          created_at?: string
          criado_por?: string | null
          execucao_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "audiencias_workflows_audiencia_id_fkey"
            columns: ["audiencia_id"]
            isOneToOne: false
            referencedRelation: "audiencias_detectadas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audiencias_workflows_execucao_id_fkey"
            columns: ["execucao_id"]
            isOneToOne: false
            referencedRelation: "workflow_execucoes"
            referencedColumns: ["id"]
          },
        ]
      }
      auditoria_distribuicao_tst: {
        Row: {
          acao: string
          campos_alterados: Json | null
          coordenacao_id: string | null
          created_at: string
          dados_antes: Json | null
          dados_benner_id: string | null
          dados_depois: Json | null
          dossie: string | null
          equipe: string | null
          id: string
          origem: string | null
          processo: string | null
          processo_digits: string | null
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          campos_alterados?: Json | null
          coordenacao_id?: string | null
          created_at?: string
          dados_antes?: Json | null
          dados_benner_id?: string | null
          dados_depois?: Json | null
          dossie?: string | null
          equipe?: string | null
          id?: string
          origem?: string | null
          processo?: string | null
          processo_digits?: string | null
          usuario_id?: string | null
        }
        Update: {
          acao?: string
          campos_alterados?: Json | null
          coordenacao_id?: string | null
          created_at?: string
          dados_antes?: Json | null
          dados_benner_id?: string | null
          dados_depois?: Json | null
          dossie?: string | null
          equipe?: string | null
          id?: string
          origem?: string | null
          processo?: string | null
          processo_digits?: string | null
          usuario_id?: string | null
        }
        Relationships: []
      }
      auditoria_exclusao_clientes: {
        Row: {
          cliente_cpf_cnpj: string | null
          cliente_email: string | null
          cliente_id: string
          cliente_nome: string
          cliente_telefone: string | null
          created_at: string
          excluido_por: string | null
          excluido_por_nome: string | null
          id: string
          pastas_desvinculadas: number
          processos_desvinculados: number
        }
        ComputedFields: never
        Insert: {
          cliente_cpf_cnpj?: string | null
          cliente_email?: string | null
          cliente_id: string
          cliente_nome: string
          cliente_telefone?: string | null
          created_at?: string
          excluido_por?: string | null
          excluido_por_nome?: string | null
          id?: string
          pastas_desvinculadas?: number
          processos_desvinculados?: number
        }
        Update: {
          cliente_cpf_cnpj?: string | null
          cliente_email?: string | null
          cliente_id?: string
          cliente_nome?: string
          cliente_telefone?: string | null
          created_at?: string
          excluido_por?: string | null
          excluido_por_nome?: string | null
          id?: string
          pastas_desvinculadas?: number
          processos_desvinculados?: number
        }
        Relationships: []
      }
      auditoria_lotes_admin_tst: {
        Row: {
          arquivo_nome: string | null
          coordenacao_id: string | null
          created_at: string
          detalhes: NonNullable<Json>
          duracao_ms: number | null
          erro_mensagem: string | null
          ferramenta: string | null
          finalizado_em: string | null
          id: string
          iniciado_em: string
          itens: NonNullable<Json>
          resumo: string | null
          rota: string | null
          status: string
          tipo_operacao: string
          total_atualizados: number
          total_criados: number
          total_erros: number
          total_ignorados: number
          total_linhas: number
          updated_at: string
          usuario_email: string | null
          usuario_id: string | null
          usuario_nome: string | null
        }
        ComputedFields: never
        Insert: {
          arquivo_nome?: string | null
          coordenacao_id?: string | null
          created_at?: string
          detalhes?: NonNullable<Json>
          duracao_ms?: number | null
          erro_mensagem?: string | null
          ferramenta?: string | null
          finalizado_em?: string | null
          id?: string
          iniciado_em?: string
          itens?: NonNullable<Json>
          resumo?: string | null
          rota?: string | null
          status?: string
          tipo_operacao: string
          total_atualizados?: number
          total_criados?: number
          total_erros?: number
          total_ignorados?: number
          total_linhas?: number
          updated_at?: string
          usuario_email?: string | null
          usuario_id?: string | null
          usuario_nome?: string | null
        }
        Update: {
          arquivo_nome?: string | null
          coordenacao_id?: string | null
          created_at?: string
          detalhes?: NonNullable<Json>
          duracao_ms?: number | null
          erro_mensagem?: string | null
          ferramenta?: string | null
          finalizado_em?: string | null
          id?: string
          iniciado_em?: string
          itens?: NonNullable<Json>
          resumo?: string | null
          rota?: string | null
          status?: string
          tipo_operacao?: string
          total_atualizados?: number
          total_criados?: number
          total_erros?: number
          total_ignorados?: number
          total_linhas?: number
          updated_at?: string
          usuario_email?: string | null
          usuario_id?: string | null
          usuario_nome?: string | null
        }
        Relationships: []
      }
      auditoria_tarefas: {
        Row: {
          acao: string
          campos_alterados: Json | null
          coordenacao_id: string | null
          created_at: string
          dados_entrada: Json | null
          dados_saida: Json | null
          erro_detalhes: Json | null
          erro_mensagem: string | null
          id: string
          ip_address: string | null
          origem: string | null
          processo_id: string | null
          sucesso: boolean
          tarefa_id: string | null
          tipo_item: string | null
          user_agent: string | null
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          campos_alterados?: Json | null
          coordenacao_id?: string | null
          created_at?: string
          dados_entrada?: Json | null
          dados_saida?: Json | null
          erro_detalhes?: Json | null
          erro_mensagem?: string | null
          id?: string
          ip_address?: string | null
          origem?: string | null
          processo_id?: string | null
          sucesso?: boolean
          tarefa_id?: string | null
          tipo_item?: string | null
          user_agent?: string | null
          usuario_id?: string | null
        }
        Update: {
          acao?: string
          campos_alterados?: Json | null
          coordenacao_id?: string | null
          created_at?: string
          dados_entrada?: Json | null
          dados_saida?: Json | null
          erro_detalhes?: Json | null
          erro_mensagem?: string | null
          id?: string
          ip_address?: string | null
          origem?: string | null
          processo_id?: string | null
          sucesso?: boolean
          tarefa_id?: string | null
          tipo_item?: string | null
          user_agent?: string | null
          usuario_id?: string | null
        }
        Relationships: []
      }
      backfill_jobs: {
        Row: {
          completed_at: string | null
          created_at: string
          criado_por: string
          data_fim: string
          data_inicio: string
          erro: string | null
          id: string
          logs: string[] | null
          monitoramento_id: string | null
          progresso: Json | null
          started_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          criado_por: string
          data_fim: string
          data_inicio: string
          erro?: string | null
          id?: string
          logs?: string[] | null
          monitoramento_id?: string | null
          progresso?: Json | null
          started_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          criado_por?: string
          data_fim?: string
          data_inicio?: string
          erro?: string | null
          id?: string
          logs?: string[] | null
          monitoramento_id?: string | null
          progresso?: Json | null
          started_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      backup_audiencia_ano_22027_20261203: {
        Row: {
          advogado: string | null
          alerta_enviado: boolean | null
          alerta_unidade: string | null
          alerta_valor: number | null
          cliente: string | null
          comarca: string | null
          conteudo_publicacao: string | null
          contexto: string | null
          coordenacao_id: string | null
          created_at: string | null
          criado_por: string | null
          data_audiencia: string | null
          dossie: string | null
          equipe: string | null
          forum: string | null
          funcao: string | null
          hora: string | null
          hora_brasilia: string | null
          hora_fim: string | null
          hora_local: string | null
          id: string | null
          local_audiencia: string | null
          modalidade: string | null
          monitoramento_id: string | null
          movimentacao_id: string | null
          nucleo_origem: string | null
          observacoes: string | null
          origem: string | null
          originada_de: string | null
          polo_ativo: string | null
          preposto: string | null
          processo_id: string | null
          processo_numero: string | null
          providencias_tomadas: string | null
          publicacao_id: string | null
          resumo_objeto: string | null
          sala_forum: string | null
          status: string | null
          tarefa_id: string | null
          terceirizado: string | null
          testemunhas: string | null
          tipo_audiencia: string | null
          titulo: string | null
          tratado_em: string | null
          tratado_por: string | null
          updated_at: string | null
          vara_camara: string | null
        }
        ComputedFields: never
        Insert: {
          advogado?: string | null
          alerta_enviado?: boolean | null
          alerta_unidade?: string | null
          alerta_valor?: number | null
          cliente?: string | null
          comarca?: string | null
          conteudo_publicacao?: string | null
          contexto?: string | null
          coordenacao_id?: string | null
          created_at?: string | null
          criado_por?: string | null
          data_audiencia?: string | null
          dossie?: string | null
          equipe?: string | null
          forum?: string | null
          funcao?: string | null
          hora?: string | null
          hora_brasilia?: string | null
          hora_fim?: string | null
          hora_local?: string | null
          id?: string | null
          local_audiencia?: string | null
          modalidade?: string | null
          monitoramento_id?: string | null
          movimentacao_id?: string | null
          nucleo_origem?: string | null
          observacoes?: string | null
          origem?: string | null
          originada_de?: string | null
          polo_ativo?: string | null
          preposto?: string | null
          processo_id?: string | null
          processo_numero?: string | null
          providencias_tomadas?: string | null
          publicacao_id?: string | null
          resumo_objeto?: string | null
          sala_forum?: string | null
          status?: string | null
          tarefa_id?: string | null
          terceirizado?: string | null
          testemunhas?: string | null
          tipo_audiencia?: string | null
          titulo?: string | null
          tratado_em?: string | null
          tratado_por?: string | null
          updated_at?: string | null
          vara_camara?: string | null
        }
        Update: {
          advogado?: string | null
          alerta_enviado?: boolean | null
          alerta_unidade?: string | null
          alerta_valor?: number | null
          cliente?: string | null
          comarca?: string | null
          conteudo_publicacao?: string | null
          contexto?: string | null
          coordenacao_id?: string | null
          created_at?: string | null
          criado_por?: string | null
          data_audiencia?: string | null
          dossie?: string | null
          equipe?: string | null
          forum?: string | null
          funcao?: string | null
          hora?: string | null
          hora_brasilia?: string | null
          hora_fim?: string | null
          hora_local?: string | null
          id?: string | null
          local_audiencia?: string | null
          modalidade?: string | null
          monitoramento_id?: string | null
          movimentacao_id?: string | null
          nucleo_origem?: string | null
          observacoes?: string | null
          origem?: string | null
          originada_de?: string | null
          polo_ativo?: string | null
          preposto?: string | null
          processo_id?: string | null
          processo_numero?: string | null
          providencias_tomadas?: string | null
          publicacao_id?: string | null
          resumo_objeto?: string | null
          sala_forum?: string | null
          status?: string | null
          tarefa_id?: string | null
          terceirizado?: string | null
          testemunhas?: string | null
          tipo_audiencia?: string | null
          titulo?: string | null
          tratado_em?: string | null
          tratado_por?: string | null
          updated_at?: string | null
          vara_camara?: string | null
        }
        Relationships: []
      }
      backup_buscas_djen_planilha_20261215: {
        Row: {
          busca_id: string | null
          criado_em: string
          numero: string
        }
        ComputedFields: never
        Insert: {
          busca_id?: string | null
          criado_em?: string
          numero: string
        }
        Update: {
          busca_id?: string | null
          criado_em?: string
          numero?: string
        }
        Relationships: []
      }
      backup_coord_gol_janaina_20261125: {
        Row: {
          created_at: string
          dados: NonNullable<Json>
          id: string
          processo_id: string | null
          tabela: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dados: NonNullable<Json>
          id?: string
          processo_id?: string | null
          tabela: string
        }
        Update: {
          created_at?: string
          dados?: NonNullable<Json>
          id?: string
          processo_id?: string | null
          tabela?: string
        }
        Relationships: []
      }
      backup_copias_antigas_dup_com_20261127: {
        Row: {
          autor_id: string | null
          conteudo: string | null
          created_at: string | null
          id: string | null
          is_cobranca: boolean | null
          mencionados: string[] | null
          tarefa_id: string | null
        }
        ComputedFields: never
        Insert: {
          autor_id?: string | null
          conteudo?: string | null
          created_at?: string | null
          id?: string | null
          is_cobranca?: boolean | null
          mencionados?: string[] | null
          tarefa_id?: string | null
        }
        Update: {
          autor_id?: string | null
          conteudo?: string | null
          created_at?: string | null
          id?: string | null
          is_cobranca?: boolean | null
          mencionados?: string[] | null
          tarefa_id?: string | null
        }
        Relationships: []
      }
      backup_copias_antigas_dup_env_20261127: {
        Row: {
          created_at: string | null
          id: string | null
          tarefa_id: string | null
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string | null
          tarefa_id?: string | null
          usuario_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string | null
          tarefa_id?: string | null
          usuario_id?: string | null
        }
        Relationships: []
      }
      backup_copias_antigas_dup_mig_20261127: {
        Row: {
          chave_externa: string | null
          created_at: string | null
          dados: Json | null
          id: string | null
          migracao_id: string | null
          motivo: string | null
          registro_id: string | null
          status: string | null
          tipo: string | null
        }
        ComputedFields: never
        Insert: {
          chave_externa?: string | null
          created_at?: string | null
          dados?: Json | null
          id?: string | null
          migracao_id?: string | null
          motivo?: string | null
          registro_id?: string | null
          status?: string | null
          tipo?: string | null
        }
        Update: {
          chave_externa?: string | null
          created_at?: string | null
          dados?: Json | null
          id?: string | null
          migracao_id?: string | null
          motivo?: string | null
          registro_id?: string | null
          status?: string | null
          tipo?: string | null
        }
        Relationships: []
      }
      backup_copias_antigas_dup_resp_20261127: {
        Row: {
          created_at: string | null
          id: string | null
          tarefa_id: string | null
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string | null
          tarefa_id?: string | null
          usuario_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string | null
          tarefa_id?: string | null
          usuario_id?: string | null
        }
        Relationships: []
      }
      backup_copias_antigas_duplicadas_20261127: {
        Row: {
          alerta_dias: number | null
          alerta_unidade: string | null
          carga_origem: string | null
          concluido_por_nome: string | null
          coordenacao_id: string | null
          copia_25_11_id: string | null
          created_at: string | null
          criado_por: string | null
          criado_por_nome: string | null
          data_base: string | null
          data_criacao_projuris: string | null
          data_cumprimento: string | null
          data_fatal: string | null
          data_prevista: string | null
          data_vencimento: string | null
          descricao: string | null
          descricao_ultimo_andamento: string | null
          envolvimento_clientes: string | null
          envolvimento_contrarios: string | null
          grupos_trabalho: string | null
          hora_conclusao: string | null
          hora_criacao: string | null
          hora_fatal: string | null
          hora_prevista: string | null
          id: string | null
          identificador_modulo: string | null
          identificador_projuris: string | null
          identificador_timesheet: string | null
          instancia: string | null
          link_local: string | null
          marcadores: string | null
          marcadores_vinculo: string | null
          modelo_tarefa_id: string | null
          modulo: string | null
          observacoes: string | null
          orgao: string | null
          orgao_julgador: string | null
          origem: string | null
          outras_partes: string | null
          partes_ativas: string | null
          partes_passivas: string | null
          prazo_dias: number | null
          prazo_unidade: string | null
          prioridade: Database["public"]["Enums"]["prioridade_tarefa"] | null
          processo_id: string | null
          quadro_kanban: string | null
          recorrencia_fim: string | null
          recorrencia_intervalo: number | null
          recorrencia_rrule: string | null
          recorrencia_tipo: string | null
          recorrente: boolean | null
          responsavel_id: string | null
          situacao_processo: string | null
          status: Database["public"]["Enums"]["status_tarefa"] | null
          tipo_registro: string | null
          tipo_tarefa: string | null
          titulo: string | null
          total_horas_timesheet: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          alerta_dias?: number | null
          alerta_unidade?: string | null
          carga_origem?: string | null
          concluido_por_nome?: string | null
          coordenacao_id?: string | null
          copia_25_11_id?: string | null
          created_at?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          data_base?: string | null
          data_criacao_projuris?: string | null
          data_cumprimento?: string | null
          data_fatal?: string | null
          data_prevista?: string | null
          data_vencimento?: string | null
          descricao?: string | null
          descricao_ultimo_andamento?: string | null
          envolvimento_clientes?: string | null
          envolvimento_contrarios?: string | null
          grupos_trabalho?: string | null
          hora_conclusao?: string | null
          hora_criacao?: string | null
          hora_fatal?: string | null
          hora_prevista?: string | null
          id?: string | null
          identificador_modulo?: string | null
          identificador_projuris?: string | null
          identificador_timesheet?: string | null
          instancia?: string | null
          link_local?: string | null
          marcadores?: string | null
          marcadores_vinculo?: string | null
          modelo_tarefa_id?: string | null
          modulo?: string | null
          observacoes?: string | null
          orgao?: string | null
          orgao_julgador?: string | null
          origem?: string | null
          outras_partes?: string | null
          partes_ativas?: string | null
          partes_passivas?: string | null
          prazo_dias?: number | null
          prazo_unidade?: string | null
          prioridade?: Database["public"]["Enums"]["prioridade_tarefa"] | null
          processo_id?: string | null
          quadro_kanban?: string | null
          recorrencia_fim?: string | null
          recorrencia_intervalo?: number | null
          recorrencia_rrule?: string | null
          recorrencia_tipo?: string | null
          recorrente?: boolean | null
          responsavel_id?: string | null
          situacao_processo?: string | null
          status?: Database["public"]["Enums"]["status_tarefa"] | null
          tipo_registro?: string | null
          tipo_tarefa?: string | null
          titulo?: string | null
          total_horas_timesheet?: string | null
          updated_at?: string | null
        }
        Update: {
          alerta_dias?: number | null
          alerta_unidade?: string | null
          carga_origem?: string | null
          concluido_por_nome?: string | null
          coordenacao_id?: string | null
          copia_25_11_id?: string | null
          created_at?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          data_base?: string | null
          data_criacao_projuris?: string | null
          data_cumprimento?: string | null
          data_fatal?: string | null
          data_prevista?: string | null
          data_vencimento?: string | null
          descricao?: string | null
          descricao_ultimo_andamento?: string | null
          envolvimento_clientes?: string | null
          envolvimento_contrarios?: string | null
          grupos_trabalho?: string | null
          hora_conclusao?: string | null
          hora_criacao?: string | null
          hora_fatal?: string | null
          hora_prevista?: string | null
          id?: string | null
          identificador_modulo?: string | null
          identificador_projuris?: string | null
          identificador_timesheet?: string | null
          instancia?: string | null
          link_local?: string | null
          marcadores?: string | null
          marcadores_vinculo?: string | null
          modelo_tarefa_id?: string | null
          modulo?: string | null
          observacoes?: string | null
          orgao?: string | null
          orgao_julgador?: string | null
          origem?: string | null
          outras_partes?: string | null
          partes_ativas?: string | null
          partes_passivas?: string | null
          prazo_dias?: number | null
          prazo_unidade?: string | null
          prioridade?: Database["public"]["Enums"]["prioridade_tarefa"] | null
          processo_id?: string | null
          quadro_kanban?: string | null
          recorrencia_fim?: string | null
          recorrencia_intervalo?: number | null
          recorrencia_rrule?: string | null
          recorrencia_tipo?: string | null
          recorrente?: boolean | null
          responsavel_id?: string | null
          situacao_processo?: string | null
          status?: Database["public"]["Enums"]["status_tarefa"] | null
          tipo_registro?: string | null
          tipo_tarefa?: string | null
          titulo?: string | null
          total_horas_timesheet?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      backup_dejt_jomaga_taca_20261207: {
        Row: {
          id: string
          lida: boolean | null
          status: Database["public"]["Enums"]["djen_status"] | null
        }
        ComputedFields: never
        Insert: {
          id: string
          lida?: boolean | null
          status?: Database["public"]["Enums"]["djen_status"] | null
        }
        Update: {
          id?: string
          lida?: boolean | null
          status?: Database["public"]["Enums"]["djen_status"] | null
        }
        Relationships: []
      }
      backup_djen_leituras_isabela_20261202_disp26: {
        Row: {
          id: string | null
          lida_em: string | null
          publicacao_id: string | null
          tabela_origem: string | null
          usuario_id: string | null
          usuario_nome: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string | null
          lida_em?: string | null
          publicacao_id?: string | null
          tabela_origem?: string | null
          usuario_id?: string | null
          usuario_nome?: string | null
        }
        Update: {
          id?: string | null
          lida_em?: string | null
          publicacao_id?: string | null
          tabela_origem?: string | null
          usuario_id?: string | null
          usuario_nome?: string | null
        }
        Relationships: []
      }
      backup_estephany_audiencias_20261123: {
        Row: {
          created_at: string
          id: string
          linha: NonNullable<Json>
          origem: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          linha: NonNullable<Json>
          origem: string
        }
        Update: {
          created_at?: string
          id?: string
          linha?: NonNullable<Json>
          origem?: string
        }
        Relationships: []
      }
      backup_etiqueta_acao1968_20261210: {
        Row: {
          created_at: string | null
          created_by: string | null
          entidade: string | null
          entidade_id: string | null
          etiqueta_id: string | null
          feito_em: string | null
          id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          entidade?: string | null
          entidade_id?: string | null
          etiqueta_id?: string | null
          feito_em?: string | null
          id?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          entidade?: string | null
          entidade_id?: string | null
          etiqueta_id?: string | null
          feito_em?: string | null
          id?: string | null
        }
        Relationships: []
      }
      backup_etiqueta_caso_impactante_20261203: {
        Row: {
          ativo: boolean | null
          cliente_id: string | null
          coordenacao_id: string | null
          cor: string | null
          created_at: string | null
          created_by: string | null
          id: string | null
          modulos: string[] | null
          nome: string | null
          ordem: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          cliente_id?: string | null
          coordenacao_id?: string | null
          cor?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string | null
          modulos?: string[] | null
          nome?: string | null
          ordem?: number | null
          updated_at?: string | null
        }
        Update: {
          ativo?: boolean | null
          cliente_id?: string | null
          coordenacao_id?: string | null
          cor?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string | null
          modulos?: string[] | null
          nome?: string | null
          ordem?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      backup_etiqueta_caso_impactante_itens_20261203: {
        Row: {
          created_at: string | null
          created_by: string | null
          entidade: string | null
          entidade_id: string | null
          etiqueta_id: string | null
          id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          entidade?: string | null
          entidade_id?: string | null
          etiqueta_id?: string | null
          id?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          entidade?: string | null
          entidade_id?: string | null
          etiqueta_id?: string | null
          id?: string | null
        }
        Relationships: []
      }
      backup_isabela_santander_civel_20261209: {
        Row: {
          ativo: boolean | null
          coordenacao_id: string | null
          created_at: string | null
          id: string | null
          papel: string | null
          processo_id: string | null
          updated_at: string | null
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          coordenacao_id?: string | null
          created_at?: string | null
          id?: string | null
          papel?: string | null
          processo_id?: string | null
          updated_at?: string | null
          usuario_id?: string | null
        }
        Update: {
          ativo?: boolean | null
          coordenacao_id?: string | null
          created_at?: string | null
          id?: string | null
          papel?: string | null
          processo_id?: string | null
          updated_at?: string | null
          usuario_id?: string | null
        }
        Relationships: []
      }
      backup_juntei_procuracao_renata_20261202: {
        Row: {
          backup_em: string | null
          data_vencimento: string | null
          id: string | null
          status: Database["public"]["Enums"]["status_tarefa"] | null
          titulo: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          backup_em?: string | null
          data_vencimento?: string | null
          id?: string | null
          status?: Database["public"]["Enums"]["status_tarefa"] | null
          titulo?: string | null
          updated_at?: string | null
        }
        Update: {
          backup_em?: string | null
          data_vencimento?: string | null
          id?: string | null
          status?: Database["public"]["Enums"]["status_tarefa"] | null
          titulo?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      backup_leitura_djen_santander_civel_20261125: {
        Row: {
          id: string | null
          lida: boolean | null
        }
        ComputedFields: never
        Insert: {
          id?: string | null
          lida?: boolean | null
        }
        Update: {
          id?: string | null
          lida?: boolean | null
        }
        Relationships: []
      }
      backup_merge_coord_renata: {
        Row: {
          acao: string
          created_at: string
          id: number
          registro: NonNullable<Json>
          tabela: string
        }
        ComputedFields: never
        Insert: {
          acao: string
          created_at?: string
          id?: number
          registro: NonNullable<Json>
          tabela: string
        }
        Update: {
          acao?: string
          created_at?: string
          id?: number
          registro?: NonNullable<Json>
          tabela?: string
        }
        Relationships: []
      }
      backup_migracao_janaina_gol_20261209: {
        Row: {
          coluna: string | null
          criado_em: string | null
          dados: Json | null
          registro_id: string | null
          tabela: string | null
          valor_antigo: string | null
        }
        ComputedFields: never
        Insert: {
          coluna?: string | null
          criado_em?: string | null
          dados?: Json | null
          registro_id?: string | null
          tabela?: string | null
          valor_antigo?: string | null
        }
        Update: {
          coluna?: string | null
          criado_em?: string | null
          dados?: Json | null
          registro_id?: string | null
          tabela?: string | null
          valor_antigo?: string | null
        }
        Relationships: []
      }
      backup_migracoes_projuris_anexos_20261125: {
        Row: {
          chave_externa: string | null
          created_at: string | null
          dados: Json | null
          id: string | null
          migracao_id: string | null
          motivo: string | null
          registro_id: string | null
          status: string | null
          tipo: string | null
        }
        ComputedFields: never
        Insert: {
          chave_externa?: string | null
          created_at?: string | null
          dados?: Json | null
          id?: string | null
          migracao_id?: string | null
          motivo?: string | null
          registro_id?: string | null
          status?: string | null
          tipo?: string | null
        }
        Update: {
          chave_externa?: string | null
          created_at?: string | null
          dados?: Json | null
          id?: string | null
          migracao_id?: string | null
          motivo?: string | null
          registro_id?: string | null
          status?: string | null
          tipo?: string | null
        }
        Relationships: []
      }
      backup_migracoes_projuris_itens_orfaos_20261125: {
        Row: {
          chave_externa: string | null
          created_at: string | null
          dados: Json | null
          id: string | null
          migracao_id: string | null
          motivo: string | null
          registro_id: string | null
          status: string | null
          tipo: string | null
        }
        ComputedFields: never
        Insert: {
          chave_externa?: string | null
          created_at?: string | null
          dados?: Json | null
          id?: string | null
          migracao_id?: string | null
          motivo?: string | null
          registro_id?: string | null
          status?: string | null
          tipo?: string | null
        }
        Update: {
          chave_externa?: string | null
          created_at?: string | null
          dados?: Json | null
          id?: string | null
          migracao_id?: string | null
          motivo?: string | null
          registro_id?: string | null
          status?: string | null
          tipo?: string | null
        }
        Relationships: []
      }
      backup_modelo_defesa_ficta_20261210: {
        Row: {
          id: string | null
          modelo_tarefa_id: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string | null
          modelo_tarefa_id?: string | null
        }
        Update: {
          id?: string | null
          modelo_tarefa_id?: string | null
        }
        Relationships: []
      }
      backup_obs_copias_mantidas_20261127: {
        Row: {
          coordenacao_id: string | null
          copia_nova_id: string | null
          id: string | null
          observacoes: string | null
          titulo_novo: string | null
          vencimento_novo: string | null
        }
        ComputedFields: never
        Insert: {
          coordenacao_id?: string | null
          copia_nova_id?: string | null
          id?: string | null
          observacoes?: string | null
          titulo_novo?: string | null
          vencimento_novo?: string | null
        }
        Update: {
          coordenacao_id?: string | null
          copia_nova_id?: string | null
          id?: string | null
          observacoes?: string | null
          titulo_novo?: string | null
          vencimento_novo?: string | null
        }
        Relationships: []
      }
      backup_planilha_equipe_djen_20261209: {
        Row: {
          aba_planilha: string | null
          id: string | null
          planilha_equipe: string | null
        }
        ComputedFields: never
        Insert: {
          aba_planilha?: string | null
          id?: string | null
          planilha_equipe?: string | null
        }
        Update: {
          aba_planilha?: string | null
          id?: string | null
          planilha_equipe?: string | null
        }
        Relationships: []
      }
      backup_projuris_civel_0111_1311_com: {
        Row: {
          autor_id: string | null
          conteudo: string | null
          created_at: string | null
          id: string | null
          is_cobranca: boolean | null
          mencionados: string[] | null
          tarefa_id: string | null
        }
        ComputedFields: never
        Insert: {
          autor_id?: string | null
          conteudo?: string | null
          created_at?: string | null
          id?: string | null
          is_cobranca?: boolean | null
          mencionados?: string[] | null
          tarefa_id?: string | null
        }
        Update: {
          autor_id?: string | null
          conteudo?: string | null
          created_at?: string | null
          id?: string | null
          is_cobranca?: boolean | null
          mencionados?: string[] | null
          tarefa_id?: string | null
        }
        Relationships: []
      }
      backup_projuris_civel_0111_1311_resp: {
        Row: {
          created_at: string | null
          id: string | null
          tarefa_id: string | null
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string | null
          tarefa_id?: string | null
          usuario_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string | null
          tarefa_id?: string | null
          usuario_id?: string | null
        }
        Relationships: []
      }
      backup_projuris_civel_0111_1311_tarefas: {
        Row: {
          alerta_dias: number | null
          alerta_unidade: string | null
          concluido_por_nome: string | null
          coordenacao_id: string | null
          created_at: string | null
          criado_por: string | null
          criado_por_nome: string | null
          data_base: string | null
          data_criacao_projuris: string | null
          data_cumprimento: string | null
          data_fatal: string | null
          data_prevista: string | null
          data_vencimento: string | null
          descricao: string | null
          descricao_ultimo_andamento: string | null
          envolvimento_clientes: string | null
          envolvimento_contrarios: string | null
          grupos_trabalho: string | null
          hora_conclusao: string | null
          hora_criacao: string | null
          hora_fatal: string | null
          hora_prevista: string | null
          id: string | null
          identificador_modulo: string | null
          identificador_projuris: string | null
          identificador_timesheet: string | null
          instancia: string | null
          link_local: string | null
          marcadores: string | null
          marcadores_vinculo: string | null
          modelo_tarefa_id: string | null
          modulo: string | null
          observacoes: string | null
          orgao: string | null
          orgao_julgador: string | null
          origem: string | null
          outras_partes: string | null
          partes_ativas: string | null
          partes_passivas: string | null
          prazo_dias: number | null
          prazo_unidade: string | null
          prioridade: Database["public"]["Enums"]["prioridade_tarefa"] | null
          processo_id: string | null
          quadro_kanban: string | null
          recorrencia_fim: string | null
          recorrencia_intervalo: number | null
          recorrencia_rrule: string | null
          recorrencia_tipo: string | null
          recorrente: boolean | null
          responsavel_id: string | null
          situacao_processo: string | null
          status: Database["public"]["Enums"]["status_tarefa"] | null
          tipo_registro: string | null
          tipo_tarefa: string | null
          titulo: string | null
          total_horas_timesheet: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          alerta_dias?: number | null
          alerta_unidade?: string | null
          concluido_por_nome?: string | null
          coordenacao_id?: string | null
          created_at?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          data_base?: string | null
          data_criacao_projuris?: string | null
          data_cumprimento?: string | null
          data_fatal?: string | null
          data_prevista?: string | null
          data_vencimento?: string | null
          descricao?: string | null
          descricao_ultimo_andamento?: string | null
          envolvimento_clientes?: string | null
          envolvimento_contrarios?: string | null
          grupos_trabalho?: string | null
          hora_conclusao?: string | null
          hora_criacao?: string | null
          hora_fatal?: string | null
          hora_prevista?: string | null
          id?: string | null
          identificador_modulo?: string | null
          identificador_projuris?: string | null
          identificador_timesheet?: string | null
          instancia?: string | null
          link_local?: string | null
          marcadores?: string | null
          marcadores_vinculo?: string | null
          modelo_tarefa_id?: string | null
          modulo?: string | null
          observacoes?: string | null
          orgao?: string | null
          orgao_julgador?: string | null
          origem?: string | null
          outras_partes?: string | null
          partes_ativas?: string | null
          partes_passivas?: string | null
          prazo_dias?: number | null
          prazo_unidade?: string | null
          prioridade?: Database["public"]["Enums"]["prioridade_tarefa"] | null
          processo_id?: string | null
          quadro_kanban?: string | null
          recorrencia_fim?: string | null
          recorrencia_intervalo?: number | null
          recorrencia_rrule?: string | null
          recorrencia_tipo?: string | null
          recorrente?: boolean | null
          responsavel_id?: string | null
          situacao_processo?: string | null
          status?: Database["public"]["Enums"]["status_tarefa"] | null
          tipo_registro?: string | null
          tipo_tarefa?: string | null
          titulo?: string | null
          total_horas_timesheet?: string | null
          updated_at?: string | null
        }
        Update: {
          alerta_dias?: number | null
          alerta_unidade?: string | null
          concluido_por_nome?: string | null
          coordenacao_id?: string | null
          created_at?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          data_base?: string | null
          data_criacao_projuris?: string | null
          data_cumprimento?: string | null
          data_fatal?: string | null
          data_prevista?: string | null
          data_vencimento?: string | null
          descricao?: string | null
          descricao_ultimo_andamento?: string | null
          envolvimento_clientes?: string | null
          envolvimento_contrarios?: string | null
          grupos_trabalho?: string | null
          hora_conclusao?: string | null
          hora_criacao?: string | null
          hora_fatal?: string | null
          hora_prevista?: string | null
          id?: string | null
          identificador_modulo?: string | null
          identificador_projuris?: string | null
          identificador_timesheet?: string | null
          instancia?: string | null
          link_local?: string | null
          marcadores?: string | null
          marcadores_vinculo?: string | null
          modelo_tarefa_id?: string | null
          modulo?: string | null
          observacoes?: string | null
          orgao?: string | null
          orgao_julgador?: string | null
          origem?: string | null
          outras_partes?: string | null
          partes_ativas?: string | null
          partes_passivas?: string | null
          prazo_dias?: number | null
          prazo_unidade?: string | null
          prioridade?: Database["public"]["Enums"]["prioridade_tarefa"] | null
          processo_id?: string | null
          quadro_kanban?: string | null
          recorrencia_fim?: string | null
          recorrencia_intervalo?: number | null
          recorrencia_rrule?: string | null
          recorrencia_tipo?: string | null
          recorrente?: boolean | null
          responsavel_id?: string | null
          situacao_processo?: string | null
          status?: Database["public"]["Enums"]["status_tarefa"] | null
          tipo_registro?: string | null
          tipo_tarefa?: string | null
          titulo?: string | null
          total_horas_timesheet?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      backup_projuris_civel_compromissos_20261202: {
        Row: {
          alerta_dias: number | null
          alerta_unidade: string | null
          concluido_por_nome: string | null
          coordenacao_id: string | null
          created_at: string | null
          criado_por: string | null
          criado_por_nome: string | null
          data_base: string | null
          data_criacao_projuris: string | null
          data_cumprimento: string | null
          data_fatal: string | null
          data_prevista: string | null
          data_vencimento: string | null
          descricao: string | null
          descricao_ultimo_andamento: string | null
          envolvimento_clientes: string | null
          envolvimento_contrarios: string | null
          grupos_trabalho: string | null
          hora_conclusao: string | null
          hora_criacao: string | null
          hora_fatal: string | null
          hora_prevista: string | null
          id: string | null
          identificador_modulo: string | null
          identificador_projuris: string | null
          identificador_timesheet: string | null
          instancia: string | null
          link_local: string | null
          marcadores: string | null
          marcadores_vinculo: string | null
          modelo_tarefa_id: string | null
          modulo: string | null
          observacoes: string | null
          orgao: string | null
          orgao_julgador: string | null
          origem: string | null
          outras_partes: string | null
          partes_ativas: string | null
          partes_passivas: string | null
          prazo_dias: number | null
          prazo_unidade: string | null
          prioridade: Database["public"]["Enums"]["prioridade_tarefa"] | null
          processo_id: string | null
          quadro_kanban: string | null
          recorrencia_fim: string | null
          recorrencia_intervalo: number | null
          recorrencia_rrule: string | null
          recorrencia_tipo: string | null
          recorrente: boolean | null
          responsavel_id: string | null
          situacao_processo: string | null
          status: Database["public"]["Enums"]["status_tarefa"] | null
          tipo_registro: string | null
          tipo_tarefa: string | null
          titulo: string | null
          total_horas_timesheet: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          alerta_dias?: number | null
          alerta_unidade?: string | null
          concluido_por_nome?: string | null
          coordenacao_id?: string | null
          created_at?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          data_base?: string | null
          data_criacao_projuris?: string | null
          data_cumprimento?: string | null
          data_fatal?: string | null
          data_prevista?: string | null
          data_vencimento?: string | null
          descricao?: string | null
          descricao_ultimo_andamento?: string | null
          envolvimento_clientes?: string | null
          envolvimento_contrarios?: string | null
          grupos_trabalho?: string | null
          hora_conclusao?: string | null
          hora_criacao?: string | null
          hora_fatal?: string | null
          hora_prevista?: string | null
          id?: string | null
          identificador_modulo?: string | null
          identificador_projuris?: string | null
          identificador_timesheet?: string | null
          instancia?: string | null
          link_local?: string | null
          marcadores?: string | null
          marcadores_vinculo?: string | null
          modelo_tarefa_id?: string | null
          modulo?: string | null
          observacoes?: string | null
          orgao?: string | null
          orgao_julgador?: string | null
          origem?: string | null
          outras_partes?: string | null
          partes_ativas?: string | null
          partes_passivas?: string | null
          prazo_dias?: number | null
          prazo_unidade?: string | null
          prioridade?: Database["public"]["Enums"]["prioridade_tarefa"] | null
          processo_id?: string | null
          quadro_kanban?: string | null
          recorrencia_fim?: string | null
          recorrencia_intervalo?: number | null
          recorrencia_rrule?: string | null
          recorrencia_tipo?: string | null
          recorrente?: boolean | null
          responsavel_id?: string | null
          situacao_processo?: string | null
          status?: Database["public"]["Enums"]["status_tarefa"] | null
          tipo_registro?: string | null
          tipo_tarefa?: string | null
          titulo?: string | null
          total_horas_timesheet?: string | null
          updated_at?: string | null
        }
        Update: {
          alerta_dias?: number | null
          alerta_unidade?: string | null
          concluido_por_nome?: string | null
          coordenacao_id?: string | null
          created_at?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          data_base?: string | null
          data_criacao_projuris?: string | null
          data_cumprimento?: string | null
          data_fatal?: string | null
          data_prevista?: string | null
          data_vencimento?: string | null
          descricao?: string | null
          descricao_ultimo_andamento?: string | null
          envolvimento_clientes?: string | null
          envolvimento_contrarios?: string | null
          grupos_trabalho?: string | null
          hora_conclusao?: string | null
          hora_criacao?: string | null
          hora_fatal?: string | null
          hora_prevista?: string | null
          id?: string | null
          identificador_modulo?: string | null
          identificador_projuris?: string | null
          identificador_timesheet?: string | null
          instancia?: string | null
          link_local?: string | null
          marcadores?: string | null
          marcadores_vinculo?: string | null
          modelo_tarefa_id?: string | null
          modulo?: string | null
          observacoes?: string | null
          orgao?: string | null
          orgao_julgador?: string | null
          origem?: string | null
          outras_partes?: string | null
          partes_ativas?: string | null
          partes_passivas?: string | null
          prazo_dias?: number | null
          prazo_unidade?: string | null
          prioridade?: Database["public"]["Enums"]["prioridade_tarefa"] | null
          processo_id?: string | null
          quadro_kanban?: string | null
          recorrencia_fim?: string | null
          recorrencia_intervalo?: number | null
          recorrencia_rrule?: string | null
          recorrencia_tipo?: string | null
          recorrente?: boolean | null
          responsavel_id?: string | null
          situacao_processo?: string | null
          status?: Database["public"]["Enums"]["status_tarefa"] | null
          tipo_registro?: string | null
          tipo_tarefa?: string | null
          titulo?: string | null
          total_horas_timesheet?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      backup_pub_pautas_tst_20261209: {
        Row: {
          copiado_em: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          copiado_em?: string | null
          id: string
        }
        Update: {
          copiado_em?: string | null
          id?: string
        }
        Relationships: []
      }
      backup_reativacao_isabela_20261211: {
        Row: {
          aplicado: boolean | null
          encontradas: number | null
          fat: string | null
          fatal_antes: string | null
          lim: string | null
          prev: string | null
          prevista_antes: string | null
          processo: string | null
          status_antes: string | null
          tar: string | null
          tarefa_id: string | null
          vencimento_antes: string | null
        }
        ComputedFields: never
        Insert: {
          aplicado?: boolean | null
          encontradas?: number | null
          fat?: string | null
          fatal_antes?: string | null
          lim?: string | null
          prev?: string | null
          prevista_antes?: string | null
          processo?: string | null
          status_antes?: string | null
          tar?: string | null
          tarefa_id?: string | null
          vencimento_antes?: string | null
        }
        Update: {
          aplicado?: boolean | null
          encontradas?: number | null
          fat?: string | null
          fatal_antes?: string | null
          lim?: string | null
          prev?: string | null
          prevista_antes?: string | null
          processo?: string | null
          status_antes?: string | null
          tar?: string | null
          tarefa_id?: string | null
          vencimento_antes?: string | null
        }
        Relationships: []
      }
      backup_responsaveis_admin_pc_20261124: {
        Row: {
          ativo: boolean | null
          coordenacao_id: string | null
          created_at: string | null
          id: string | null
          papel: string | null
          processo_id: string | null
          updated_at: string | null
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          coordenacao_id?: string | null
          created_at?: string | null
          id?: string | null
          papel?: string | null
          processo_id?: string | null
          updated_at?: string | null
          usuario_id?: string | null
        }
        Update: {
          ativo?: boolean | null
          coordenacao_id?: string | null
          created_at?: string | null
          id?: string | null
          papel?: string | null
          processo_id?: string | null
          updated_at?: string | null
          usuario_id?: string | null
        }
        Relationships: []
      }
      backup_responsaveis_devolvidos_20261118: {
        Row: {
          created_at: string | null
          id: string | null
          papel: string | null
          tarefa_id: string | null
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string | null
          papel?: string | null
          tarefa_id?: string | null
          usuario_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string | null
          papel?: string | null
          tarefa_id?: string | null
          usuario_id?: string | null
        }
        Relationships: []
      }
      backup_status_tarefas_projuris_20261125: {
        Row: {
          chave: string | null
          data_cumprimento: string | null
          id: string | null
          status: Database["public"]["Enums"]["status_tarefa"] | null
        }
        ComputedFields: never
        Insert: {
          chave?: string | null
          data_cumprimento?: string | null
          id?: string | null
          status?: Database["public"]["Enums"]["status_tarefa"] | null
        }
        Update: {
          chave?: string | null
          data_cumprimento?: string | null
          id?: string | null
          status?: Database["public"]["Enums"]["status_tarefa"] | null
        }
        Relationships: []
      }
      backup_substituidos_20261201: {
        Row: {
          processo_coletivo_origem: string | null
          processo_id: string
          salvo_em: string | null
          substituido_nome: string | null
        }
        ComputedFields: never
        Insert: {
          processo_coletivo_origem?: string | null
          processo_id: string
          salvo_em?: string | null
          substituido_nome?: string | null
        }
        Update: {
          processo_coletivo_origem?: string | null
          processo_id?: string
          salvo_em?: string | null
          substituido_nome?: string | null
        }
        Relationships: []
      }
      backup_tarefas_sem_processo_20261125: {
        Row: {
          chave_externa: string | null
          coordenacao_id: string | null
          id: string | null
          observacoes: string | null
          processo_id: string | null
        }
        ComputedFields: never
        Insert: {
          chave_externa?: string | null
          coordenacao_id?: string | null
          id?: string | null
          observacoes?: string | null
          processo_id?: string | null
        }
        Update: {
          chave_externa?: string | null
          coordenacao_id?: string | null
          id?: string | null
          observacoes?: string | null
          processo_id?: string | null
        }
        Relationships: []
      }
      backup_tipo_compromissos_civel_20261202: {
        Row: {
          backup_em: string | null
          id: string | null
          identificador_projuris: string | null
          tipo_registro: string | null
          tipo_tarefa: string | null
        }
        ComputedFields: never
        Insert: {
          backup_em?: string | null
          id?: string | null
          identificador_projuris?: string | null
          tipo_registro?: string | null
          tipo_tarefa?: string | null
        }
        Update: {
          backup_em?: string | null
          id?: string | null
          identificador_projuris?: string | null
          tipo_registro?: string | null
          tipo_tarefa?: string | null
        }
        Relationships: []
      }
      backup_unificacao_clientes_20261209: {
        Row: {
          feito_em: string | null
          linha: Json | null
          tabela: string | null
        }
        ComputedFields: never
        Insert: {
          feito_em?: string | null
          linha?: Json | null
          tabela?: string | null
        }
        Update: {
          feito_em?: string | null
          linha?: Json | null
          tabela?: string | null
        }
        Relationships: []
      }
      backup_vinculo_isabela_adm_20261217: {
        Row: {
          copiado_em: string
          data_vencimento: string | null
          processo_id_anterior: string | null
          status: string | null
          tarefa_id: string
          titulo: string | null
        }
        ComputedFields: never
        Insert: {
          copiado_em?: string
          data_vencimento?: string | null
          processo_id_anterior?: string | null
          status?: string | null
          tarefa_id: string
          titulo?: string | null
        }
        Update: {
          copiado_em?: string
          data_vencimento?: string | null
          processo_id_anterior?: string | null
          status?: string | null
          tarefa_id?: string
          titulo?: string | null
        }
        Relationships: []
      }
      backup_vinculo_processo_numero_20261208: {
        Row: {
          criado_em: string
          processo_id_antigo: string | null
          processo_id_novo: string | null
          registro_id: string
          tabela: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          processo_id_antigo?: string | null
          processo_id_novo?: string | null
          registro_id: string
          tabela: string
        }
        Update: {
          criado_em?: string
          processo_id_antigo?: string | null
          processo_id_novo?: string | null
          registro_id?: string
          tabela?: string
        }
        Relationships: []
      }
      backup_vinculo_tarefas_obs_20261208: {
        Row: {
          feito_em: string | null
          processo_id_novo: string | null
          tarefa_id: string | null
        }
        ComputedFields: never
        Insert: {
          feito_em?: string | null
          processo_id_novo?: string | null
          tarefa_id?: string | null
        }
        Update: {
          feito_em?: string | null
          processo_id_novo?: string | null
          tarefa_id?: string | null
        }
        Relationships: []
      }
      baixar_autos_jobs: {
        Row: {
          created_at: string
          documentos_baixados: number | null
          documentos_erro: number | null
          documentos_existentes: number | null
          documentos_total: number | null
          erro: string | null
          etapa: string
          id: string
          mensagem: string | null
          processo_id: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          documentos_baixados?: number | null
          documentos_erro?: number | null
          documentos_existentes?: number | null
          documentos_total?: number | null
          erro?: string | null
          etapa?: string
          id?: string
          mensagem?: string | null
          processo_id: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          documentos_baixados?: number | null
          documentos_erro?: number | null
          documentos_existentes?: number | null
          documentos_total?: number | null
          erro?: string | null
          etapa?: string
          id?: string
          mensagem?: string | null
          processo_id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "baixar_autos_jobs_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
        ]
      }
      bkp_tarefas_pos_corte_20261125: {
        Row: {
          alerta_dias: number | null
          alerta_unidade: string | null
          concluido_por_nome: string | null
          coordenacao_id: string | null
          created_at: string | null
          criado_por: string | null
          criado_por_nome: string | null
          data_base: string | null
          data_criacao_projuris: string | null
          data_cumprimento: string | null
          data_fatal: string | null
          data_prevista: string | null
          data_vencimento: string | null
          descricao: string | null
          descricao_ultimo_andamento: string | null
          envolvimento_clientes: string | null
          envolvimento_contrarios: string | null
          grupos_trabalho: string | null
          hora_conclusao: string | null
          hora_criacao: string | null
          hora_fatal: string | null
          hora_prevista: string | null
          id: string | null
          identificador_modulo: string | null
          identificador_projuris: string | null
          identificador_timesheet: string | null
          instancia: string | null
          link_local: string | null
          marcadores: string | null
          marcadores_vinculo: string | null
          modelo_tarefa_id: string | null
          modulo: string | null
          observacoes: string | null
          orgao: string | null
          orgao_julgador: string | null
          origem: string | null
          outras_partes: string | null
          partes_ativas: string | null
          partes_passivas: string | null
          prazo_dias: number | null
          prazo_unidade: string | null
          prioridade: Database["public"]["Enums"]["prioridade_tarefa"] | null
          processo_id: string | null
          quadro_kanban: string | null
          recorrencia_fim: string | null
          recorrencia_intervalo: number | null
          recorrencia_rrule: string | null
          recorrencia_tipo: string | null
          recorrente: boolean | null
          responsavel_id: string | null
          situacao_processo: string | null
          status: Database["public"]["Enums"]["status_tarefa"] | null
          tipo_registro: string | null
          tipo_tarefa: string | null
          titulo: string | null
          total_horas_timesheet: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          alerta_dias?: number | null
          alerta_unidade?: string | null
          concluido_por_nome?: string | null
          coordenacao_id?: string | null
          created_at?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          data_base?: string | null
          data_criacao_projuris?: string | null
          data_cumprimento?: string | null
          data_fatal?: string | null
          data_prevista?: string | null
          data_vencimento?: string | null
          descricao?: string | null
          descricao_ultimo_andamento?: string | null
          envolvimento_clientes?: string | null
          envolvimento_contrarios?: string | null
          grupos_trabalho?: string | null
          hora_conclusao?: string | null
          hora_criacao?: string | null
          hora_fatal?: string | null
          hora_prevista?: string | null
          id?: string | null
          identificador_modulo?: string | null
          identificador_projuris?: string | null
          identificador_timesheet?: string | null
          instancia?: string | null
          link_local?: string | null
          marcadores?: string | null
          marcadores_vinculo?: string | null
          modelo_tarefa_id?: string | null
          modulo?: string | null
          observacoes?: string | null
          orgao?: string | null
          orgao_julgador?: string | null
          origem?: string | null
          outras_partes?: string | null
          partes_ativas?: string | null
          partes_passivas?: string | null
          prazo_dias?: number | null
          prazo_unidade?: string | null
          prioridade?: Database["public"]["Enums"]["prioridade_tarefa"] | null
          processo_id?: string | null
          quadro_kanban?: string | null
          recorrencia_fim?: string | null
          recorrencia_intervalo?: number | null
          recorrencia_rrule?: string | null
          recorrencia_tipo?: string | null
          recorrente?: boolean | null
          responsavel_id?: string | null
          situacao_processo?: string | null
          status?: Database["public"]["Enums"]["status_tarefa"] | null
          tipo_registro?: string | null
          tipo_tarefa?: string | null
          titulo?: string | null
          total_horas_timesheet?: string | null
          updated_at?: string | null
        }
        Update: {
          alerta_dias?: number | null
          alerta_unidade?: string | null
          concluido_por_nome?: string | null
          coordenacao_id?: string | null
          created_at?: string | null
          criado_por?: string | null
          criado_por_nome?: string | null
          data_base?: string | null
          data_criacao_projuris?: string | null
          data_cumprimento?: string | null
          data_fatal?: string | null
          data_prevista?: string | null
          data_vencimento?: string | null
          descricao?: string | null
          descricao_ultimo_andamento?: string | null
          envolvimento_clientes?: string | null
          envolvimento_contrarios?: string | null
          grupos_trabalho?: string | null
          hora_conclusao?: string | null
          hora_criacao?: string | null
          hora_fatal?: string | null
          hora_prevista?: string | null
          id?: string | null
          identificador_modulo?: string | null
          identificador_projuris?: string | null
          identificador_timesheet?: string | null
          instancia?: string | null
          link_local?: string | null
          marcadores?: string | null
          marcadores_vinculo?: string | null
          modelo_tarefa_id?: string | null
          modulo?: string | null
          observacoes?: string | null
          orgao?: string | null
          orgao_julgador?: string | null
          origem?: string | null
          outras_partes?: string | null
          partes_ativas?: string | null
          partes_passivas?: string | null
          prazo_dias?: number | null
          prazo_unidade?: string | null
          prioridade?: Database["public"]["Enums"]["prioridade_tarefa"] | null
          processo_id?: string | null
          quadro_kanban?: string | null
          recorrencia_fim?: string | null
          recorrencia_intervalo?: number | null
          recorrencia_rrule?: string | null
          recorrencia_tipo?: string | null
          recorrente?: boolean | null
          responsavel_id?: string | null
          situacao_processo?: string | null
          status?: Database["public"]["Enums"]["status_tarefa"] | null
          tipo_registro?: string | null
          tipo_tarefa?: string | null
          titulo?: string | null
          total_horas_timesheet?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      bkp_tarefas_pos_corte_com_20261125: {
        Row: {
          autor_id: string | null
          conteudo: string | null
          created_at: string | null
          id: string | null
          is_cobranca: boolean | null
          mencionados: string[] | null
          tarefa_id: string | null
        }
        ComputedFields: never
        Insert: {
          autor_id?: string | null
          conteudo?: string | null
          created_at?: string | null
          id?: string | null
          is_cobranca?: boolean | null
          mencionados?: string[] | null
          tarefa_id?: string | null
        }
        Update: {
          autor_id?: string | null
          conteudo?: string | null
          created_at?: string | null
          id?: string | null
          is_cobranca?: boolean | null
          mencionados?: string[] | null
          tarefa_id?: string | null
        }
        Relationships: []
      }
      bkp_tarefas_pos_corte_doc_20261125: {
        Row: {
          id: string | null
          tarefa_id: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string | null
          tarefa_id?: string | null
        }
        Update: {
          id?: string | null
          tarefa_id?: string | null
        }
        Relationships: []
      }
      bkp_tarefas_pos_corte_env_20261125: {
        Row: {
          created_at: string | null
          id: string | null
          tarefa_id: string | null
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string | null
          tarefa_id?: string | null
          usuario_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string | null
          tarefa_id?: string | null
          usuario_id?: string | null
        }
        Relationships: []
      }
      bkp_tarefas_pos_corte_resp_20261125: {
        Row: {
          created_at: string | null
          id: string | null
          tarefa_id: string | null
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string | null
          tarefa_id?: string | null
          usuario_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string | null
          tarefa_id?: string | null
          usuario_id?: string | null
        }
        Relationships: []
      }
      buscas_publicacao_resultados: {
        Row: {
          conteudo: string | null
          created_at: string
          data_disponibilizacao: string | null
          data_publicacao: string | null
          dedupe_key: string
          execucao_id: string
          id: string
          id_djen: string | null
          orgao: string | null
          processo_digitos: string
          processo_original: string
          raw_json: Json | null
          tipo_comunicacao: string | null
          tribunal: string | null
        }
        ComputedFields: never
        Insert: {
          conteudo?: string | null
          created_at?: string
          data_disponibilizacao?: string | null
          data_publicacao?: string | null
          dedupe_key: string
          execucao_id: string
          id?: string
          id_djen?: string | null
          orgao?: string | null
          processo_digitos: string
          processo_original: string
          raw_json?: Json | null
          tipo_comunicacao?: string | null
          tribunal?: string | null
        }
        Update: {
          conteudo?: string | null
          created_at?: string
          data_disponibilizacao?: string | null
          data_publicacao?: string | null
          dedupe_key?: string
          execucao_id?: string
          id?: string
          id_djen?: string | null
          orgao?: string | null
          processo_digitos?: string
          processo_original?: string
          raw_json?: Json | null
          tipo_comunicacao?: string | null
          tribunal?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "buscas_publicacao_resultados_execucao_id_fkey"
            columns: ["execucao_id"]
            isOneToOne: false
            referencedRelation: "execucoes_servidor"
            referencedColumns: ["id"]
          },
        ]
      }
      capturas_intimacoes: {
        Row: {
          ativo: boolean
          cofre_senha_id: string
          created_at: string
          dias_semana: number[] | null
          horarios_execucao: string[] | null
          id: string
          instancia: string
          intervalo_minutos: number | null
          justica: string
          mensagem_status: string | null
          modo_captura: string | null
          oab_numero: string
          oab_uf: string
          orgao: string
          proxima_captura: string | null
          status: string
          total_intimacoes_capturadas: number
          ultima_captura: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          cofre_senha_id: string
          created_at?: string
          dias_semana?: number[] | null
          horarios_execucao?: string[] | null
          id?: string
          instancia: string
          intervalo_minutos?: number | null
          justica: string
          mensagem_status?: string | null
          modo_captura?: string | null
          oab_numero: string
          oab_uf: string
          orgao: string
          proxima_captura?: string | null
          status?: string
          total_intimacoes_capturadas?: number
          ultima_captura?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          cofre_senha_id?: string
          created_at?: string
          dias_semana?: number[] | null
          horarios_execucao?: string[] | null
          id?: string
          instancia?: string
          intervalo_minutos?: number | null
          justica?: string
          mensagem_status?: string | null
          modo_captura?: string | null
          oab_numero?: string
          oab_uf?: string
          orgao?: string
          proxima_captura?: string | null
          status?: string
          total_intimacoes_capturadas?: number
          ultima_captura?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "capturas_intimacoes_cofre_senha_id_fkey"
            columns: ["cofre_senha_id"]
            isOneToOne: false
            referencedRelation: "cofre_senhas"
            referencedColumns: ["id"]
          },
        ]
      }
      carga_substituidos_stage: {
        Row: {
          coletivo: string | null
          fase: string | null
          linha: number
          nome: string | null
          numero: string | null
          processo_id: string | null
          provisorio: string | null
          qtd_encontrados: number | null
          via: string | null
        }
        ComputedFields: never
        Insert: {
          coletivo?: string | null
          fase?: string | null
          linha: number
          nome?: string | null
          numero?: string | null
          processo_id?: string | null
          provisorio?: string | null
          qtd_encontrados?: number | null
          via?: string | null
        }
        Update: {
          coletivo?: string | null
          fase?: string | null
          linha?: number
          nome?: string | null
          numero?: string | null
          processo_id?: string | null
          provisorio?: string | null
          qtd_encontrados?: number | null
          via?: string | null
        }
        Relationships: []
      }
      carteiras_processos: {
        Row: {
          ativo: boolean
          cor: string | null
          created_at: string
          criado_por: string
          criterios: Json | null
          descricao: string | null
          id: string
          nome: string
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          cor?: string | null
          created_at?: string
          criado_por: string
          criterios?: Json | null
          descricao?: string | null
          id?: string
          nome: string
          tipo?: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          cor?: string | null
          created_at?: string
          criado_por?: string
          criterios?: Json | null
          descricao?: string | null
          id?: string
          nome?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: []
      }
      checklist_itens: {
        Row: {
          chave_externa: string | null
          created_at: string
          criado_por: string | null
          id: string
          item_id: string
          marcado: boolean
          marcado_em: string | null
          marcado_por: string | null
          modelo_id: string | null
          ordem: number
          tipo_item: string
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          chave_externa?: string | null
          created_at?: string
          criado_por?: string | null
          id?: string
          item_id: string
          marcado?: boolean
          marcado_em?: string | null
          marcado_por?: string | null
          modelo_id?: string | null
          ordem?: number
          tipo_item: string
          titulo: string
          updated_at?: string
        }
        Update: {
          chave_externa?: string | null
          created_at?: string
          criado_por?: string | null
          id?: string
          item_id?: string
          marcado?: boolean
          marcado_em?: string | null
          marcado_por?: string | null
          modelo_id?: string | null
          ordem?: number
          tipo_item?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklist_itens_modelo_id_fkey"
            columns: ["modelo_id"]
            isOneToOne: false
            referencedRelation: "checklist_modelos"
            referencedColumns: ["id"]
          },
        ]
      }
      checklist_modelo_itens: {
        Row: {
          created_at: string
          id: string
          modelo_id: string
          ordem: number
          titulo: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          modelo_id: string
          ordem?: number
          titulo: string
        }
        Update: {
          created_at?: string
          id?: string
          modelo_id?: string
          ordem?: number
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklist_modelo_itens_modelo_id_fkey"
            columns: ["modelo_id"]
            isOneToOne: false
            referencedRelation: "checklist_modelos"
            referencedColumns: ["id"]
          },
        ]
      }
      checklist_modelos: {
        Row: {
          ativo: boolean
          chave_externa: string | null
          coordenacao_id: string | null
          created_at: string
          criado_por: string | null
          descricao: string | null
          id: string
          nome: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          chave_externa?: string | null
          coordenacao_id?: string | null
          created_at?: string
          criado_por?: string | null
          descricao?: string | null
          id?: string
          nome: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          chave_externa?: string | null
          coordenacao_id?: string | null
          created_at?: string
          criado_por?: string | null
          descricao?: string | null
          id?: string
          nome?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklist_modelos_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: false
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      classificacao_relatores_tst: {
        Row: {
          cargo: string | null
          classificacao: Database["public"]["Enums"]["classificacao_tst_enum"]
          created_at: string
          id: string
          nome: string
          observacao: string | null
          turma_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cargo?: string | null
          classificacao: Database["public"]["Enums"]["classificacao_tst_enum"]
          created_at?: string
          id?: string
          nome: string
          observacao?: string | null
          turma_id?: string | null
          updated_at?: string
        }
        Update: {
          cargo?: string | null
          classificacao?: Database["public"]["Enums"]["classificacao_tst_enum"]
          created_at?: string
          id?: string
          nome?: string
          observacao?: string | null
          turma_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "classificacao_relatores_tst_turma_id_fkey"
            columns: ["turma_id"]
            isOneToOne: false
            referencedRelation: "classificacao_turmas_tst"
            referencedColumns: ["id"]
          },
        ]
      }
      classificacao_turmas_tst: {
        Row: {
          classificacao: Database["public"]["Enums"]["classificacao_tst_enum"]
          created_at: string
          id: string
          nome: string
          observacao: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          classificacao: Database["public"]["Enums"]["classificacao_tst_enum"]
          created_at?: string
          id?: string
          nome: string
          observacao?: string | null
          updated_at?: string
        }
        Update: {
          classificacao?: Database["public"]["Enums"]["classificacao_tst_enum"]
          created_at?: string
          id?: string
          nome?: string
          observacao?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      clientes: {
        Row: {
          cpf_cnpj: string | null
          created_at: string
          created_by: string | null
          email: string | null
          endereco: string | null
          id: string
          nome: string
          observacoes: string | null
          telefone: string | null
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cpf_cnpj?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          endereco?: string | null
          id?: string
          nome: string
          observacoes?: string | null
          telefone?: string | null
          tipo?: string
          updated_at?: string
        }
        Update: {
          cpf_cnpj?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          endereco?: string | null
          id?: string
          nome?: string
          observacoes?: string | null
          telefone?: string | null
          tipo?: string
          updated_at?: string
        }
        Relationships: []
      }
      clientes_coordenacoes: {
        Row: {
          cliente_id: string
          coordenacao_id: string
          created_at: string
          created_by: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          coordenacao_id: string
          created_at?: string
          created_by?: string | null
          id?: string
        }
        Update: {
          cliente_id?: string
          coordenacao_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "clientes_coordenacoes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clientes_coordenacoes_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: false
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      clientes_grupos: {
        Row: {
          cliente_id: string
          created_at: string
          grupo_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          created_at?: string
          grupo_id: string
          id?: string
        }
        Update: {
          cliente_id?: string
          created_at?: string
          grupo_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "clientes_grupos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clientes_grupos_grupo_id_fkey"
            columns: ["grupo_id"]
            isOneToOne: false
            referencedRelation: "grupos_clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      clientes_usuarios: {
        Row: {
          ativo: boolean | null
          cliente_id: string
          created_at: string | null
          id: string
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          cliente_id: string
          created_at?: string | null
          id?: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          ativo?: boolean | null
          cliente_id?: string
          created_at?: string | null
          id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "clientes_usuarios_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      cofre_senhas: {
        Row: {
          aceite_termos_em: string | null
          ativo: boolean
          bloqueado_ate: string | null
          certificado_a1_path: string | null
          certificado_a1_senha: string | null
          created_at: string
          id: string
          login: string
          mensagem_erro: string | null
          nome: string
          qrcode_2fa_path: string | null
          senha_hash: string
          sistema: string
          status_validacao: string | null
          tentativas_falhas: number
          tribunal: string
          ultima_validacao: string | null
          ultimo_erro_login: string | null
          updated_at: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          aceite_termos_em?: string | null
          ativo?: boolean
          bloqueado_ate?: string | null
          certificado_a1_path?: string | null
          certificado_a1_senha?: string | null
          created_at?: string
          id?: string
          login: string
          mensagem_erro?: string | null
          nome: string
          qrcode_2fa_path?: string | null
          senha_hash: string
          sistema: string
          status_validacao?: string | null
          tentativas_falhas?: number
          tribunal: string
          ultima_validacao?: string | null
          ultimo_erro_login?: string | null
          updated_at?: string
          usuario_id: string
        }
        Update: {
          aceite_termos_em?: string | null
          ativo?: boolean
          bloqueado_ate?: string | null
          certificado_a1_path?: string | null
          certificado_a1_senha?: string | null
          created_at?: string
          id?: string
          login?: string
          mensagem_erro?: string | null
          nome?: string
          qrcode_2fa_path?: string | null
          senha_hash?: string
          sistema?: string
          status_validacao?: string | null
          tentativas_falhas?: number
          tribunal?: string
          ultima_validacao?: string | null
          ultimo_erro_login?: string | null
          updated_at?: string
          usuario_id?: string
        }
        Relationships: []
      }
      comentarios_audiencias: {
        Row: {
          audiencia_id: string
          autor_id: string
          conteudo: string
          created_at: string
          id: string
          is_cobranca: boolean
          mencionados: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          audiencia_id: string
          autor_id: string
          conteudo: string
          created_at?: string
          id?: string
          is_cobranca?: boolean
          mencionados?: string[]
          updated_at?: string
        }
        Update: {
          audiencia_id?: string
          autor_id?: string
          conteudo?: string
          created_at?: string
          id?: string
          is_cobranca?: boolean
          mencionados?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "comentarios_audiencias_audiencia_id_fkey"
            columns: ["audiencia_id"]
            isOneToOne: false
            referencedRelation: "audiencias_detectadas"
            referencedColumns: ["id"]
          },
        ]
      }
      comentarios_eventos: {
        Row: {
          autor_id: string
          conteudo: string
          created_at: string
          evento_id: string
          id: string
          is_cobranca: boolean
          mencionados: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          autor_id: string
          conteudo: string
          created_at?: string
          evento_id: string
          id?: string
          is_cobranca?: boolean
          mencionados?: string[]
          updated_at?: string
        }
        Update: {
          autor_id?: string
          conteudo?: string
          created_at?: string
          evento_id?: string
          id?: string
          is_cobranca?: boolean
          mencionados?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "comentarios_eventos_evento_id_fkey"
            columns: ["evento_id"]
            isOneToOne: false
            referencedRelation: "eventos_agenda"
            referencedColumns: ["id"]
          },
        ]
      }
      comentarios_publicacoes_djen: {
        Row: {
          comentario: string
          created_at: string
          id: string
          publicacao_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comentario: string
          created_at?: string
          id?: string
          publicacao_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          comentario?: string
          created_at?: string
          id?: string
          publicacao_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comentarios_publicacoes_djen_publicacao_id_fkey"
            columns: ["publicacao_id"]
            isOneToOne: false
            referencedRelation: "publicacoes_djen"
            referencedColumns: ["id"]
          },
        ]
      }
      comentarios_tarefas: {
        Row: {
          autor_id: string
          conteudo: string
          created_at: string
          id: string
          is_cobranca: boolean
          mencionados: string[]
          tarefa_id: string
        }
        ComputedFields: never
        Insert: {
          autor_id: string
          conteudo: string
          created_at?: string
          id?: string
          is_cobranca?: boolean
          mencionados?: string[]
          tarefa_id: string
        }
        Update: {
          autor_id?: string
          conteudo?: string
          created_at?: string
          id?: string
          is_cobranca?: boolean
          mencionados?: string[]
          tarefa_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comentarios_prazos_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comentarios_prazos_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "profiles_basic"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comentarios_prazos_prazo_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "tarefas"
            referencedColumns: ["id"]
          },
        ]
      }
      comparacao_kurier_teste_config: {
        Row: {
          dias_para_liberar: number
          id: boolean
          minimo_publicacoes: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          dias_para_liberar?: number
          id?: boolean
          minimo_publicacoes?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          dias_para_liberar?: number
          id?: boolean
          minimo_publicacoes?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      comparacao_kurier_teste_extrato: {
        Row: {
          dia: string | null
          diario: string | null
          dj_texto: string | null
          id_kurier: string | null
          login_usado: string | null
          processo: string | null
          raw_id: string
          recebida_em: string
          term_norm: string | null
          termo: string | null
        }
        ComputedFields: never
        Insert: {
          dia?: string | null
          diario?: string | null
          dj_texto?: string | null
          id_kurier?: string | null
          login_usado?: string | null
          processo?: string | null
          raw_id: string
          recebida_em: string
          term_norm?: string | null
          termo?: string | null
        }
        Update: {
          dia?: string | null
          diario?: string | null
          dj_texto?: string | null
          id_kurier?: string | null
          login_usado?: string | null
          processo?: string | null
          raw_id?: string
          recebida_em?: string
          term_norm?: string | null
          termo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "comparacao_kurier_teste_extrato_raw_id_fkey"
            columns: ["raw_id"]
            isOneToOne: true
            referencedRelation: "kurier_publicacoes_raw"
            referencedColumns: ["id"]
          },
        ]
      }
      comparacoes_kurier_teste: {
        Row: {
          atualizado_em: string
          created_at: string
          data: string
          origem: string
          outro_termo: NonNullable<Json>
          por_termo: NonNullable<Json>
          por_tribunal: NonNullable<Json>
          sem_base: NonNullable<Json>
          totais: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          created_at?: string
          data: string
          origem?: string
          outro_termo?: NonNullable<Json>
          por_termo?: NonNullable<Json>
          por_tribunal?: NonNullable<Json>
          sem_base?: NonNullable<Json>
          totais?: NonNullable<Json>
        }
        Update: {
          atualizado_em?: string
          created_at?: string
          data?: string
          origem?: string
          outro_termo?: NonNullable<Json>
          por_termo?: NonNullable<Json>
          por_tribunal?: NonNullable<Json>
          sem_base?: NonNullable<Json>
          totais?: NonNullable<Json>
        }
        Relationships: []
      }
      comparacoes_kurier_teste_itens: {
        Row: {
          acao_sugerida: string | null
          atualizado_em: string
          categoria: string
          chave: string
          conferencia_manual: string | null
          conferido_em: string | null
          conferido_por: string | null
          created_at: string
          data: string
          entregue_em: string | null
          id: string
          id_djen: string | null
          id_djen_candidato: string | null
          id_kurier: string | null
          lado: string
          logins: string | null
          motivo: string | null
          observacao: string | null
          onde_termo: string | null
          processo: string | null
          termo: string | null
          termo_relacionado: string | null
          tipo_publicacao: string | null
          trecho: string | null
          tribunal: string | null
        }
        ComputedFields: never
        Insert: {
          acao_sugerida?: string | null
          atualizado_em?: string
          categoria: string
          chave: string
          conferencia_manual?: string | null
          conferido_em?: string | null
          conferido_por?: string | null
          created_at?: string
          data: string
          entregue_em?: string | null
          id?: string
          id_djen?: string | null
          id_djen_candidato?: string | null
          id_kurier?: string | null
          lado: string
          logins?: string | null
          motivo?: string | null
          observacao?: string | null
          onde_termo?: string | null
          processo?: string | null
          termo?: string | null
          termo_relacionado?: string | null
          tipo_publicacao?: string | null
          trecho?: string | null
          tribunal?: string | null
        }
        Update: {
          acao_sugerida?: string | null
          atualizado_em?: string
          categoria?: string
          chave?: string
          conferencia_manual?: string | null
          conferido_em?: string | null
          conferido_por?: string | null
          created_at?: string
          data?: string
          entregue_em?: string | null
          id?: string
          id_djen?: string | null
          id_djen_candidato?: string | null
          id_kurier?: string | null
          lado?: string
          logins?: string | null
          motivo?: string | null
          observacao?: string | null
          onde_termo?: string | null
          processo?: string | null
          termo?: string | null
          termo_relacionado?: string | null
          tipo_publicacao?: string | null
          trecho?: string | null
          tribunal?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "comparacoes_kurier_teste_itens_data_fkey"
            columns: ["data"]
            isOneToOne: false
            referencedRelation: "comparacoes_kurier_teste"
            referencedColumns: ["data"]
          },
        ]
      }
      config_acompanhamento_especial: {
        Row: {
          coordenacao_id: string
          coordenadores_excluidos_ids: string[]
          created_at: string
          destinatarios_ids: string[]
          dias_janela_aviso: number
          email_unico: string | null
          id: string
          notificar_retroativos: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          coordenacao_id: string
          coordenadores_excluidos_ids?: string[]
          created_at?: string
          destinatarios_ids?: string[]
          dias_janela_aviso?: number
          email_unico?: string | null
          id?: string
          notificar_retroativos?: boolean
          updated_at?: string
        }
        Update: {
          coordenacao_id?: string
          coordenadores_excluidos_ids?: string[]
          created_at?: string
          destinatarios_ids?: string[]
          dias_janela_aviso?: number
          email_unico?: string | null
          id?: string
          notificar_retroativos?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "config_acompanhamento_especial_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: true
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      config_alerta_diferenca_djen: {
        Row: {
          coordenacao_id: string
          created_at: string
          todos: boolean
          updated_at: string
          usuarios: string[]
        }
        ComputedFields: never
        Insert: {
          coordenacao_id: string
          created_at?: string
          todos?: boolean
          updated_at?: string
          usuarios?: string[]
        }
        Update: {
          coordenacao_id?: string
          created_at?: string
          todos?: boolean
          updated_at?: string
          usuarios?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "config_alerta_diferenca_djen_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: true
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      config_alertas_audiencias: {
        Row: {
          created_at: string
          destinatarios_email: string[] | null
          destinatarios_whatsapp: string[] | null
          enviar_email_criacao: boolean
          enviar_whatsapp_criacao: boolean
          id: string
          lembretes_minutos: number[] | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          destinatarios_email?: string[] | null
          destinatarios_whatsapp?: string[] | null
          enviar_email_criacao?: boolean
          enviar_whatsapp_criacao?: boolean
          id?: string
          lembretes_minutos?: number[] | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          destinatarios_email?: string[] | null
          destinatarios_whatsapp?: string[] | null
          enviar_email_criacao?: boolean
          enviar_whatsapp_criacao?: boolean
          id?: string
          lembretes_minutos?: number[] | null
          updated_at?: string
        }
        Relationships: []
      }
      config_alertas_coordenacao: {
        Row: {
          apenas_urgentes: boolean
          coordenacao_id: string
          created_at: string
          created_by: string | null
          dias_semana: number[] | null
          email_habilitado: boolean
          emails_destinatarios: string[] | null
          horario_fim: string | null
          horario_inicio: string | null
          id: string
          telefones_whatsapp: string[] | null
          tipos_alerta: string[] | null
          updated_at: string
          whatsapp_habilitado: boolean
        }
        ComputedFields: never
        Insert: {
          apenas_urgentes?: boolean
          coordenacao_id: string
          created_at?: string
          created_by?: string | null
          dias_semana?: number[] | null
          email_habilitado?: boolean
          emails_destinatarios?: string[] | null
          horario_fim?: string | null
          horario_inicio?: string | null
          id?: string
          telefones_whatsapp?: string[] | null
          tipos_alerta?: string[] | null
          updated_at?: string
          whatsapp_habilitado?: boolean
        }
        Update: {
          apenas_urgentes?: boolean
          coordenacao_id?: string
          created_at?: string
          created_by?: string | null
          dias_semana?: number[] | null
          email_habilitado?: boolean
          emails_destinatarios?: string[] | null
          horario_fim?: string | null
          horario_inicio?: string | null
          id?: string
          telefones_whatsapp?: string[] | null
          tipos_alerta?: string[] | null
          updated_at?: string
          whatsapp_habilitado?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "config_alertas_coordenacao_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: true
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "config_alertas_coordenacao_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "config_alertas_coordenacao_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles_basic"
            referencedColumns: ["id"]
          },
        ]
      }
      config_alteracao_itens_terceiros: {
        Row: {
          coordenacao_id: string
          created_at: string
          id: string
          perfis: string[]
          updated_at: string
          usuarios: string[]
        }
        ComputedFields: never
        Insert: {
          coordenacao_id: string
          created_at?: string
          id?: string
          perfis?: string[]
          updated_at?: string
          usuarios?: string[]
        }
        Update: {
          coordenacao_id?: string
          created_at?: string
          id?: string
          perfis?: string[]
          updated_at?: string
          usuarios?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "config_alteracao_itens_terceiros_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: true
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      config_deteccao_coordenacao: {
        Row: {
          coordenacao_id: string
          created_at: string
          created_by: string | null
          destinatarios_audiencias_ids: string[]
          destinatarios_intimacoes_ids: string[]
          detectar_audiencias: boolean
          detectar_intimacoes: boolean
          horarios_andamentos: string[]
          horarios_distribuicoes: string[]
          horarios_djen_kurier: string[]
          horarios_djen_pautas_servidor: string[]
          horarios_djen_processos: string[]
          horarios_djen_stf_servidor: string[]
          horarios_djen_termos: string[]
          horarios_djen_termos_servidor: string[]
          horarios_djet_pautas: string[]
          horarios_redistribuicoes: string[]
          id: string
          monitorar_andamentos: boolean
          monitorar_distribuicoes: boolean
          monitorar_djen_kurier: boolean
          monitorar_djen_pautas_servidor: boolean
          monitorar_djen_processos: boolean
          monitorar_djen_stf_servidor: boolean
          monitorar_djen_termos: boolean
          monitorar_djen_termos_servidor: boolean
          monitorar_djet_pautas: boolean
          monitorar_redistribuicoes: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          coordenacao_id: string
          created_at?: string
          created_by?: string | null
          destinatarios_audiencias_ids?: string[]
          destinatarios_intimacoes_ids?: string[]
          detectar_audiencias?: boolean
          detectar_intimacoes?: boolean
          horarios_andamentos?: string[]
          horarios_distribuicoes?: string[]
          horarios_djen_kurier?: string[]
          horarios_djen_pautas_servidor?: string[]
          horarios_djen_processos?: string[]
          horarios_djen_stf_servidor?: string[]
          horarios_djen_termos?: string[]
          horarios_djen_termos_servidor?: string[]
          horarios_djet_pautas?: string[]
          horarios_redistribuicoes?: string[]
          id?: string
          monitorar_andamentos?: boolean
          monitorar_distribuicoes?: boolean
          monitorar_djen_kurier?: boolean
          monitorar_djen_pautas_servidor?: boolean
          monitorar_djen_processos?: boolean
          monitorar_djen_stf_servidor?: boolean
          monitorar_djen_termos?: boolean
          monitorar_djen_termos_servidor?: boolean
          monitorar_djet_pautas?: boolean
          monitorar_redistribuicoes?: boolean
          updated_at?: string
        }
        Update: {
          coordenacao_id?: string
          created_at?: string
          created_by?: string | null
          destinatarios_audiencias_ids?: string[]
          destinatarios_intimacoes_ids?: string[]
          detectar_audiencias?: boolean
          detectar_intimacoes?: boolean
          horarios_andamentos?: string[]
          horarios_distribuicoes?: string[]
          horarios_djen_kurier?: string[]
          horarios_djen_pautas_servidor?: string[]
          horarios_djen_processos?: string[]
          horarios_djen_stf_servidor?: string[]
          horarios_djen_termos?: string[]
          horarios_djen_termos_servidor?: string[]
          horarios_djet_pautas?: string[]
          horarios_redistribuicoes?: string[]
          id?: string
          monitorar_andamentos?: boolean
          monitorar_distribuicoes?: boolean
          monitorar_djen_kurier?: boolean
          monitorar_djen_pautas_servidor?: boolean
          monitorar_djen_processos?: boolean
          monitorar_djen_stf_servidor?: boolean
          monitorar_djen_termos?: boolean
          monitorar_djen_termos_servidor?: boolean
          monitorar_djet_pautas?: boolean
          monitorar_redistribuicoes?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "config_deteccao_coordenacao_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: true
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      config_envio_alertas_tarefas: {
        Row: {
          ativo: boolean
          canal_email: boolean
          canal_whatsapp: boolean
          coordenacao_id: string
          created_at: string
          created_by: string | null
          destinatarios_ids: string[]
          dias_antes: number[]
          dias_semana: number[]
          id: string
          pos_vencimento_habilitado: boolean
          pos_vencimento_horario: string
          tipo_tarefa: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          canal_email?: boolean
          canal_whatsapp?: boolean
          coordenacao_id: string
          created_at?: string
          created_by?: string | null
          destinatarios_ids?: string[]
          dias_antes?: number[]
          dias_semana?: number[]
          id?: string
          pos_vencimento_habilitado?: boolean
          pos_vencimento_horario?: string
          tipo_tarefa: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          canal_email?: boolean
          canal_whatsapp?: boolean
          coordenacao_id?: string
          created_at?: string
          created_by?: string | null
          destinatarios_ids?: string[]
          dias_antes?: number[]
          dias_semana?: number[]
          id?: string
          pos_vencimento_habilitado?: boolean
          pos_vencimento_horario?: string
          tipo_tarefa?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "config_envio_alertas_tarefas_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: false
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      config_judit_franquia: {
        Row: {
          id: boolean
          limite_consultas: number
          limite_valor_brl: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          limite_consultas?: number
          limite_valor_brl?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: boolean
          limite_consultas?: number
          limite_valor_brl?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      config_notificacoes_usuario: {
        Row: {
          ativo: boolean
          canal_email: boolean
          canal_in_app: boolean
          canal_whatsapp: boolean
          coordenacao_id: string | null
          created_at: string
          evento_comentario: boolean
          evento_mudanca_situacao: boolean
          evento_prazo_perdido: boolean
          evento_reagendamento: boolean
          evento_tarefa_nova: boolean
          id: string
          janela_hora_fim: number
          janela_hora_inicio: number
          receber_proprias_alteracoes: boolean
          resumo_diario_ativo: boolean
          resumo_diario_hora: number
          updated_at: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          canal_email?: boolean
          canal_in_app?: boolean
          canal_whatsapp?: boolean
          coordenacao_id?: string | null
          created_at?: string
          evento_comentario?: boolean
          evento_mudanca_situacao?: boolean
          evento_prazo_perdido?: boolean
          evento_reagendamento?: boolean
          evento_tarefa_nova?: boolean
          id?: string
          janela_hora_fim?: number
          janela_hora_inicio?: number
          receber_proprias_alteracoes?: boolean
          resumo_diario_ativo?: boolean
          resumo_diario_hora?: number
          updated_at?: string
          usuario_id: string
        }
        Update: {
          ativo?: boolean
          canal_email?: boolean
          canal_in_app?: boolean
          canal_whatsapp?: boolean
          coordenacao_id?: string | null
          created_at?: string
          evento_comentario?: boolean
          evento_mudanca_situacao?: boolean
          evento_prazo_perdido?: boolean
          evento_reagendamento?: boolean
          evento_tarefa_nova?: boolean
          id?: string
          janela_hora_fim?: number
          janela_hora_inicio?: number
          receber_proprias_alteracoes?: boolean
          resumo_diario_ativo?: boolean
          resumo_diario_hora?: number
          updated_at?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "config_notificacoes_usuario_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: false
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      configuracoes_carga_benner: {
        Row: {
          coordenacao_id: string | null
          email_assunto_padrao: string | null
          email_corpo_padrao: string | null
          email_padrao_cc: string[] | null
          email_padrao_para: string[] | null
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          coordenacao_id?: string | null
          email_assunto_padrao?: string | null
          email_corpo_padrao?: string | null
          email_padrao_cc?: string[] | null
          email_padrao_para?: string[] | null
          id?: string
          updated_at?: string
        }
        Update: {
          coordenacao_id?: string | null
          email_assunto_padrao?: string | null
          email_corpo_padrao?: string | null
          email_padrao_cc?: string[] | null
          email_padrao_para?: string[] | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      configuracoes_monitoramento: {
        Row: {
          ativo: boolean
          coordenacao_id: string | null
          created_at: string
          frequencia: string
          horarios_execucao: string[] | null
          id: string
          metadata: Json | null
          tipo: string
          ultima_execucao: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          coordenacao_id?: string | null
          created_at?: string
          frequencia?: string
          horarios_execucao?: string[] | null
          id?: string
          metadata?: Json | null
          tipo: string
          ultima_execucao?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          coordenacao_id?: string | null
          created_at?: string
          frequencia?: string
          horarios_execucao?: string[] | null
          id?: string
          metadata?: Json | null
          tipo?: string
          ultima_execucao?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "configuracoes_monitoramento_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: false
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      configuracoes_monitoramento_servidor: {
        Row: {
          ativo: boolean
          created_at: string
          frequencia: string
          horarios_execucao: string[] | null
          id: string
          metadata: Json | null
          tipo: string
          ultima_execucao: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          frequencia?: string
          horarios_execucao?: string[] | null
          id?: string
          metadata?: Json | null
          tipo: string
          ultima_execucao?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          frequencia?: string
          horarios_execucao?: string[] | null
          id?: string
          metadata?: Json | null
          tipo?: string
          ultima_execucao?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      consultas_judit: {
        Row: {
          created_at: string
          erro: string | null
          id: string
          payload_resposta: Json | null
          processo_id: string
          requisitada_em: string
          status_http: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          erro?: string | null
          id?: string
          payload_resposta?: Json | null
          processo_id: string
          requisitada_em?: string
          status_http?: number | null
        }
        Update: {
          created_at?: string
          erro?: string | null
          id?: string
          payload_resposta?: Json | null
          processo_id?: string
          requisitada_em?: string
          status_http?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "consultas_judit_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
        ]
      }
      convites_cliente: {
        Row: {
          aceito_em: string | null
          cliente_id: string
          created_at: string | null
          email: string
          enviado_por: string | null
          expira_em: string | null
          id: string
          status: string | null
          token: string
        }
        ComputedFields: never
        Insert: {
          aceito_em?: string | null
          cliente_id: string
          created_at?: string | null
          email: string
          enviado_por?: string | null
          expira_em?: string | null
          id?: string
          status?: string | null
          token?: string
        }
        Update: {
          aceito_em?: string | null
          cliente_id?: string
          created_at?: string | null
          email?: string
          enviado_por?: string | null
          expira_em?: string | null
          id?: string
          status?: string | null
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "convites_cliente_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      coordenacoes: {
        Row: {
          acompanhamento_ia_alterado_em: string | null
          acompanhamento_ia_alterado_por: string | null
          acompanhamento_ia_modo: string
          area: string
          coordenador_id: string | null
          cores_situacoes: NonNullable<Json>
          created_at: string
          descricao: string | null
          escritorio_visao_completa: boolean
          id: string
          kurier_captura_total: boolean
          monitorar_distribuicoes: boolean
          monitorar_redistribuicoes: boolean
          nome: string
          updated_at: string
          usar_feriados_nacionais: boolean
        }
        ComputedFields: never
        Insert: {
          acompanhamento_ia_alterado_em?: string | null
          acompanhamento_ia_alterado_por?: string | null
          acompanhamento_ia_modo?: string
          area: string
          coordenador_id?: string | null
          cores_situacoes?: NonNullable<Json>
          created_at?: string
          descricao?: string | null
          escritorio_visao_completa?: boolean
          id?: string
          kurier_captura_total?: boolean
          monitorar_distribuicoes?: boolean
          monitorar_redistribuicoes?: boolean
          nome: string
          updated_at?: string
          usar_feriados_nacionais?: boolean
        }
        Update: {
          acompanhamento_ia_alterado_em?: string | null
          acompanhamento_ia_alterado_por?: string | null
          acompanhamento_ia_modo?: string
          area?: string
          coordenador_id?: string | null
          cores_situacoes?: NonNullable<Json>
          created_at?: string
          descricao?: string | null
          escritorio_visao_completa?: boolean
          id?: string
          kurier_captura_total?: boolean
          monitorar_distribuicoes?: boolean
          monitorar_redistribuicoes?: boolean
          nome?: string
          updated_at?: string
          usar_feriados_nacionais?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "coordenacoes_coordenador_id_fkey"
            columns: ["coordenador_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coordenacoes_coordenador_id_fkey"
            columns: ["coordenador_id"]
            isOneToOne: false
            referencedRelation: "profiles_basic"
            referencedColumns: ["id"]
          },
        ]
      }
      credenciais_pje_usuario: {
        Row: {
          ativo: boolean
          certificado_nome: string | null
          certificado_path: string | null
          certificado_senha_cifrada: string | null
          cpf: string
          created_at: string
          id: string
          senha_cifrada: string
          tribunais: string[]
          ultima_execucao: string | null
          ultima_mensagem: string | null
          ultimo_status: string | null
          updated_at: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          certificado_nome?: string | null
          certificado_path?: string | null
          certificado_senha_cifrada?: string | null
          cpf: string
          created_at?: string
          id?: string
          senha_cifrada: string
          tribunais?: string[]
          ultima_execucao?: string | null
          ultima_mensagem?: string | null
          ultimo_status?: string | null
          updated_at?: string
          usuario_id: string
        }
        Update: {
          ativo?: boolean
          certificado_nome?: string | null
          certificado_path?: string | null
          certificado_senha_cifrada?: string | null
          cpf?: string
          created_at?: string
          id?: string
          senha_cifrada?: string
          tribunais?: string[]
          ultima_execucao?: string | null
          ultima_mensagem?: string | null
          ultimo_status?: string | null
          updated_at?: string
          usuario_id?: string
        }
        Relationships: []
      }
      custas_processuais: {
        Row: {
          created_at: string
          criado_por: string | null
          data_pagamento: string
          descricao: string
          id: string
          observacoes: string | null
          processo_id: string
          updated_at: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          criado_por?: string | null
          data_pagamento: string
          descricao: string
          id?: string
          observacoes?: string | null
          processo_id: string
          updated_at?: string
          valor?: number
        }
        Update: {
          created_at?: string
          criado_por?: string | null
          data_pagamento?: string
          descricao?: string
          id?: string
          observacoes?: string | null
          processo_id?: string
          updated_at?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "custas_processuais_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
        ]
      }
      dados_benner: {
        Row: {
          aba_origem: string | null
          acordo: boolean | null
          advogados_internos: string[]
          analisado: boolean
          analisado_em: string | null
          analisado_por: string | null
          analise_quarteirizado: string | null
          aparelhamento_banco: string | null
          aparelhamento_reclamante: string | null
          aparelhamento_terceiro: string | null
          assunto: string | null
          benner_atualizado: boolean | null
          categoria: string | null
          cejusc: boolean | null
          centralizador: string | null
          chance_exito: string | null
          chance_exito_banco: string | null
          chance_exito_reclamante: string | null
          chance_exito_terceiro: string | null
          comarca: string | null
          confianca_transito: number | null
          coordenacao_id: string | null
          created_at: string
          data_distribuicao: string | null
          data_distribuicao_planilha: string | null
          data_distribuicao_real: string | null
          data_julgamento: string | null
          data_publicacao_djen: string | null
          data_transito_julgado: string | null
          decisao_quarteirizado: string | null
          distribuido_em: string | null
          distribuido_por: string | null
          dossie: string | null
          em_analise: boolean
          em_analise_em: string | null
          em_analise_por: string | null
          entrega_memoriais: string | null
          entregue_em: string | null
          entregue_por: string | null
          equipe: string | null
          erro_judit: boolean
          execucao: string | null
          fontes_importacao: string[]
          ganhamos: boolean | null
          honra: string | null
          horario_julgamento: string | null
          ia_campos_benner: string[] | null
          ia_campos_distribuicao: string[] | null
          ic_duplicado: boolean
          id: string
          importado_djen_em: string | null
          ja_existia_antes_djen: boolean | null
          judit_preenchido: boolean | null
          judit_preenchido_em: string | null
          judit_preenchido_por: string | null
          juizo: string | null
          materia_honra: string | null
          materias_analise_banco: Json | null
          materias_analise_reclamante: Json | null
          materias_recurso_banco: string | null
          materias_recurso_reclamante: string | null
          materias_recurso_terceiro: string | null
          midia_negativa: string | null
          notas: string | null
          objeto_padrao: string | null
          observacao_advogado: string | null
          observacao_distribuicao: string | null
          observacoes: string | null
          parte_recorrente_origem: string | null
          pendencias_verificado_em: string | null
          perdemos: boolean | null
          posicao_relator_desfavoravel: boolean | null
          posicao_relator_favoravel: boolean | null
          posicao_turma_desfavoravel: boolean | null
          posicao_turma_favoravel: boolean | null
          prazo_entrega: string | null
          problema_judit: boolean
          problema_judit_em: string | null
          problema_judit_por: string | null
          processo: string | null
          processo_baixado: string | null
          processo_criado_pela_tst: boolean
          processo_id: string | null
          processo_outro_escritorio: boolean
          pronto_em: string | null
          pronto_por: string | null
          provas_digitais: string | null
          reclamada: string | null
          reclamante: string | null
          recorrente: string | null
          recurso_bem_aparelhado: boolean | null
          recurso_mal_aparelhado: boolean | null
          recurso_terceiro: boolean | null
          recurso_terceiros: string | null
          relator: string | null
          resultado_conhecido_nao_provido: boolean | null
          resultado_conhecido_provido: boolean | null
          resultado_nao_conhecido: boolean | null
          resultado_outra: string | null
          resultado_sem_transcendencia: boolean | null
          revisar_lista_materias: boolean | null
          risco_descricao: string | null
          risco_midia: string | null
          risco_nivel: string | null
          segredo_justica: boolean | null
          sem_nenhuma_materia_dossie: boolean
          sem_pendencia: boolean | null
          situacao_envio_carga_id: string | null
          situacao_processo: string | null
          somente_outra_materia: boolean
          status: string
          status_distribuicao: string | null
          subcategoria: string | null
          subida_em_massa: boolean
          sustentacao_oral: string | null
          tag_ids: string[]
          tem_chance_exito_banco: string | null
          tem_chance_exito_reclamante: string | null
          tem_chance_exito_terceiro: string | null
          tem_data_julgamento: string | null
          tem_materias_dossie: boolean
          tem_responsavel: boolean
          tema: string | null
          tipo_julgamento: string | null
          tipo_recurso: string | null
          tipo_recurso_auto: boolean | null
          tipo_recurso_banco: string | null
          tipo_recurso_reclamante: string | null
          tipo_recurso_terceiro: string | null
          transito_julgado: boolean | null
          tribunal: string | null
          turma: string | null
          uf: string | null
          updated_at: string
          user_id: string | null
          tem_pedidos_dossie: boolean | null
          tst_pendencias_count: number | null
        }
        ComputedFields: "tem_pedidos_dossie" | "tst_pendencias_count"
        Insert: {
          aba_origem?: string | null
          acordo?: boolean | null
          advogados_internos?: string[]
          analisado?: boolean
          analisado_em?: string | null
          analisado_por?: string | null
          analise_quarteirizado?: string | null
          aparelhamento_banco?: string | null
          aparelhamento_reclamante?: string | null
          aparelhamento_terceiro?: string | null
          assunto?: string | null
          benner_atualizado?: boolean | null
          categoria?: string | null
          cejusc?: boolean | null
          centralizador?: string | null
          chance_exito?: string | null
          chance_exito_banco?: string | null
          chance_exito_reclamante?: string | null
          chance_exito_terceiro?: string | null
          comarca?: string | null
          confianca_transito?: number | null
          coordenacao_id?: string | null
          created_at?: string
          data_distribuicao?: string | null
          data_distribuicao_planilha?: string | null
          data_distribuicao_real?: string | null
          data_julgamento?: string | null
          data_publicacao_djen?: string | null
          data_transito_julgado?: string | null
          decisao_quarteirizado?: string | null
          distribuido_em?: string | null
          distribuido_por?: string | null
          dossie?: string | null
          em_analise?: boolean
          em_analise_em?: string | null
          em_analise_por?: string | null
          entrega_memoriais?: string | null
          entregue_em?: string | null
          entregue_por?: string | null
          equipe?: string | null
          erro_judit?: boolean
          execucao?: string | null
          fontes_importacao?: string[]
          ganhamos?: boolean | null
          honra?: string | null
          horario_julgamento?: string | null
          ia_campos_benner?: string[] | null
          ia_campos_distribuicao?: string[] | null
          ic_duplicado?: boolean
          id?: string
          importado_djen_em?: string | null
          ja_existia_antes_djen?: boolean | null
          judit_preenchido?: boolean | null
          judit_preenchido_em?: string | null
          judit_preenchido_por?: string | null
          juizo?: string | null
          materia_honra?: string | null
          materias_analise_banco?: Json | null
          materias_analise_reclamante?: Json | null
          materias_recurso_banco?: string | null
          materias_recurso_reclamante?: string | null
          materias_recurso_terceiro?: string | null
          midia_negativa?: string | null
          notas?: string | null
          objeto_padrao?: string | null
          observacao_advogado?: string | null
          observacao_distribuicao?: string | null
          observacoes?: string | null
          parte_recorrente_origem?: string | null
          pendencias_verificado_em?: string | null
          perdemos?: boolean | null
          posicao_relator_desfavoravel?: boolean | null
          posicao_relator_favoravel?: boolean | null
          posicao_turma_desfavoravel?: boolean | null
          posicao_turma_favoravel?: boolean | null
          prazo_entrega?: string | null
          problema_judit?: boolean
          problema_judit_em?: string | null
          problema_judit_por?: string | null
          processo?: string | null
          processo_baixado?: string | null
          processo_criado_pela_tst?: boolean
          processo_id?: string | null
          processo_outro_escritorio?: boolean
          pronto_em?: string | null
          pronto_por?: string | null
          provas_digitais?: string | null
          reclamada?: string | null
          reclamante?: string | null
          recorrente?: string | null
          recurso_bem_aparelhado?: boolean | null
          recurso_mal_aparelhado?: boolean | null
          recurso_terceiro?: boolean | null
          recurso_terceiros?: string | null
          relator?: string | null
          resultado_conhecido_nao_provido?: boolean | null
          resultado_conhecido_provido?: boolean | null
          resultado_nao_conhecido?: boolean | null
          resultado_outra?: string | null
          resultado_sem_transcendencia?: boolean | null
          revisar_lista_materias?: boolean | null
          risco_descricao?: string | null
          risco_midia?: string | null
          risco_nivel?: string | null
          segredo_justica?: boolean | null
          sem_nenhuma_materia_dossie?: boolean
          sem_pendencia?: boolean | null
          situacao_envio_carga_id?: string | null
          situacao_processo?: string | null
          somente_outra_materia?: boolean
          status?: string
          status_distribuicao?: string | null
          subcategoria?: string | null
          subida_em_massa?: boolean
          sustentacao_oral?: string | null
          tag_ids?: string[]
          tem_chance_exito_banco?: string | null
          tem_chance_exito_reclamante?: string | null
          tem_chance_exito_terceiro?: string | null
          tem_data_julgamento?: string | null
          tem_materias_dossie?: boolean
          tem_responsavel?: boolean
          tema?: string | null
          tipo_julgamento?: string | null
          tipo_recurso?: string | null
          tipo_recurso_auto?: boolean | null
          tipo_recurso_banco?: string | null
          tipo_recurso_reclamante?: string | null
          tipo_recurso_terceiro?: string | null
          transito_julgado?: boolean | null
          tribunal?: string | null
          turma?: string | null
          uf?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          aba_origem?: string | null
          acordo?: boolean | null
          advogados_internos?: string[]
          analisado?: boolean
          analisado_em?: string | null
          analisado_por?: string | null
          analise_quarteirizado?: string | null
          aparelhamento_banco?: string | null
          aparelhamento_reclamante?: string | null
          aparelhamento_terceiro?: string | null
          assunto?: string | null
          benner_atualizado?: boolean | null
          categoria?: string | null
          cejusc?: boolean | null
          centralizador?: string | null
          chance_exito?: string | null
          chance_exito_banco?: string | null
          chance_exito_reclamante?: string | null
          chance_exito_terceiro?: string | null
          comarca?: string | null
          confianca_transito?: number | null
          coordenacao_id?: string | null
          created_at?: string
          data_distribuicao?: string | null
          data_distribuicao_planilha?: string | null
          data_distribuicao_real?: string | null
          data_julgamento?: string | null
          data_publicacao_djen?: string | null
          data_transito_julgado?: string | null
          decisao_quarteirizado?: string | null
          distribuido_em?: string | null
          distribuido_por?: string | null
          dossie?: string | null
          em_analise?: boolean
          em_analise_em?: string | null
          em_analise_por?: string | null
          entrega_memoriais?: string | null
          entregue_em?: string | null
          entregue_por?: string | null
          equipe?: string | null
          erro_judit?: boolean
          execucao?: string | null
          fontes_importacao?: string[]
          ganhamos?: boolean | null
          honra?: string | null
          horario_julgamento?: string | null
          ia_campos_benner?: string[] | null
          ia_campos_distribuicao?: string[] | null
          ic_duplicado?: boolean
          id?: string
          importado_djen_em?: string | null
          ja_existia_antes_djen?: boolean | null
          judit_preenchido?: boolean | null
          judit_preenchido_em?: string | null
          judit_preenchido_por?: string | null
          juizo?: string | null
          materia_honra?: string | null
          materias_analise_banco?: Json | null
          materias_analise_reclamante?: Json | null
          materias_recurso_banco?: string | null
          materias_recurso_reclamante?: string | null
          materias_recurso_terceiro?: string | null
          midia_negativa?: string | null
          notas?: string | null
          objeto_padrao?: string | null
          observacao_advogado?: string | null
          observacao_distribuicao?: string | null
          observacoes?: string | null
          parte_recorrente_origem?: string | null
          pendencias_verificado_em?: string | null
          perdemos?: boolean | null
          posicao_relator_desfavoravel?: boolean | null
          posicao_relator_favoravel?: boolean | null
          posicao_turma_desfavoravel?: boolean | null
          posicao_turma_favoravel?: boolean | null
          prazo_entrega?: string | null
          problema_judit?: boolean
          problema_judit_em?: string | null
          problema_judit_por?: string | null
          processo?: string | null
          processo_baixado?: string | null
          processo_criado_pela_tst?: boolean
          processo_id?: string | null
          processo_outro_escritorio?: boolean
          pronto_em?: string | null
          pronto_por?: string | null
          provas_digitais?: string | null
          reclamada?: string | null
          reclamante?: string | null
          recorrente?: string | null
          recurso_bem_aparelhado?: boolean | null
          recurso_mal_aparelhado?: boolean | null
          recurso_terceiro?: boolean | null
          recurso_terceiros?: string | null
          relator?: string | null
          resultado_conhecido_nao_provido?: boolean | null
          resultado_conhecido_provido?: boolean | null
          resultado_nao_conhecido?: boolean | null
          resultado_outra?: string | null
          resultado_sem_transcendencia?: boolean | null
          revisar_lista_materias?: boolean | null
          risco_descricao?: string | null
          risco_midia?: string | null
          risco_nivel?: string | null
          segredo_justica?: boolean | null
          sem_nenhuma_materia_dossie?: boolean
          sem_pendencia?: boolean | null
          situacao_envio_carga_id?: string | null
          situacao_processo?: string | null
          somente_outra_materia?: boolean
          status?: string
          status_distribuicao?: string | null
          subcategoria?: string | null
          subida_em_massa?: boolean
          sustentacao_oral?: string | null
          tag_ids?: string[]
          tem_chance_exito_banco?: string | null
          tem_chance_exito_reclamante?: string | null
          tem_chance_exito_terceiro?: string | null
          tem_data_julgamento?: string | null
          tem_materias_dossie?: boolean
          tem_responsavel?: boolean
          tema?: string | null
          tipo_julgamento?: string | null
          tipo_recurso?: string | null
          tipo_recurso_auto?: boolean | null
          tipo_recurso_banco?: string | null
          tipo_recurso_reclamante?: string | null
          tipo_recurso_terceiro?: string | null
          transito_julgado?: boolean | null
          tribunal?: string | null
          turma?: string | null
          uf?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "dados_benner_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: false
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dados_benner_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dados_benner_situacao_envio_carga_id_fkey"
            columns: ["situacao_envio_carga_id"]
            isOneToOne: false
            referencedRelation: "situacoes_envio_carga"
            referencedColumns: ["id"]
          },
        ]
      }
      dados_benner_arquivados: {
        Row: {
          aba_origem: string | null
          arquivado_em: string
          arquivado_por: string | null
          coordenacao_id: string | null
          dados_benner_id: string
          dossie: string | null
          id: string
          motivo: string | null
          processo: string | null
          snapshot: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          aba_origem?: string | null
          arquivado_em?: string
          arquivado_por?: string | null
          coordenacao_id?: string | null
          dados_benner_id: string
          dossie?: string | null
          id?: string
          motivo?: string | null
          processo?: string | null
          snapshot: NonNullable<Json>
        }
        Update: {
          aba_origem?: string | null
          arquivado_em?: string
          arquivado_por?: string | null
          coordenacao_id?: string | null
          dados_benner_id?: string
          dossie?: string | null
          id?: string
          motivo?: string | null
          processo?: string | null
          snapshot?: NonNullable<Json>
        }
        Relationships: []
      }
      dados_benner_judit_temp: {
        Row: {
          aba_origem: string | null
          analise_quarteirizado: string | null
          aparelhamento_banco: string | null
          aparelhamento_reclamante: string | null
          benner_atualizado: boolean | null
          chance_exito: string | null
          chance_exito_banco: string | null
          chance_exito_reclamante: string | null
          confianca_transito: number | null
          coordenacao_id: string | null
          created_at: string | null
          data_distribuicao: string | null
          data_distribuicao_planilha: string | null
          data_distribuicao_real: string | null
          data_julgamento: string | null
          data_transito_julgado: string | null
          decisao_quarteirizado: string | null
          dossie: string | null
          entrega_memoriais: string | null
          equipe: string | null
          erro_judit: boolean | null
          execucao: string | null
          ganhamos: boolean | null
          honra: string | null
          horario_julgamento: string | null
          id: string | null
          judit_preenchido: boolean | null
          judit_preenchido_em: string | null
          judit_preenchido_por: string | null
          materia_honra: string | null
          materias_recurso_banco: string | null
          materias_recurso_reclamante: string | null
          midia_negativa: string | null
          notas: string | null
          observacao_advogado: string | null
          observacoes: string | null
          parte_recorrente_origem: string | null
          perdemos: boolean | null
          posicao_relator_desfavoravel: boolean | null
          posicao_relator_favoravel: boolean | null
          posicao_turma_desfavoravel: boolean | null
          posicao_turma_favoravel: boolean | null
          processo: string | null
          processo_baixado: string | null
          provas_digitais: string | null
          reclamada: string | null
          reclamante: string | null
          recorrente: string | null
          recurso_bem_aparelhado: boolean | null
          recurso_mal_aparelhado: boolean | null
          recurso_terceiros: string | null
          relator: string | null
          resultado_conhecido_nao_provido: boolean | null
          resultado_conhecido_provido: boolean | null
          resultado_nao_conhecido: boolean | null
          resultado_outra: string | null
          resultado_sem_transcendencia: boolean | null
          risco_descricao: string | null
          risco_midia: string | null
          situacao_processo: string | null
          status: string | null
          sustentacao_oral: string | null
          tem_data_julgamento: string | null
          tema: string | null
          tipo_julgamento: string | null
          tipo_recurso: string | null
          tipo_recurso_auto: boolean | null
          tipo_recurso_banco: string | null
          tipo_recurso_reclamante: string | null
          transito_julgado: boolean | null
          tribunal: string | null
          turma: string | null
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          aba_origem?: string | null
          analise_quarteirizado?: string | null
          aparelhamento_banco?: string | null
          aparelhamento_reclamante?: string | null
          benner_atualizado?: boolean | null
          chance_exito?: string | null
          chance_exito_banco?: string | null
          chance_exito_reclamante?: string | null
          confianca_transito?: number | null
          coordenacao_id?: string | null
          created_at?: string | null
          data_distribuicao?: string | null
          data_distribuicao_planilha?: string | null
          data_distribuicao_real?: string | null
          data_julgamento?: string | null
          data_transito_julgado?: string | null
          decisao_quarteirizado?: string | null
          dossie?: string | null
          entrega_memoriais?: string | null
          equipe?: string | null
          erro_judit?: boolean | null
          execucao?: string | null
          ganhamos?: boolean | null
          honra?: string | null
          horario_julgamento?: string | null
          id?: string | null
          judit_preenchido?: boolean | null
          judit_preenchido_em?: string | null
          judit_preenchido_por?: string | null
          materia_honra?: string | null
          materias_recurso_banco?: string | null
          materias_recurso_reclamante?: string | null
          midia_negativa?: string | null
          notas?: string | null
          observacao_advogado?: string | null
          observacoes?: string | null
          parte_recorrente_origem?: string | null
          perdemos?: boolean | null
          posicao_relator_desfavoravel?: boolean | null
          posicao_relator_favoravel?: boolean | null
          posicao_turma_desfavoravel?: boolean | null
          posicao_turma_favoravel?: boolean | null
          processo?: string | null
          processo_baixado?: string | null
          provas_digitais?: string | null
          reclamada?: string | null
          reclamante?: string | null
          recorrente?: string | null
          recurso_bem_aparelhado?: boolean | null
          recurso_mal_aparelhado?: boolean | null
          recurso_terceiros?: string | null
          relator?: string | null
          resultado_conhecido_nao_provido?: boolean | null
          resultado_conhecido_provido?: boolean | null
          resultado_nao_conhecido?: boolean | null
          resultado_outra?: string | null
          resultado_sem_transcendencia?: boolean | null
          risco_descricao?: string | null
          risco_midia?: string | null
          situacao_processo?: string | null
          status?: string | null
          sustentacao_oral?: string | null
          tem_data_julgamento?: string | null
          tema?: string | null
          tipo_julgamento?: string | null
          tipo_recurso?: string | null
          tipo_recurso_auto?: boolean | null
          tipo_recurso_banco?: string | null
          tipo_recurso_reclamante?: string | null
          transito_julgado?: boolean | null
          tribunal?: string | null
          turma?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          aba_origem?: string | null
          analise_quarteirizado?: string | null
          aparelhamento_banco?: string | null
          aparelhamento_reclamante?: string | null
          benner_atualizado?: boolean | null
          chance_exito?: string | null
          chance_exito_banco?: string | null
          chance_exito_reclamante?: string | null
          confianca_transito?: number | null
          coordenacao_id?: string | null
          created_at?: string | null
          data_distribuicao?: string | null
          data_distribuicao_planilha?: string | null
          data_distribuicao_real?: string | null
          data_julgamento?: string | null
          data_transito_julgado?: string | null
          decisao_quarteirizado?: string | null
          dossie?: string | null
          entrega_memoriais?: string | null
          equipe?: string | null
          erro_judit?: boolean | null
          execucao?: string | null
          ganhamos?: boolean | null
          honra?: string | null
          horario_julgamento?: string | null
          id?: string | null
          judit_preenchido?: boolean | null
          judit_preenchido_em?: string | null
          judit_preenchido_por?: string | null
          materia_honra?: string | null
          materias_recurso_banco?: string | null
          materias_recurso_reclamante?: string | null
          midia_negativa?: string | null
          notas?: string | null
          observacao_advogado?: string | null
          observacoes?: string | null
          parte_recorrente_origem?: string | null
          perdemos?: boolean | null
          posicao_relator_desfavoravel?: boolean | null
          posicao_relator_favoravel?: boolean | null
          posicao_turma_desfavoravel?: boolean | null
          posicao_turma_favoravel?: boolean | null
          processo?: string | null
          processo_baixado?: string | null
          provas_digitais?: string | null
          reclamada?: string | null
          reclamante?: string | null
          recorrente?: string | null
          recurso_bem_aparelhado?: boolean | null
          recurso_mal_aparelhado?: boolean | null
          recurso_terceiros?: string | null
          relator?: string | null
          resultado_conhecido_nao_provido?: boolean | null
          resultado_conhecido_provido?: boolean | null
          resultado_nao_conhecido?: boolean | null
          resultado_outra?: string | null
          resultado_sem_transcendencia?: boolean | null
          risco_descricao?: string | null
          risco_midia?: string | null
          situacao_processo?: string | null
          status?: string | null
          sustentacao_oral?: string | null
          tem_data_julgamento?: string | null
          tema?: string | null
          tipo_julgamento?: string | null
          tipo_recurso?: string | null
          tipo_recurso_auto?: boolean | null
          tipo_recurso_banco?: string | null
          tipo_recurso_reclamante?: string | null
          transito_julgado?: boolean | null
          tribunal?: string | null
          turma?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      dados_benner_judit_temp_responsaveis: {
        Row: {
          created_at: string | null
          dados_benner_id: string | null
          id: string | null
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          dados_benner_id?: string | null
          id?: string | null
          usuario_id?: string | null
        }
        Update: {
          created_at?: string | null
          dados_benner_id?: string | null
          id?: string | null
          usuario_id?: string | null
        }
        Relationships: []
      }
      dados_benner_processo_tags: {
        Row: {
          created_at: string
          created_by: string | null
          dado_benner_id: string
          tag_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          dado_benner_id: string
          tag_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          dado_benner_id?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dados_benner_processo_tags_dado_benner_id_fkey"
            columns: ["dado_benner_id"]
            isOneToOne: false
            referencedRelation: "dados_benner"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dados_benner_processo_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "processo_tags_catalogo"
            referencedColumns: ["id"]
          },
        ]
      }
      dados_benner_responsaveis: {
        Row: {
          created_at: string
          dados_benner_id: string
          id: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dados_benner_id: string
          id?: string
          usuario_id: string
        }
        Update: {
          created_at?: string
          dados_benner_id?: string
          id?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dados_benner_responsaveis_dados_benner_id_fkey"
            columns: ["dados_benner_id"]
            isOneToOne: false
            referencedRelation: "dados_benner"
            referencedColumns: ["id"]
          },
        ]
      }
      depositos_recursais: {
        Row: {
          created_at: string
          criado_por: string | null
          data_pagamento: string
          id: string
          observacoes: string | null
          processo_id: string
          titulo: string
          updated_at: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          criado_por?: string | null
          data_pagamento: string
          id?: string
          observacoes?: string | null
          processo_id: string
          titulo: string
          updated_at?: string
          valor?: number
        }
        Update: {
          created_at?: string
          criado_por?: string | null
          data_pagamento?: string
          id?: string
          observacoes?: string | null
          processo_id?: string
          titulo?: string
          updated_at?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "depositos_recursais_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
        ]
      }
      distribuicoes_encontradas: {
        Row: {
          assunto: string | null
          classe: string | null
          created_at: string
          dados_completos: Json | null
          data_distribuicao: string | null
          id: string
          monitoramento_id: string
          numero_processo: string
          polo_ativo: string | null
          polo_passivo: string | null
          processo_id: string | null
          status: string
          tribunal: string | null
          vara: string | null
        }
        ComputedFields: never
        Insert: {
          assunto?: string | null
          classe?: string | null
          created_at?: string
          dados_completos?: Json | null
          data_distribuicao?: string | null
          id?: string
          monitoramento_id: string
          numero_processo: string
          polo_ativo?: string | null
          polo_passivo?: string | null
          processo_id?: string | null
          status?: string
          tribunal?: string | null
          vara?: string | null
        }
        Update: {
          assunto?: string | null
          classe?: string | null
          created_at?: string
          dados_completos?: Json | null
          data_distribuicao?: string | null
          id?: string
          monitoramento_id?: string
          numero_processo?: string
          polo_ativo?: string | null
          polo_passivo?: string | null
          processo_id?: string | null
          status?: string
          tribunal?: string | null
          vara?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "distribuicoes_encontradas_monitoramento_id_fkey"
            columns: ["monitoramento_id"]
            isOneToOne: false
            referencedRelation: "monitoramentos_distribuicao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "distribuicoes_encontradas_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
        ]
      }
      distribuicoes_tst_arquivada_2026_06: {
        Row: {
          aba_origem: string | null
          aparelhamento_banco: string | null
          aparelhamento_reclamante: string | null
          aparelhamento_terceiro: string | null
          benner_atualizado: boolean | null
          chance_exito_banco: string | null
          chance_exito_reclamante: string | null
          chance_exito_terceiro: string | null
          created_at: string
          data_distribuicao: string | null
          decisao_quarteirizado: string | null
          dossie: string | null
          equipe: string | null
          execucao: string | null
          honra: string | null
          id: string
          judit_preenchido: boolean
          judit_preenchido_em: string | null
          judit_preenchido_por: string | null
          materias_recurso_banco: string | null
          materias_recurso_reclamante: string | null
          materias_recurso_terceiro: string | null
          midia_negativa: string | null
          parte_recorrente: string | null
          processo_id: string
          processo_numero: string
          reclamada: string | null
          reclamante: string | null
          recurso_terceiros: string | null
          relator: string | null
          relator_favorabilidade: string | null
          tema: string | null
          tipo_recurso_banco: string | null
          tipo_recurso_reclamante: string | null
          tipo_recurso_terceiro: string | null
          transito_julgado: boolean | null
          turma: string | null
          turma_favorabilidade: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aba_origem?: string | null
          aparelhamento_banco?: string | null
          aparelhamento_reclamante?: string | null
          aparelhamento_terceiro?: string | null
          benner_atualizado?: boolean | null
          chance_exito_banco?: string | null
          chance_exito_reclamante?: string | null
          chance_exito_terceiro?: string | null
          created_at?: string
          data_distribuicao?: string | null
          decisao_quarteirizado?: string | null
          dossie?: string | null
          equipe?: string | null
          execucao?: string | null
          honra?: string | null
          id?: string
          judit_preenchido?: boolean
          judit_preenchido_em?: string | null
          judit_preenchido_por?: string | null
          materias_recurso_banco?: string | null
          materias_recurso_reclamante?: string | null
          materias_recurso_terceiro?: string | null
          midia_negativa?: string | null
          parte_recorrente?: string | null
          processo_id: string
          processo_numero: string
          reclamada?: string | null
          reclamante?: string | null
          recurso_terceiros?: string | null
          relator?: string | null
          relator_favorabilidade?: string | null
          tema?: string | null
          tipo_recurso_banco?: string | null
          tipo_recurso_reclamante?: string | null
          tipo_recurso_terceiro?: string | null
          transito_julgado?: boolean | null
          turma?: string | null
          turma_favorabilidade?: string | null
          updated_at?: string
        }
        Update: {
          aba_origem?: string | null
          aparelhamento_banco?: string | null
          aparelhamento_reclamante?: string | null
          aparelhamento_terceiro?: string | null
          benner_atualizado?: boolean | null
          chance_exito_banco?: string | null
          chance_exito_reclamante?: string | null
          chance_exito_terceiro?: string | null
          created_at?: string
          data_distribuicao?: string | null
          decisao_quarteirizado?: string | null
          dossie?: string | null
          equipe?: string | null
          execucao?: string | null
          honra?: string | null
          id?: string
          judit_preenchido?: boolean
          judit_preenchido_em?: string | null
          judit_preenchido_por?: string | null
          materias_recurso_banco?: string | null
          materias_recurso_reclamante?: string | null
          materias_recurso_terceiro?: string | null
          midia_negativa?: string | null
          parte_recorrente?: string | null
          processo_id?: string
          processo_numero?: string
          reclamada?: string | null
          reclamante?: string | null
          recurso_terceiros?: string | null
          relator?: string | null
          relator_favorabilidade?: string | null
          tema?: string | null
          tipo_recurso_banco?: string | null
          tipo_recurso_reclamante?: string | null
          tipo_recurso_terceiro?: string | null
          transito_julgado?: boolean | null
          turma?: string | null
          turma_favorabilidade?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "distribuicoes_tst_judit_preenchido_por_fkey"
            columns: ["judit_preenchido_por"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "distribuicoes_tst_judit_preenchido_por_fkey"
            columns: ["judit_preenchido_por"]
            isOneToOne: false
            referencedRelation: "profiles_basic"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "distribuicoes_tst_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
        ]
      }
      dj_estaduais_conteudo: {
        Row: {
          conteudo_texto: string
          created_at: string
          id: string
          pagina: number
          pdf_id: string
          processos_detectados: string[]
        }
        ComputedFields: never
        Insert: {
          conteudo_texto: string
          created_at?: string
          id?: string
          pagina: number
          pdf_id: string
          processos_detectados?: string[]
        }
        Update: {
          conteudo_texto?: string
          created_at?: string
          id?: string
          pagina?: number
          pdf_id?: string
          processos_detectados?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "dj_estaduais_conteudo_pdf_id_fkey"
            columns: ["pdf_id"]
            isOneToOne: false
            referencedRelation: "dj_estaduais_pdfs"
            referencedColumns: ["id"]
          },
        ]
      }
      dj_estaduais_pdfs: {
        Row: {
          baixado_em: string | null
          caderno: string
          created_at: string
          data_publicacao: string
          erro_mensagem: string | null
          id: string
          processado_em: string | null
          status: string
          storage_path: string | null
          total_paginas: number | null
          tribunal: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          baixado_em?: string | null
          caderno?: string
          created_at?: string
          data_publicacao: string
          erro_mensagem?: string | null
          id?: string
          processado_em?: string | null
          status?: string
          storage_path?: string | null
          total_paginas?: number | null
          tribunal: string
          updated_at?: string
        }
        Update: {
          baixado_em?: string | null
          caderno?: string
          created_at?: string
          data_publicacao?: string
          erro_mensagem?: string | null
          id?: string
          processado_em?: string | null
          status?: string
          storage_path?: string | null
          total_paginas?: number | null
          tribunal?: string
          updated_at?: string
        }
        Relationships: []
      }
      dje_conteudo_indexado: {
        Row: {
          conteudo_texto: string
          created_at: string
          id: string
          pagina: number
          pdf_id: string
          processos_detectados: string[] | null
        }
        ComputedFields: never
        Insert: {
          conteudo_texto: string
          created_at?: string
          id?: string
          pagina: number
          pdf_id: string
          processos_detectados?: string[] | null
        }
        Update: {
          conteudo_texto?: string
          created_at?: string
          id?: string
          pagina?: number
          pdf_id?: string
          processos_detectados?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "dje_conteudo_indexado_pdf_id_fkey"
            columns: ["pdf_id"]
            isOneToOne: false
            referencedRelation: "dje_pdfs_diarios"
            referencedColumns: ["id"]
          },
        ]
      }
      dje_pdfs_diarios: {
        Row: {
          caderno: string | null
          created_at: string
          data_publicacao: string
          erro_mensagem: string | null
          id: string
          processado_em: string | null
          status: string
          storage_path: string | null
          tamanho_bytes: number | null
          total_paginas: number | null
          tribunal: string
          url_origem: string | null
        }
        ComputedFields: never
        Insert: {
          caderno?: string | null
          created_at?: string
          data_publicacao: string
          erro_mensagem?: string | null
          id?: string
          processado_em?: string | null
          status?: string
          storage_path?: string | null
          tamanho_bytes?: number | null
          total_paginas?: number | null
          tribunal: string
          url_origem?: string | null
        }
        Update: {
          caderno?: string | null
          created_at?: string
          data_publicacao?: string
          erro_mensagem?: string | null
          id?: string
          processado_em?: string | null
          status?: string
          storage_path?: string | null
          tamanho_bytes?: number | null
          total_paginas?: number | null
          tribunal?: string
          url_origem?: string | null
        }
        Relationships: []
      }
      dje_resultados_busca: {
        Row: {
          conteudo_id: string
          contexto: string | null
          created_at: string
          id: string
          monitoramento_id: string | null
          origem: string
          pagina: number | null
          processo_numero: string | null
          termo_encontrado: string
        }
        ComputedFields: never
        Insert: {
          conteudo_id: string
          contexto?: string | null
          created_at?: string
          id?: string
          monitoramento_id?: string | null
          origem?: string
          pagina?: number | null
          processo_numero?: string | null
          termo_encontrado: string
        }
        Update: {
          conteudo_id?: string
          contexto?: string | null
          created_at?: string
          id?: string
          monitoramento_id?: string | null
          origem?: string
          pagina?: number | null
          processo_numero?: string | null
          termo_encontrado?: string
        }
        Relationships: [
          {
            foreignKeyName: "dje_resultados_busca_conteudo_id_fkey"
            columns: ["conteudo_id"]
            isOneToOne: false
            referencedRelation: "dje_conteudo_indexado"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dje_resultados_busca_monitoramento_id_fkey"
            columns: ["monitoramento_id"]
            isOneToOne: false
            referencedRelation: "monitoramentos_djen"
            referencedColumns: ["id"]
          },
        ]
      }
      djen_cadernos: {
        Row: {
          created_at: string
          data: string
          duracao_ms: number | null
          erro: string | null
          id: string
          meio: string
          solicitado_por: string | null
          status: string
          tamanho_bytes: number | null
          tentativas: number
          total_comunicacoes: number | null
          tribunal: string
          updated_at: string
          url_arquivo: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data: string
          duracao_ms?: number | null
          erro?: string | null
          id?: string
          meio?: string
          solicitado_por?: string | null
          status?: string
          tamanho_bytes?: number | null
          tentativas?: number
          total_comunicacoes?: number | null
          tribunal: string
          updated_at?: string
          url_arquivo?: string | null
        }
        Update: {
          created_at?: string
          data?: string
          duracao_ms?: number | null
          erro?: string | null
          id?: string
          meio?: string
          solicitado_por?: string | null
          status?: string
          tamanho_bytes?: number | null
          tentativas?: number
          total_comunicacoes?: number | null
          tribunal?: string
          updated_at?: string
          url_arquivo?: string | null
        }
        Relationships: []
      }
      djen_cadernos_comunicacoes: {
        Row: {
          advogados: string | null
          caderno_id: string
          comunicacao_id: string | null
          created_at: string
          data_disponibilizacao: string | null
          id: string
          numero_digitos: string | null
          numero_processo: string | null
          orgao: string | null
          partes: string | null
          texto: string | null
          tipo: string | null
        }
        ComputedFields: never
        Insert: {
          advogados?: string | null
          caderno_id: string
          comunicacao_id?: string | null
          created_at?: string
          data_disponibilizacao?: string | null
          id?: string
          numero_digitos?: string | null
          numero_processo?: string | null
          orgao?: string | null
          partes?: string | null
          texto?: string | null
          tipo?: string | null
        }
        Update: {
          advogados?: string | null
          caderno_id?: string
          comunicacao_id?: string | null
          created_at?: string
          data_disponibilizacao?: string | null
          id?: string
          numero_digitos?: string | null
          numero_processo?: string | null
          orgao?: string | null
          partes?: string | null
          texto?: string | null
          tipo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "djen_cadernos_comunicacoes_caderno_id_fkey"
            columns: ["caderno_id"]
            isOneToOne: false
            referencedRelation: "djen_cadernos"
            referencedColumns: ["id"]
          },
        ]
      }
      djen_cadernos_tentativas: {
        Row: {
          caderno_id: string
          created_at: string
          http_status: number | null
          id: string
          mensagem: string | null
          sucesso: boolean
          via: string | null
        }
        ComputedFields: never
        Insert: {
          caderno_id: string
          created_at?: string
          http_status?: number | null
          id?: string
          mensagem?: string | null
          sucesso?: boolean
          via?: string | null
        }
        Update: {
          caderno_id?: string
          created_at?: string
          http_status?: number | null
          id?: string
          mensagem?: string | null
          sucesso?: boolean
          via?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "djen_cadernos_tentativas_caderno_id_fkey"
            columns: ["caderno_id"]
            isOneToOne: false
            referencedRelation: "djen_cadernos"
            referencedColumns: ["id"]
          },
        ]
      }
      djen_diario_index: {
        Row: {
          atualizado_em: string | null
          cancelado: boolean | null
          diario_ymd: string
          erro_mensagem: string | null
          id: string
          started_at: string | null
          status: string
          total_publicacoes: number | null
          total_tribunais: number | null
          tribunais_processados: number | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          cancelado?: boolean | null
          diario_ymd: string
          erro_mensagem?: string | null
          id?: string
          started_at?: string | null
          status?: string
          total_publicacoes?: number | null
          total_tribunais?: number | null
          tribunais_processados?: number | null
        }
        Update: {
          atualizado_em?: string | null
          cancelado?: boolean | null
          diario_ymd?: string
          erro_mensagem?: string | null
          id?: string
          started_at?: string | null
          status?: string
          total_publicacoes?: number | null
          total_tribunais?: number | null
          tribunais_processados?: number | null
        }
        Relationships: []
      }
      djen_diario_index_requests: {
        Row: {
          data_ymd: string
          erro_mensagem: string | null
          finished_at: string | null
          id: string
          requested_at: string
          requested_by: string | null
          started_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          data_ymd: string
          erro_mensagem?: string | null
          finished_at?: string | null
          id?: string
          requested_at?: string
          requested_by?: string | null
          started_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          data_ymd?: string
          erro_mensagem?: string | null
          finished_at?: string | null
          id?: string
          requested_at?: string
          requested_by?: string | null
          started_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      djen_diario_index_tribunais: {
        Row: {
          atualizado_em: string | null
          diario_ymd: string
          erro_mensagem: string | null
          max_pages: number | null
          paginas_processadas: number | null
          status: string
          tribunal: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          diario_ymd: string
          erro_mensagem?: string | null
          max_pages?: number | null
          paginas_processadas?: number | null
          status?: string
          tribunal: string
        }
        Update: {
          atualizado_em?: string | null
          diario_ymd?: string
          erro_mensagem?: string | null
          max_pages?: number | null
          paginas_processadas?: number | null
          status?: string
          tribunal?: string
        }
        Relationships: []
      }
      djen_diario_publicacoes: {
        Row: {
          conteudo: string
          conteudo_tsv: unknown
          created_at: string | null
          data_disponibilizacao: string | null
          data_publicacao: string | null
          diario_ymd: string
          hash_global: string
          id: string
          processo_numero: string | null
          raw_json: Json | null
          tribunal: string | null
        }
        ComputedFields: never
        Insert: {
          conteudo: string
          conteudo_tsv?: unknown
          created_at?: string | null
          data_disponibilizacao?: string | null
          data_publicacao?: string | null
          diario_ymd: string
          hash_global: string
          id?: string
          processo_numero?: string | null
          raw_json?: Json | null
          tribunal?: string | null
        }
        Update: {
          conteudo?: string
          conteudo_tsv?: unknown
          created_at?: string | null
          data_disponibilizacao?: string | null
          data_publicacao?: string | null
          diario_ymd?: string
          hash_global?: string
          id?: string
          processo_numero?: string | null
          raw_json?: Json | null
          tribunal?: string | null
        }
        Relationships: []
      }
      djen_lotes: {
        Row: {
          created_at: string
          descartadas: number | null
          duplicatas: number | null
          duracao_segundos: number | null
          erro_mensagem: string | null
          erros: number | null
          finalizado_em: string | null
          id: string
          iniciado_em: string
          lote_numero: number
          novas: number | null
          offset_final: number
          offset_inicial: number
          processados: number | null
          run_id: string
          status: string
          total_paginas: number | null
          total_resultados: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          descartadas?: number | null
          duplicatas?: number | null
          duracao_segundos?: number | null
          erro_mensagem?: string | null
          erros?: number | null
          finalizado_em?: string | null
          id?: string
          iniciado_em?: string
          lote_numero: number
          novas?: number | null
          offset_final: number
          offset_inicial: number
          processados?: number | null
          run_id: string
          status?: string
          total_paginas?: number | null
          total_resultados?: number | null
        }
        Update: {
          created_at?: string
          descartadas?: number | null
          duplicatas?: number | null
          duracao_segundos?: number | null
          erro_mensagem?: string | null
          erros?: number | null
          finalizado_em?: string | null
          id?: string
          iniciado_em?: string
          lote_numero?: number
          novas?: number | null
          offset_final?: number
          offset_inicial?: number
          processados?: number | null
          run_id?: string
          status?: string
          total_paginas?: number | null
          total_resultados?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "djen_lotes_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "djen_runs"
            referencedColumns: ["run_id"]
          },
        ]
      }
      djen_proxy_pool: {
        Row: {
          base_url: string
          cert_dias_restantes: number | null
          cert_expira_em: string | null
          created_at: string
          criado_por: string | null
          enabled: boolean
          id: string
          label: string
          latencia_ms: number | null
          pool_enabled_global: boolean
          saude_motivo: string | null
          saude_status: string | null
          token: string
          ultima_checagem_em: string | null
          ultimo_alerta_cert_em: string | null
          ultimo_alerta_offline_em: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          base_url: string
          cert_dias_restantes?: number | null
          cert_expira_em?: string | null
          created_at?: string
          criado_por?: string | null
          enabled?: boolean
          id?: string
          label: string
          latencia_ms?: number | null
          pool_enabled_global?: boolean
          saude_motivo?: string | null
          saude_status?: string | null
          token: string
          ultima_checagem_em?: string | null
          ultimo_alerta_cert_em?: string | null
          ultimo_alerta_offline_em?: string | null
          updated_at?: string
        }
        Update: {
          base_url?: string
          cert_dias_restantes?: number | null
          cert_expira_em?: string | null
          created_at?: string
          criado_por?: string | null
          enabled?: boolean
          id?: string
          label?: string
          latencia_ms?: number | null
          pool_enabled_global?: boolean
          saude_motivo?: string | null
          saude_status?: string | null
          token?: string
          ultima_checagem_em?: string | null
          ultimo_alerta_cert_em?: string | null
          ultimo_alerta_offline_em?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      djen_runs: {
        Row: {
          created_at: string
          descartadas: number | null
          duplicatas: number | null
          duracao_segundos: number | null
          erros: number | null
          finalizado_em: string | null
          id: string
          iniciado_em: string
          motivo_erro: string | null
          novas: number | null
          processados: number | null
          retry_count: number | null
          run_id: string
          status: string
          total_monitoramentos: number | null
          total_paginas: number | null
          total_resultados: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          descartadas?: number | null
          duplicatas?: number | null
          duracao_segundos?: number | null
          erros?: number | null
          finalizado_em?: string | null
          id?: string
          iniciado_em?: string
          motivo_erro?: string | null
          novas?: number | null
          processados?: number | null
          retry_count?: number | null
          run_id: string
          status?: string
          total_monitoramentos?: number | null
          total_paginas?: number | null
          total_resultados?: number | null
        }
        Update: {
          created_at?: string
          descartadas?: number | null
          duplicatas?: number | null
          duracao_segundos?: number | null
          erros?: number | null
          finalizado_em?: string | null
          id?: string
          iniciado_em?: string
          motivo_erro?: string | null
          novas?: number | null
          processados?: number | null
          retry_count?: number | null
          run_id?: string
          status?: string
          total_monitoramentos?: number | null
          total_paginas?: number | null
          total_resultados?: number | null
        }
        Relationships: []
      }
      djen_tribunais_lote: {
        Row: {
          created_at: string
          descartadas: number | null
          duplicatas: number | null
          id: string
          lote_id: string
          novas: number | null
          paginas: number | null
          resultados: number | null
          run_id: string
          termos_buscados: number | null
          tribunal: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          descartadas?: number | null
          duplicatas?: number | null
          id?: string
          lote_id: string
          novas?: number | null
          paginas?: number | null
          resultados?: number | null
          run_id: string
          termos_buscados?: number | null
          tribunal: string
        }
        Update: {
          created_at?: string
          descartadas?: number | null
          duplicatas?: number | null
          id?: string
          lote_id?: string
          novas?: number | null
          paginas?: number | null
          resultados?: number | null
          run_id?: string
          termos_buscados?: number | null
          tribunal?: string
        }
        Relationships: [
          {
            foreignKeyName: "djen_tribunais_lote_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "djen_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "djen_tribunais_lote_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "djen_runs"
            referencedColumns: ["run_id"]
          },
        ]
      }
      documentos: {
        Row: {
          analisado_ia: boolean | null
          audiencia_id: string | null
          categoria: string | null
          confianca_ia: string | null
          conteudo_extraido: string | null
          created_at: string
          descricao: string | null
          evento_id: string | null
          id: string
          nome: string
          paginas_extraidas: number | null
          pasta_id: string | null
          processo_id: string | null
          tags: string[] | null
          tamanho_bytes: number | null
          tarefa_id: string | null
          texto_completo_indexado: boolean | null
          tipo: string | null
          tipo_documento: string | null
          uploaded_by: string | null
          url: string | null
        }
        ComputedFields: never
        Insert: {
          analisado_ia?: boolean | null
          audiencia_id?: string | null
          categoria?: string | null
          confianca_ia?: string | null
          conteudo_extraido?: string | null
          created_at?: string
          descricao?: string | null
          evento_id?: string | null
          id?: string
          nome: string
          paginas_extraidas?: number | null
          pasta_id?: string | null
          processo_id?: string | null
          tags?: string[] | null
          tamanho_bytes?: number | null
          tarefa_id?: string | null
          texto_completo_indexado?: boolean | null
          tipo?: string | null
          tipo_documento?: string | null
          uploaded_by?: string | null
          url?: string | null
        }
        Update: {
          analisado_ia?: boolean | null
          audiencia_id?: string | null
          categoria?: string | null
          confianca_ia?: string | null
          conteudo_extraido?: string | null
          created_at?: string
          descricao?: string | null
          evento_id?: string | null
          id?: string
          nome?: string
          paginas_extraidas?: number | null
          pasta_id?: string | null
          processo_id?: string | null
          tags?: string[] | null
          tamanho_bytes?: number | null
          tarefa_id?: string | null
          texto_completo_indexado?: boolean | null
          tipo?: string | null
          tipo_documento?: string | null
          uploaded_by?: string | null
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "documentos_audiencia_id_fkey"
            columns: ["audiencia_id"]
            isOneToOne: false
            referencedRelation: "audiencias_detectadas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documentos_evento_id_fkey"
            columns: ["evento_id"]
            isOneToOne: false
            referencedRelation: "eventos_agenda"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documentos_pasta_id_fkey"
            columns: ["pasta_id"]
            isOneToOne: false
            referencedRelation: "pastas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documentos_prazo_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "tarefas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documentos_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documentos_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documentos_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles_basic"
            referencedColumns: ["id"]
          },
        ]
      }
      documentos_texto_indexado: {
        Row: {
          conteudo_texto: string
          created_at: string
          documento_id: string
          id: string
          pagina: number
          processo_id: string
        }
        ComputedFields: never
        Insert: {
          conteudo_texto: string
          created_at?: string
          documento_id: string
          id?: string
          pagina: number
          processo_id: string
        }
        Update: {
          conteudo_texto?: string
          created_at?: string
          documento_id?: string
          id?: string
          pagina?: number
          processo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "documentos_texto_indexado_documento_id_fkey"
            columns: ["documento_id"]
            isOneToOne: false
            referencedRelation: "documentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documentos_texto_indexado_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
        ]
      }
      equipes_tst: {
        Row: {
          created_at: string
          criado_por: string | null
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          criado_por?: string | null
          id?: string
          nome: string
        }
        Update: {
          created_at?: string
          criado_por?: string | null
          id?: string
          nome?: string
        }
        Relationships: []
      }
      etiquetas: {
        Row: {
          ativo: boolean
          cliente_id: string | null
          coordenacao_id: string
          cor: string
          created_at: string
          created_by: string | null
          id: string
          modulos: string[]
          nome: string
          ordem: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          cliente_id?: string | null
          coordenacao_id: string
          cor?: string
          created_at?: string
          created_by?: string | null
          id?: string
          modulos?: string[]
          nome: string
          ordem?: number
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          cliente_id?: string | null
          coordenacao_id?: string
          cor?: string
          created_at?: string
          created_by?: string | null
          id?: string
          modulos?: string[]
          nome?: string
          ordem?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "etiquetas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "etiquetas_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: false
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      etiquetas_itens: {
        Row: {
          created_at: string
          created_by: string | null
          entidade: string
          entidade_id: string
          etiqueta_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          entidade: string
          entidade_id: string
          etiqueta_id: string
          id?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          entidade?: string
          entidade_id?: string
          etiqueta_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "etiquetas_itens_etiqueta_id_fkey"
            columns: ["etiqueta_id"]
            isOneToOne: false
            referencedRelation: "etiquetas"
            referencedColumns: ["id"]
          },
        ]
      }
      evento_envolvidos: {
        Row: {
          created_at: string
          evento_id: string
          id: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          evento_id: string
          id?: string
          usuario_id: string
        }
        Update: {
          created_at?: string
          evento_id?: string
          id?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "evento_envolvidos_evento_id_fkey"
            columns: ["evento_id"]
            isOneToOne: false
            referencedRelation: "eventos_agenda"
            referencedColumns: ["id"]
          },
        ]
      }
      evento_processos: {
        Row: {
          created_at: string
          evento_id: string
          processo_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          evento_id: string
          processo_id: string
        }
        Update: {
          created_at?: string
          evento_id?: string
          processo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "evento_processos_evento_id_fkey"
            columns: ["evento_id"]
            isOneToOne: false
            referencedRelation: "eventos_agenda"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evento_processos_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
        ]
      }
      evento_responsaveis: {
        Row: {
          created_at: string
          evento_id: string
          id: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          evento_id: string
          id?: string
          usuario_id: string
        }
        Update: {
          created_at?: string
          evento_id?: string
          id?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "evento_responsaveis_evento_id_fkey"
            columns: ["evento_id"]
            isOneToOne: false
            referencedRelation: "eventos_agenda"
            referencedColumns: ["id"]
          },
        ]
      }
      eventos_agenda: {
        Row: {
          concluido_em: string | null
          coordenacao_id: string | null
          created_at: string
          criado_por: string
          data_fim: string | null
          data_inicio: string
          descricao: string | null
          dia_inteiro: boolean | null
          enviar_whatsapp: boolean
          grupo_parcelas: string | null
          id: string
          identificador_externo: string | null
          lembrete_data: string | null
          lembrete_dias: number | null
          lembrete_uteis: boolean
          lembretes_personalizados: Json | null
          local: string | null
          modalidade: string | null
          numero_parcela: number | null
          origem: string | null
          processo_id: string | null
          recorrencia_ate: string | null
          recorrencia_dias_semana: number[] | null
          recorrencia_fim: string | null
          recorrencia_intervalo: number | null
          recorrencia_rrule: string | null
          recorrencia_tipo: string | null
          recorrente: boolean | null
          status: string
          tipo: string
          titulo: string
          total_parcelas: number | null
          updated_at: string
          valor_parcela: number | null
        }
        ComputedFields: never
        Insert: {
          concluido_em?: string | null
          coordenacao_id?: string | null
          created_at?: string
          criado_por: string
          data_fim?: string | null
          data_inicio: string
          descricao?: string | null
          dia_inteiro?: boolean | null
          enviar_whatsapp?: boolean
          grupo_parcelas?: string | null
          id?: string
          identificador_externo?: string | null
          lembrete_data?: string | null
          lembrete_dias?: number | null
          lembrete_uteis?: boolean
          lembretes_personalizados?: Json | null
          local?: string | null
          modalidade?: string | null
          numero_parcela?: number | null
          origem?: string | null
          processo_id?: string | null
          recorrencia_ate?: string | null
          recorrencia_dias_semana?: number[] | null
          recorrencia_fim?: string | null
          recorrencia_intervalo?: number | null
          recorrencia_rrule?: string | null
          recorrencia_tipo?: string | null
          recorrente?: boolean | null
          status?: string
          tipo?: string
          titulo: string
          total_parcelas?: number | null
          updated_at?: string
          valor_parcela?: number | null
        }
        Update: {
          concluido_em?: string | null
          coordenacao_id?: string | null
          created_at?: string
          criado_por?: string
          data_fim?: string | null
          data_inicio?: string
          descricao?: string | null
          dia_inteiro?: boolean | null
          enviar_whatsapp?: boolean
          grupo_parcelas?: string | null
          id?: string
          identificador_externo?: string | null
          lembrete_data?: string | null
          lembrete_dias?: number | null
          lembrete_uteis?: boolean
          lembretes_personalizados?: Json | null
          local?: string | null
          modalidade?: string | null
          numero_parcela?: number | null
          origem?: string | null
          processo_id?: string | null
          recorrencia_ate?: string | null
          recorrencia_dias_semana?: number[] | null
          recorrencia_fim?: string | null
          recorrencia_intervalo?: number | null
          recorrencia_rrule?: string | null
          recorrencia_tipo?: string | null
          recorrente?: boolean | null
          status?: string
          tipo?: string
          titulo?: string
          total_parcelas?: number | null
          updated_at?: string
          valor_parcela?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "eventos_agenda_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: false
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eventos_agenda_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
        ]
      }
      execucoes_acompanhamento_especial: {
        Row: {
          created_at: string
          detalhes: Json | null
          disparo: string
          duracao_ms: number | null
          erro: string | null
          finalizado_em: string | null
          id: string
          iniciado_em: string
          invocado_por: string | null
          slot: number | null
          status: string
          total_erros: number
          total_novos_eventos: number
          total_processos: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detalhes?: Json | null
          disparo?: string
          duracao_ms?: number | null
          erro?: string | null
          finalizado_em?: string | null
          id?: string
          iniciado_em?: string
          invocado_por?: string | null
          slot?: number | null
          status?: string
          total_erros?: number
          total_novos_eventos?: number
          total_processos?: number
        }
        Update: {
          created_at?: string
          detalhes?: Json | null
          disparo?: string
          duracao_ms?: number | null
          erro?: string | null
          finalizado_em?: string | null
          id?: string
          iniciado_em?: string
          invocado_por?: string | null
          slot?: number | null
          status?: string
          total_erros?: number
          total_novos_eventos?: number
          total_processos?: number
        }
        Relationships: []
      }
      execucoes_agendadas: {
        Row: {
          agendado_para: string | null
          created_at: string | null
          detalhes: Json | null
          erros: number | null
          finalizado_em: string | null
          id: string
          iniciado_em: string | null
          job_name: string | null
          lotes_processados: number | null
          registros_encontrados: number | null
          registros_processados: number | null
          retry_count: number | null
          status: string
          tipo: string
          total_lotes: number | null
          ultimo_erro: string | null
        }
        ComputedFields: never
        Insert: {
          agendado_para?: string | null
          created_at?: string | null
          detalhes?: Json | null
          erros?: number | null
          finalizado_em?: string | null
          id?: string
          iniciado_em?: string | null
          job_name?: string | null
          lotes_processados?: number | null
          registros_encontrados?: number | null
          registros_processados?: number | null
          retry_count?: number | null
          status?: string
          tipo: string
          total_lotes?: number | null
          ultimo_erro?: string | null
        }
        Update: {
          agendado_para?: string | null
          created_at?: string | null
          detalhes?: Json | null
          erros?: number | null
          finalizado_em?: string | null
          id?: string
          iniciado_em?: string | null
          job_name?: string | null
          lotes_processados?: number | null
          registros_encontrados?: number | null
          registros_processados?: number | null
          retry_count?: number | null
          status?: string
          tipo?: string
          total_lotes?: number | null
          ultimo_erro?: string | null
        }
        Relationships: []
      }
      execucoes_pje_direto: {
        Row: {
          avisos_encontrados: number
          avisos_filtrados: number
          coordenacao_id: string | null
          created_at: string
          erro: string | null
          id: string
          novos: number
          origem: string
          tribunal: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          avisos_encontrados?: number
          avisos_filtrados?: number
          coordenacao_id?: string | null
          created_at?: string
          erro?: string | null
          id?: string
          novos?: number
          origem?: string
          tribunal: string
          usuario_id: string
        }
        Update: {
          avisos_encontrados?: number
          avisos_filtrados?: number
          coordenacao_id?: string | null
          created_at?: string
          erro?: string | null
          id?: string
          novos?: number
          origem?: string
          tribunal?: string
          usuario_id?: string
        }
        Relationships: []
      }
      execucoes_servidor: {
        Row: {
          agendado_para: string
          created_at: string
          dedupe_key: string | null
          erro: string | null
          finalizado_em: string | null
          heartbeat_at: string | null
          id: string
          iniciado_em: string | null
          payload: Json | null
          progresso: Json | null
          progresso_atualizado_em: string | null
          resultado: Json | null
          rodada_do_dia: number | null
          slot_horario: string | null
          status: string
          tentativas: number
          tipo: string
          updated_at: string
          worker_id: string | null
        }
        ComputedFields: never
        Insert: {
          agendado_para?: string
          created_at?: string
          dedupe_key?: string | null
          erro?: string | null
          finalizado_em?: string | null
          heartbeat_at?: string | null
          id?: string
          iniciado_em?: string | null
          payload?: Json | null
          progresso?: Json | null
          progresso_atualizado_em?: string | null
          resultado?: Json | null
          rodada_do_dia?: number | null
          slot_horario?: string | null
          status?: string
          tentativas?: number
          tipo: string
          updated_at?: string
          worker_id?: string | null
        }
        Update: {
          agendado_para?: string
          created_at?: string
          dedupe_key?: string | null
          erro?: string | null
          finalizado_em?: string | null
          heartbeat_at?: string | null
          id?: string
          iniciado_em?: string | null
          payload?: Json | null
          progresso?: Json | null
          progresso_atualizado_em?: string | null
          resultado?: Json | null
          rodada_do_dia?: number | null
          slot_horario?: string | null
          status?: string
          tentativas?: number
          tipo?: string
          updated_at?: string
          worker_id?: string | null
        }
        Relationships: []
      }
      execucoes_servidor_falhas: {
        Row: {
          created_at: string
          dia_brt: string
          execucao_id: string | null
          id: string
          item_key: string
          payload: NonNullable<Json>
          status: string
          tentativas: number
          tipo: string
          ultimo_erro: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dia_brt?: string
          execucao_id?: string | null
          id?: string
          item_key: string
          payload?: NonNullable<Json>
          status?: string
          tentativas?: number
          tipo: string
          ultimo_erro?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          dia_brt?: string
          execucao_id?: string | null
          id?: string
          item_key?: string
          payload?: NonNullable<Json>
          status?: string
          tentativas?: number
          tipo?: string
          ultimo_erro?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "execucoes_servidor_falhas_execucao_id_fkey"
            columns: ["execucao_id"]
            isOneToOne: false
            referencedRelation: "execucoes_servidor"
            referencedColumns: ["id"]
          },
        ]
      }
      feriados_coordenacao: {
        Row: {
          coordenacao_id: string
          created_at: string
          created_by: string | null
          data: string
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          coordenacao_id: string
          created_at?: string
          created_by?: string | null
          data: string
          id?: string
          nome: string
        }
        Update: {
          coordenacao_id?: string
          created_at?: string
          created_by?: string | null
          data?: string
          id?: string
          nome?: string
        }
        Relationships: [
          {
            foreignKeyName: "feriados_coordenacao_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: false
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      google_calendar_tokens: {
        Row: {
          access_token: string
          created_at: string
          expires_at: string
          id: string
          refresh_token: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          access_token: string
          created_at?: string
          expires_at: string
          id?: string
          refresh_token?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          access_token?: string
          created_at?: string
          expires_at?: string
          id?: string
          refresh_token?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      grupos_clientes: {
        Row: {
          cor: string | null
          created_at: string
          descricao: string | null
          id: string
          nome: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cor?: string | null
          created_at?: string
          descricao?: string | null
          id?: string
          nome: string
          updated_at?: string
        }
        Update: {
          cor?: string | null
          created_at?: string
          descricao?: string | null
          id?: string
          nome?: string
          updated_at?: string
        }
        Relationships: []
      }
      historico_alertas_enviados: {
        Row: {
          canal: string
          chave_lembrete: string | null
          conteudo: string
          coordenacao_id: string | null
          destinatario: string
          enviado_em: string
          erro: string | null
          id: string
          itens_referencias: Json | null
          referencia_id: string | null
          status: string
          tipo_alerta: string
        }
        ComputedFields: never
        Insert: {
          canal: string
          chave_lembrete?: string | null
          conteudo: string
          coordenacao_id?: string | null
          destinatario: string
          enviado_em?: string
          erro?: string | null
          id?: string
          itens_referencias?: Json | null
          referencia_id?: string | null
          status?: string
          tipo_alerta: string
        }
        Update: {
          canal?: string
          chave_lembrete?: string | null
          conteudo?: string
          coordenacao_id?: string | null
          destinatario?: string
          enviado_em?: string
          erro?: string | null
          id?: string
          itens_referencias?: Json | null
          referencia_id?: string | null
          status?: string
          tipo_alerta?: string
        }
        Relationships: [
          {
            foreignKeyName: "historico_alertas_enviados_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: false
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      historico_capturas: {
        Row: {
          captura_id: string
          detalhes: Json | null
          erro: string | null
          executado_em: string
          id: string
          intimacoes_encontradas: number
          intimacoes_novas: number
          sucesso: boolean
          tempo_execucao_ms: number | null
        }
        ComputedFields: never
        Insert: {
          captura_id: string
          detalhes?: Json | null
          erro?: string | null
          executado_em?: string
          id?: string
          intimacoes_encontradas?: number
          intimacoes_novas?: number
          sucesso: boolean
          tempo_execucao_ms?: number | null
        }
        Update: {
          captura_id?: string
          detalhes?: Json | null
          erro?: string | null
          executado_em?: string
          id?: string
          intimacoes_encontradas?: number
          intimacoes_novas?: number
          sucesso?: boolean
          tempo_execucao_ms?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "historico_capturas_captura_id_fkey"
            columns: ["captura_id"]
            isOneToOne: false
            referencedRelation: "capturas_intimacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      historico_login: {
        Row: {
          email: string | null
          id: string
          ip_address: string | null
          logged_in_at: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          email?: string | null
          id?: string
          ip_address?: string | null
          logged_in_at?: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          email?: string | null
          id?: string
          ip_address?: string | null
          logged_in_at?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      historico_monitoramento: {
        Row: {
          created_at: string
          detalhes: Json | null
          erros: number
          executado_em: string
          id: string
          novos_andamentos: number
          processos_com_novos: number
          processos_verificados: number
          tipo: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detalhes?: Json | null
          erros?: number
          executado_em?: string
          id?: string
          novos_andamentos?: number
          processos_com_novos?: number
          processos_verificados?: number
          tipo: string
        }
        Update: {
          created_at?: string
          detalhes?: Json | null
          erros?: number
          executado_em?: string
          id?: string
          novos_andamentos?: number
          processos_com_novos?: number
          processos_verificados?: number
          tipo?: string
        }
        Relationships: []
      }
      historico_reagendamentos_audiencia: {
        Row: {
          alterado_em: string
          alterado_por: string | null
          audiencia_id: string
          data_anterior: string | null
          data_nova: string | null
          hora_anterior: string | null
          hora_nova: string | null
          id: string
          modalidade_anterior: string | null
          modalidade_nova: string | null
          motivo: string | null
          tipo_anterior: string | null
          tipo_novo: string | null
        }
        ComputedFields: never
        Insert: {
          alterado_em?: string
          alterado_por?: string | null
          audiencia_id: string
          data_anterior?: string | null
          data_nova?: string | null
          hora_anterior?: string | null
          hora_nova?: string | null
          id?: string
          modalidade_anterior?: string | null
          modalidade_nova?: string | null
          motivo?: string | null
          tipo_anterior?: string | null
          tipo_novo?: string | null
        }
        Update: {
          alterado_em?: string
          alterado_por?: string | null
          audiencia_id?: string
          data_anterior?: string | null
          data_nova?: string | null
          hora_anterior?: string | null
          hora_nova?: string | null
          id?: string
          modalidade_anterior?: string | null
          modalidade_nova?: string | null
          motivo?: string | null
          tipo_anterior?: string | null
          tipo_novo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "historico_reagendamentos_audiencia_audiencia_id_fkey"
            columns: ["audiencia_id"]
            isOneToOne: false
            referencedRelation: "audiencias_detectadas"
            referencedColumns: ["id"]
          },
        ]
      }
      ia_pessoal_usuario: {
        Row: {
          aceite_sigilo_em: string
          ativo: boolean
          chave_cifrada: string
          chave_final: string
          created_at: string
          fornecedor: string
          modelo: string
          modelo_avancado: string | null
          testado_em: string | null
          ultimo_erro: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          aceite_sigilo_em?: string
          ativo?: boolean
          chave_cifrada: string
          chave_final: string
          created_at?: string
          fornecedor: string
          modelo: string
          modelo_avancado?: string | null
          testado_em?: string | null
          ultimo_erro?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          aceite_sigilo_em?: string
          ativo?: boolean
          chave_cifrada?: string
          chave_final?: string
          created_at?: string
          fornecedor?: string
          modelo?: string
          modelo_avancado?: string | null
          testado_em?: string | null
          ultimo_erro?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      intimacoes_detectadas: {
        Row: {
          conteudo_publicacao: string | null
          contexto: string | null
          created_at: string
          criado_por: string | null
          data_disponibilizacao: string | null
          data_intimacao: string | null
          data_limite: string | null
          descricao: string | null
          hash_dedup: string | null
          id: string
          movimentacao_id: string | null
          observacoes: string | null
          orgao_intimante: string | null
          origem: string | null
          prazo_dias: number | null
          prioridade: string | null
          processo_id: string | null
          processo_numero: string | null
          providencias_tomadas: string | null
          status: string
          tarefa_id: string | null
          tipo_intimacao: string | null
          tratado_em: string | null
          tratado_por: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          conteudo_publicacao?: string | null
          contexto?: string | null
          created_at?: string
          criado_por?: string | null
          data_disponibilizacao?: string | null
          data_intimacao?: string | null
          data_limite?: string | null
          descricao?: string | null
          hash_dedup?: string | null
          id?: string
          movimentacao_id?: string | null
          observacoes?: string | null
          orgao_intimante?: string | null
          origem?: string | null
          prazo_dias?: number | null
          prioridade?: string | null
          processo_id?: string | null
          processo_numero?: string | null
          providencias_tomadas?: string | null
          status?: string
          tarefa_id?: string | null
          tipo_intimacao?: string | null
          tratado_em?: string | null
          tratado_por?: string | null
          updated_at?: string
        }
        Update: {
          conteudo_publicacao?: string | null
          contexto?: string | null
          created_at?: string
          criado_por?: string | null
          data_disponibilizacao?: string | null
          data_intimacao?: string | null
          data_limite?: string | null
          descricao?: string | null
          hash_dedup?: string | null
          id?: string
          movimentacao_id?: string | null
          observacoes?: string | null
          orgao_intimante?: string | null
          origem?: string | null
          prazo_dias?: number | null
          prioridade?: string | null
          processo_id?: string | null
          processo_numero?: string | null
          providencias_tomadas?: string | null
          status?: string
          tarefa_id?: string | null
          tipo_intimacao?: string | null
          tratado_em?: string | null
          tratado_por?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "intimacoes_detectadas_movimentacao_id_fkey"
            columns: ["movimentacao_id"]
            isOneToOne: false
            referencedRelation: "movimentacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "intimacoes_detectadas_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "intimacoes_detectadas_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "tarefas"
            referencedColumns: ["id"]
          },
        ]
      }
      item_cobrancas: {
        Row: {
          comentario_id: string | null
          created_at: string
          id: string
          item_id: string
          simbolo: string
          tipo_item: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          comentario_id?: string | null
          created_at?: string
          id?: string
          item_id: string
          simbolo?: string
          tipo_item: string
          usuario_id: string
        }
        Update: {
          comentario_id?: string | null
          created_at?: string
          id?: string
          item_id?: string
          simbolo?: string
          tipo_item?: string
          usuario_id?: string
        }
        Relationships: []
      }
      judit_anexos: {
        Row: {
          attachment_date: string | null
          attachment_id: string
          attachment_name: string | null
          cnj: string | null
          corrupted: boolean | null
          created_at: string
          created_by: string | null
          documento_id: string | null
          extension: string | null
          id: string
          instance: string | null
          paginas_extraidas: number | null
          processo_id: string | null
          processo_numero: string
          raw_attachment: Json | null
          status: string | null
          step_id: string | null
          storage_path: string | null
          texto_indexado: boolean
          texto_indexado_em: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attachment_date?: string | null
          attachment_id: string
          attachment_name?: string | null
          cnj?: string | null
          corrupted?: boolean | null
          created_at?: string
          created_by?: string | null
          documento_id?: string | null
          extension?: string | null
          id?: string
          instance?: string | null
          paginas_extraidas?: number | null
          processo_id?: string | null
          processo_numero: string
          raw_attachment?: Json | null
          status?: string | null
          step_id?: string | null
          storage_path?: string | null
          texto_indexado?: boolean
          texto_indexado_em?: string | null
          updated_at?: string
        }
        Update: {
          attachment_date?: string | null
          attachment_id?: string
          attachment_name?: string | null
          cnj?: string | null
          corrupted?: boolean | null
          created_at?: string
          created_by?: string | null
          documento_id?: string | null
          extension?: string | null
          id?: string
          instance?: string | null
          paginas_extraidas?: number | null
          processo_id?: string | null
          processo_numero?: string
          raw_attachment?: Json | null
          status?: string | null
          step_id?: string | null
          storage_path?: string | null
          texto_indexado?: boolean
          texto_indexado_em?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      judit_logs: {
        Row: {
          created_at: string
          created_by: string | null
          duracao_ms: number | null
          error_message: string | null
          id: string
          origem: string | null
          processo_numero: string
          raw_response: Json | null
          request_payload: Json | null
          status: string
          tipo_cobranca: string | null
          tribunal: string | null
          user_email: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          duracao_ms?: number | null
          error_message?: string | null
          id?: string
          origem?: string | null
          processo_numero: string
          raw_response?: Json | null
          request_payload?: Json | null
          status?: string
          tipo_cobranca?: string | null
          tribunal?: string | null
          user_email?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          duracao_ms?: number | null
          error_message?: string | null
          id?: string
          origem?: string | null
          processo_numero?: string
          raw_response?: Json | null
          request_payload?: Json | null
          status?: string
          tipo_cobranca?: string | null
          tribunal?: string | null
          user_email?: string | null
        }
        Relationships: []
      }
      jurisprudencia_stj_documentos: {
        Row: {
          assuntos: string | null
          busca: unknown
          created_at: string
          data_distribuicao: string | null
          data_publicacao: string
          data_recebimento: string | null
          descricao_monocratica: string | null
          fonte_url: string
          importado_em: string
          inteiro_teor: string | null
          metadados_url: string
          ministro: string | null
          ministro_normalizado: string | null
          numero_registro: string | null
          processo: string | null
          processo_normalizado: string | null
          recurso: string | null
          seq_documento: number
          teor: string | null
          textos_url: string | null
          tipo_documento: string
          tipo_normalizado: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assuntos?: string | null
          busca?: unknown
          created_at?: string
          data_distribuicao?: string | null
          data_publicacao: string
          data_recebimento?: string | null
          descricao_monocratica?: string | null
          fonte_url: string
          importado_em?: string
          inteiro_teor?: string | null
          metadados_url: string
          ministro?: string | null
          ministro_normalizado?: string | null
          numero_registro?: string | null
          processo?: string | null
          processo_normalizado?: string | null
          recurso?: string | null
          seq_documento: number
          teor?: string | null
          textos_url?: string | null
          tipo_documento: string
          tipo_normalizado?: string | null
          updated_at?: string
        }
        Update: {
          assuntos?: string | null
          busca?: unknown
          created_at?: string
          data_distribuicao?: string | null
          data_publicacao?: string
          data_recebimento?: string | null
          descricao_monocratica?: string | null
          fonte_url?: string
          importado_em?: string
          inteiro_teor?: string | null
          metadados_url?: string
          ministro?: string | null
          ministro_normalizado?: string | null
          numero_registro?: string | null
          processo?: string | null
          processo_normalizado?: string | null
          recurso?: string | null
          seq_documento?: number
          teor?: string | null
          textos_url?: string | null
          tipo_documento?: string
          tipo_normalizado?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      jurisprudencia_stj_importacoes: {
        Row: {
          concluido_em: string | null
          created_at: string
          data_publicacao: string
          fonte_metadados_url: string | null
          fonte_textos_url: string | null
          hash_metadados: string | null
          hash_textos: string | null
          iniciado_em: string | null
          proximo_texto: number
          status: string
          tentativas: number
          total_documentos: number
          total_metadados: number
          total_textos: number
          ultimo_erro: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          concluido_em?: string | null
          created_at?: string
          data_publicacao: string
          fonte_metadados_url?: string | null
          fonte_textos_url?: string | null
          hash_metadados?: string | null
          hash_textos?: string | null
          iniciado_em?: string | null
          proximo_texto?: number
          status?: string
          tentativas?: number
          total_documentos?: number
          total_metadados?: number
          total_textos?: number
          ultimo_erro?: string | null
          updated_at?: string
        }
        Update: {
          concluido_em?: string | null
          created_at?: string
          data_publicacao?: string
          fonte_metadados_url?: string | null
          fonte_textos_url?: string | null
          hash_metadados?: string | null
          hash_textos?: string | null
          iniciado_em?: string | null
          proximo_texto?: number
          status?: string
          tentativas?: number
          total_documentos?: number
          total_metadados?: number
          total_textos?: number
          ultimo_erro?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      jurisprudencia_tribunais_cache: {
        Row: {
          buscado_em: string
          decisao: NonNullable<Json>
          id_externo: string
          inteiro_teor_html: string | null
          link_oficial: string | null
          tribunal: string
        }
        ComputedFields: never
        Insert: {
          buscado_em?: string
          decisao?: NonNullable<Json>
          id_externo: string
          inteiro_teor_html?: string | null
          link_oficial?: string | null
          tribunal: string
        }
        Update: {
          buscado_em?: string
          decisao?: NonNullable<Json>
          id_externo?: string
          inteiro_teor_html?: string | null
          link_oficial?: string | null
          tribunal?: string
        }
        Relationships: []
      }
      jurisprudencia_tribunais_consultas_ia: {
        Row: {
          buscas: NonNullable<Json>
          created_at: string
          filtros: NonNullable<Json>
          id: string
          pergunta: string
          precedentes: NonNullable<Json>
          resposta: Json | null
          tribunal: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          buscas?: NonNullable<Json>
          created_at?: string
          filtros?: NonNullable<Json>
          id?: string
          pergunta: string
          precedentes?: NonNullable<Json>
          resposta?: Json | null
          tribunal: string
          updated_at?: string
          user_id: string
        }
        Update: {
          buscas?: NonNullable<Json>
          created_at?: string
          filtros?: NonNullable<Json>
          id?: string
          pergunta?: string
          precedentes?: NonNullable<Json>
          resposta?: Json | null
          tribunal?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      jurisprudencia_tst_cache: {
        Row: {
          buscado_em: string
          dispositivo: string | null
          dta_julgamento: string | null
          dta_publicacao: string | null
          ementa: string | null
          id_tst: string
          inteiro_teor_html: string | null
          numero_digitos: string | null
          numero_formatado: string | null
          orgao_judicante: string | null
          relator: string | null
          tipo: string | null
        }
        ComputedFields: never
        Insert: {
          buscado_em?: string
          dispositivo?: string | null
          dta_julgamento?: string | null
          dta_publicacao?: string | null
          ementa?: string | null
          id_tst: string
          inteiro_teor_html?: string | null
          numero_digitos?: string | null
          numero_formatado?: string | null
          orgao_judicante?: string | null
          relator?: string | null
          tipo?: string | null
        }
        Update: {
          buscado_em?: string
          dispositivo?: string | null
          dta_julgamento?: string | null
          dta_publicacao?: string | null
          ementa?: string | null
          id_tst?: string
          inteiro_teor_html?: string | null
          numero_digitos?: string | null
          numero_formatado?: string | null
          orgao_judicante?: string | null
          relator?: string | null
          tipo?: string | null
        }
        Relationships: []
      }
      jurisprudencia_tst_consultas_ia: {
        Row: {
          created_at: string
          filtros: NonNullable<Json>
          id: string
          pergunta: string
          precedentes: NonNullable<Json>
          resposta: Json | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          filtros?: NonNullable<Json>
          id?: string
          pergunta: string
          precedentes?: NonNullable<Json>
          resposta?: Json | null
          user_id: string
        }
        Update: {
          created_at?: string
          filtros?: NonNullable<Json>
          id?: string
          pergunta?: string
          precedentes?: NonNullable<Json>
          resposta?: Json | null
          user_id?: string
        }
        Relationships: []
      }
      kurier_credenciais: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          login: string
          observacao: string | null
          prioridade: number
          senha_encrypted: string | null
          ultimo_status: string | null
          ultimo_uso: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          id?: string
          login: string
          observacao?: string | null
          prioridade?: number
          senha_encrypted?: string | null
          ultimo_status?: string | null
          ultimo_uso?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          login?: string
          observacao?: string | null
          prioridade?: number
          senha_encrypted?: string | null
          ultimo_status?: string | null
          ultimo_uso?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      kurier_credencial_coordenacoes: {
        Row: {
          captura_total: boolean
          coordenacao_id: string
          created_at: string
          credencial_id: string
          somente_djen_only: boolean
          somente_kurier_only: boolean
        }
        ComputedFields: never
        Insert: {
          captura_total?: boolean
          coordenacao_id: string
          created_at?: string
          credencial_id: string
          somente_djen_only?: boolean
          somente_kurier_only?: boolean
        }
        Update: {
          captura_total?: boolean
          coordenacao_id?: string
          created_at?: string
          credencial_id?: string
          somente_djen_only?: boolean
          somente_kurier_only?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "kurier_credencial_coordenacoes_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: false
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kurier_credencial_coordenacoes_credencial_id_fkey"
            columns: ["credencial_id"]
            isOneToOne: false
            referencedRelation: "kurier_credenciais"
            referencedColumns: ["id"]
          },
        ]
      }
      kurier_execucoes: {
        Row: {
          credencial_id: string | null
          erro: string | null
          finalizado_em: string | null
          id: string
          iniciado_em: string
          login_usado: string | null
          lote: string
          metadata: Json | null
          total_confirmadas: number
          total_descartadas: number
          total_duplicadas: number
          total_novas: number
          total_recebidas: number
        }
        ComputedFields: never
        Insert: {
          credencial_id?: string | null
          erro?: string | null
          finalizado_em?: string | null
          id?: string
          iniciado_em?: string
          login_usado?: string | null
          lote: string
          metadata?: Json | null
          total_confirmadas?: number
          total_descartadas?: number
          total_duplicadas?: number
          total_novas?: number
          total_recebidas?: number
        }
        Update: {
          credencial_id?: string | null
          erro?: string | null
          finalizado_em?: string | null
          id?: string
          iniciado_em?: string
          login_usado?: string | null
          lote?: string
          metadata?: Json | null
          total_confirmadas?: number
          total_descartadas?: number
          total_duplicadas?: number
          total_novas?: number
          total_recebidas?: number
        }
        Relationships: [
          {
            foreignKeyName: "kurier_execucoes_credencial_id_fkey"
            columns: ["credencial_id"]
            isOneToOne: false
            referencedRelation: "kurier_credenciais"
            referencedColumns: ["id"]
          },
        ]
      }
      kurier_publicacoes_raw: {
        Row: {
          confirmada: boolean
          confirmada_em: string | null
          created_at: string
          credencial_id: string | null
          id: string
          id_kurier: string
          login_usado: string | null
          motivo_descarte: string | null
          payload: NonNullable<Json>
          publicacao_djen_id: string | null
          recebida_em: string
        }
        ComputedFields: never
        Insert: {
          confirmada?: boolean
          confirmada_em?: string | null
          created_at?: string
          credencial_id?: string | null
          id?: string
          id_kurier: string
          login_usado?: string | null
          motivo_descarte?: string | null
          payload: NonNullable<Json>
          publicacao_djen_id?: string | null
          recebida_em?: string
        }
        Update: {
          confirmada?: boolean
          confirmada_em?: string | null
          created_at?: string
          credencial_id?: string | null
          id?: string
          id_kurier?: string
          login_usado?: string | null
          motivo_descarte?: string | null
          payload?: NonNullable<Json>
          publicacao_djen_id?: string | null
          recebida_em?: string
        }
        Relationships: [
          {
            foreignKeyName: "kurier_publicacoes_raw_credencial_id_fkey"
            columns: ["credencial_id"]
            isOneToOne: false
            referencedRelation: "kurier_credenciais"
            referencedColumns: ["id"]
          },
        ]
      }
      lembretes_audiencia: {
        Row: {
          audiencia_id: string
          created_at: string
          enviado: boolean | null
          enviado_em: string | null
          id: string
          minutos_antes: number
          motivo_sem_envio: string | null
        }
        ComputedFields: never
        Insert: {
          audiencia_id: string
          created_at?: string
          enviado?: boolean | null
          enviado_em?: string | null
          id?: string
          minutos_antes?: number
          motivo_sem_envio?: string | null
        }
        Update: {
          audiencia_id?: string
          created_at?: string
          enviado?: boolean | null
          enviado_em?: string | null
          id?: string
          minutos_antes?: number
          motivo_sem_envio?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lembretes_audiencia_audiencia_id_fkey"
            columns: ["audiencia_id"]
            isOneToOne: false
            referencedRelation: "audiencias_detectadas"
            referencedColumns: ["id"]
          },
        ]
      }
      logs_captura_tribunal: {
        Row: {
          captura_id: string | null
          cofre_senha_id: string | null
          created_at: string
          detalhes: Json | null
          id: string
          mensagem: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          captura_id?: string | null
          cofre_senha_id?: string | null
          created_at?: string
          detalhes?: Json | null
          id?: string
          mensagem: string
          tipo: string
        }
        Update: {
          captura_id?: string | null
          cofre_senha_id?: string | null
          created_at?: string
          detalhes?: Json | null
          id?: string
          mensagem?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "logs_captura_tribunal_captura_id_fkey"
            columns: ["captura_id"]
            isOneToOne: false
            referencedRelation: "capturas_intimacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "logs_captura_tribunal_cofre_senha_id_fkey"
            columns: ["cofre_senha_id"]
            isOneToOne: false
            referencedRelation: "cofre_senhas"
            referencedColumns: ["id"]
          },
        ]
      }
      logs_tentativas_formulario: {
        Row: {
          created_at: string
          detalhes: Json | null
          etapa: string
          formulario: string
          id: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detalhes?: Json | null
          etapa: string
          formulario: string
          id?: string
          usuario_id?: string
        }
        Update: {
          created_at?: string
          detalhes?: Json | null
          etapa?: string
          formulario?: string
          id?: string
          usuario_id?: string
        }
        Relationships: []
      }
      manutencao_restauracao_kurier: {
        Row: {
          atualizado_em: string
          concluida_em: string | null
          conflitos: number
          cursor_ate: string
          id: number
          limite_inicio: string
          restauradas: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          concluida_em?: string | null
          conflitos?: number
          cursor_ate: string
          id?: number
          limite_inicio: string
          restauradas?: number
        }
        Update: {
          atualizado_em?: string
          concluida_em?: string | null
          conflitos?: number
          cursor_ate?: string
          id?: number
          limite_inicio?: string
          restauradas?: number
        }
        Relationships: []
      }
      materias_benner: {
        Row: {
          ativo: boolean
          created_at: string
          descricao: string | null
          id: string
          nome: string
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          id?: string
          nome: string
          tipo?: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          id?: string
          nome?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: []
      }
      materias_pedidos_oficiais: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          nome: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome?: string
          updated_at?: string
        }
        Relationships: []
      }
      membros_coordenacao: {
        Row: {
          cargo: string | null
          coordenacao_id: string
          created_at: string
          id: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          cargo?: string | null
          coordenacao_id: string
          created_at?: string
          id?: string
          usuario_id: string
        }
        Update: {
          cargo?: string | null
          coordenacao_id?: string
          created_at?: string
          id?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "membros_coordenacao_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: false
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "membros_coordenacao_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "membros_coordenacao_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "profiles_basic"
            referencedColumns: ["id"]
          },
        ]
      }
      migracoes_projuris: {
        Row: {
          contadores: NonNullable<Json>
          coordenacao_id: string
          created_at: string
          criado_por: string
          id: string
          mapeamento: Json | null
          nome: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contadores?: NonNullable<Json>
          coordenacao_id: string
          created_at?: string
          criado_por?: string
          id?: string
          mapeamento?: Json | null
          nome: string
          status?: string
          updated_at?: string
        }
        Update: {
          contadores?: NonNullable<Json>
          coordenacao_id?: string
          created_at?: string
          criado_por?: string
          id?: string
          mapeamento?: Json | null
          nome?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "migracoes_projuris_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: false
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      migracoes_projuris_itens: {
        Row: {
          chave_externa: string | null
          created_at: string
          dados: Json | null
          id: string
          migracao_id: string
          motivo: string | null
          registro_id: string | null
          status: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          chave_externa?: string | null
          created_at?: string
          dados?: Json | null
          id?: string
          migracao_id: string
          motivo?: string | null
          registro_id?: string | null
          status: string
          tipo: string
        }
        Update: {
          chave_externa?: string | null
          created_at?: string
          dados?: Json | null
          id?: string
          migracao_id?: string
          motivo?: string | null
          registro_id?: string | null
          status?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "migracoes_projuris_itens_migracao_id_fkey"
            columns: ["migracao_id"]
            isOneToOne: false
            referencedRelation: "migracoes_projuris"
            referencedColumns: ["id"]
          },
        ]
      }
      modelos_titulo_coordenacao: {
        Row: {
          ativo: boolean
          coordenacao_id: string
          created_at: string
          criado_por: string | null
          descricao: string | null
          id: string
          nome: string
          padroes: NonNullable<Json>
          prioridade: string | null
          tipo: string
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          coordenacao_id: string
          created_at?: string
          criado_por?: string | null
          descricao?: string | null
          id?: string
          nome: string
          padroes?: NonNullable<Json>
          prioridade?: string | null
          tipo: string
          titulo: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          coordenacao_id?: string
          created_at?: string
          criado_por?: string | null
          descricao?: string | null
          id?: string
          nome?: string
          padroes?: NonNullable<Json>
          prioridade?: string | null
          tipo?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: []
      }
      monitoramentos_distribuicao: {
        Row: {
          ativo: boolean
          created_at: string
          criado_por: string
          id: string
          termo_busca: string
          tipo: string
          tribunal: string | null
          uf: string | null
          ultima_execucao: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          criado_por: string
          id?: string
          termo_busca: string
          tipo: string
          tribunal?: string | null
          uf?: string | null
          ultima_execucao?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          criado_por?: string
          id?: string
          termo_busca?: string
          tipo?: string
          tribunal?: string | null
          uf?: string | null
          ultima_execucao?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "monitoramentos_distribuicao_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "monitoramentos_distribuicao_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "profiles_basic"
            referencedColumns: ["id"]
          },
        ]
      }
      monitoramentos_djen: {
        Row: {
          arquivado: boolean
          arquivado_em: string | null
          arquivado_por: string | null
          ativo: boolean
          busca_stf_ativa: boolean
          buscar_parte: boolean | null
          condicao_concomitante: string | null
          coordenacao_id: string | null
          created_at: string
          criado_por: string
          descricao: string | null
          exclusoes: string[] | null
          id: string
          oab: string | null
          paginacao_paralela: boolean
          somente_kurier: boolean
          termo_busca: string
          termos_or: string[] | null
          tipo: string
          tribunais: string[] | null
          tribunais_ufs: string[] | null
          uf: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          arquivado?: boolean
          arquivado_em?: string | null
          arquivado_por?: string | null
          ativo?: boolean
          busca_stf_ativa?: boolean
          buscar_parte?: boolean | null
          condicao_concomitante?: string | null
          coordenacao_id?: string | null
          created_at?: string
          criado_por: string
          descricao?: string | null
          exclusoes?: string[] | null
          id?: string
          oab?: string | null
          paginacao_paralela?: boolean
          somente_kurier?: boolean
          termo_busca: string
          termos_or?: string[] | null
          tipo: string
          tribunais?: string[] | null
          tribunais_ufs?: string[] | null
          uf?: string | null
          updated_at?: string
        }
        Update: {
          arquivado?: boolean
          arquivado_em?: string | null
          arquivado_por?: string | null
          ativo?: boolean
          busca_stf_ativa?: boolean
          buscar_parte?: boolean | null
          condicao_concomitante?: string | null
          coordenacao_id?: string | null
          created_at?: string
          criado_por?: string
          descricao?: string | null
          exclusoes?: string[] | null
          id?: string
          oab?: string | null
          paginacao_paralela?: boolean
          somente_kurier?: boolean
          termo_busca?: string
          termos_or?: string[] | null
          tipo?: string
          tribunais?: string[] | null
          tribunais_ufs?: string[] | null
          uf?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "monitoramentos_djen_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: false
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "monitoramentos_djen_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "monitoramentos_djen_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "profiles_basic"
            referencedColumns: ["id"]
          },
        ]
      }
      monitoramentos_djen_auditoria: {
        Row: {
          acao: string
          alterado_em: string
          alterado_por: string | null
          campos_alterados: string[] | null
          dados_antes: Json | null
          dados_depois: Json | null
          id: string
          monitoramento_id: string
        }
        ComputedFields: never
        Insert: {
          acao: string
          alterado_em?: string
          alterado_por?: string | null
          campos_alterados?: string[] | null
          dados_antes?: Json | null
          dados_depois?: Json | null
          id?: string
          monitoramento_id: string
        }
        Update: {
          acao?: string
          alterado_em?: string
          alterado_por?: string | null
          campos_alterados?: string[] | null
          dados_antes?: Json | null
          dados_depois?: Json | null
          id?: string
          monitoramento_id?: string
        }
        Relationships: []
      }
      monitoramentos_eprocesso: {
        Row: {
          ativo: boolean | null
          created_at: string
          criado_por: string
          erro_ultima_verificacao: string | null
          id: string
          numero_processo: string
          processo_id: string | null
          total_andamentos: number | null
          ultima_verificacao: string | null
          ultimo_andamento_data: string | null
          ultimo_andamento_texto: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          created_at?: string
          criado_por: string
          erro_ultima_verificacao?: string | null
          id?: string
          numero_processo: string
          processo_id?: string | null
          total_andamentos?: number | null
          ultima_verificacao?: string | null
          ultimo_andamento_data?: string | null
          ultimo_andamento_texto?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean | null
          created_at?: string
          criado_por?: string
          erro_ultima_verificacao?: string | null
          id?: string
          numero_processo?: string
          processo_id?: string | null
          total_andamentos?: number | null
          ultima_verificacao?: string | null
          ultimo_andamento_data?: string | null
          ultimo_andamento_texto?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "monitoramentos_eprocesso_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
        ]
      }
      monitoramentos_pje: {
        Row: {
          ativo: boolean
          created_at: string
          criado_por: string
          id: string
          oab: string | null
          termo_busca: string
          tipo: string
          uf: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          criado_por: string
          id?: string
          oab?: string | null
          termo_busca: string
          tipo: string
          uf?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          criado_por?: string
          id?: string
          oab?: string | null
          termo_busca?: string
          tipo?: string
          uf?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      movimentacoes: {
        Row: {
          codigo: string | null
          created_at: string
          data_movimentacao: string
          descricao: string
          eh_certidao_transito: boolean | null
          eh_decisao_recorrivel: boolean | null
          eh_recurso_interposto: boolean | null
          fonte: string | null
          id: string
          processo_id: string
          raw: Json | null
          tipo: string | null
        }
        ComputedFields: never
        Insert: {
          codigo?: string | null
          created_at?: string
          data_movimentacao?: string
          descricao: string
          eh_certidao_transito?: boolean | null
          eh_decisao_recorrivel?: boolean | null
          eh_recurso_interposto?: boolean | null
          fonte?: string | null
          id?: string
          processo_id: string
          raw?: Json | null
          tipo?: string | null
        }
        Update: {
          codigo?: string | null
          created_at?: string
          data_movimentacao?: string
          descricao?: string
          eh_certidao_transito?: boolean | null
          eh_decisao_recorrivel?: boolean | null
          eh_recurso_interposto?: boolean | null
          fonte?: string | null
          id?: string
          processo_id?: string
          raw?: Json | null
          tipo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "movimentacoes_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
        ]
      }
      movimentacoes_datajud: {
        Row: {
          assuntos: string | null
          classe_processual: string | null
          complemento: string | null
          coordenacao_id: string
          created_at: string
          data_movimentacao: string | null
          id: string
          lida: boolean
          monitoramento_id: string
          numero_processo: string
          orgao_julgador: string | null
          tipo_movimentacao: string | null
          tribunal: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assuntos?: string | null
          classe_processual?: string | null
          complemento?: string | null
          coordenacao_id: string
          created_at?: string
          data_movimentacao?: string | null
          id?: string
          lida?: boolean
          monitoramento_id: string
          numero_processo: string
          orgao_julgador?: string | null
          tipo_movimentacao?: string | null
          tribunal: string
          updated_at?: string
        }
        Update: {
          assuntos?: string | null
          classe_processual?: string | null
          complemento?: string | null
          coordenacao_id?: string
          created_at?: string
          data_movimentacao?: string | null
          id?: string
          lida?: boolean
          monitoramento_id?: string
          numero_processo?: string
          orgao_julgador?: string | null
          tipo_movimentacao?: string | null
          tribunal?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "movimentacoes_datajud_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: false
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_datajud_monitoramento_id_fkey"
            columns: ["monitoramento_id"]
            isOneToOne: false
            referencedRelation: "monitoramentos_djen"
            referencedColumns: ["id"]
          },
        ]
      }
      notificacoes: {
        Row: {
          created_at: string
          dados: Json | null
          id: string
          lida: boolean
          link: string | null
          mensagem: string
          tipo: string
          titulo: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dados?: Json | null
          id?: string
          lida?: boolean
          link?: string | null
          mensagem: string
          tipo?: string
          titulo: string
          usuario_id: string
        }
        Update: {
          created_at?: string
          dados?: Json | null
          id?: string
          lida?: boolean
          link?: string | null
          mensagem?: string
          tipo?: string
          titulo?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notificacoes_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notificacoes_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "profiles_basic"
            referencedColumns: ["id"]
          },
        ]
      }
      notificacoes_fila: {
        Row: {
          contexto: Json | null
          coordenacao_id: string | null
          created_at: string
          entidade: string
          entidade_id: string
          id: string
          processado: boolean
          processado_em: string | null
          responsaveis: string[]
          status_anterior: string | null
          status_novo: string | null
          tentativas: number
          tipo_evento: string
          titulo: string | null
          ultimo_erro: string | null
        }
        ComputedFields: never
        Insert: {
          contexto?: Json | null
          coordenacao_id?: string | null
          created_at?: string
          entidade: string
          entidade_id: string
          id?: string
          processado?: boolean
          processado_em?: string | null
          responsaveis?: string[]
          status_anterior?: string | null
          status_novo?: string | null
          tentativas?: number
          tipo_evento: string
          titulo?: string | null
          ultimo_erro?: string | null
        }
        Update: {
          contexto?: Json | null
          coordenacao_id?: string | null
          created_at?: string
          entidade?: string
          entidade_id?: string
          id?: string
          processado?: boolean
          processado_em?: string | null
          responsaveis?: string[]
          status_anterior?: string | null
          status_novo?: string | null
          tentativas?: number
          tipo_evento?: string
          titulo?: string | null
          ultimo_erro?: string | null
        }
        Relationships: []
      }
      ocorrencias_recorrentes_status: {
        Row: {
          alterado_por: string | null
          concluido_em: string | null
          created_at: string
          data_ocorrencia: string
          id: string
          item_id: string
          observacao: string | null
          origem: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          alterado_por?: string | null
          concluido_em?: string | null
          created_at?: string
          data_ocorrencia: string
          id?: string
          item_id: string
          observacao?: string | null
          origem: string
          status: string
          updated_at?: string
        }
        Update: {
          alterado_por?: string | null
          concluido_em?: string | null
          created_at?: string
          data_ocorrencia?: string
          id?: string
          item_id?: string
          observacao?: string | null
          origem?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      parametros_monitoramento_djen: {
        Row: {
          ativo: boolean
          batch_size: number
          created_at: string
          delay_entre_lotes: number
          delay_entre_monitoramentos: number
          delay_entre_paginas: number
          delay_entre_tribunais: number
          delay_jina_api: number
          descricao: string | null
          finalization_buffer_ms: number
          group_search_size: number
          id: string
          max_paralelo: number
          max_por_invocacao: number
          max_retries: number
          modo_processamento: string
          retry_base_delay_ms: number
          soft_timeout_ms: number
          tipo_monitoramento_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          batch_size?: number
          created_at?: string
          delay_entre_lotes?: number
          delay_entre_monitoramentos?: number
          delay_entre_paginas?: number
          delay_entre_tribunais?: number
          delay_jina_api?: number
          descricao?: string | null
          finalization_buffer_ms?: number
          group_search_size?: number
          id?: string
          max_paralelo?: number
          max_por_invocacao?: number
          max_retries?: number
          modo_processamento?: string
          retry_base_delay_ms?: number
          soft_timeout_ms?: number
          tipo_monitoramento_id: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          batch_size?: number
          created_at?: string
          delay_entre_lotes?: number
          delay_entre_monitoramentos?: number
          delay_entre_paginas?: number
          delay_entre_tribunais?: number
          delay_jina_api?: number
          descricao?: string | null
          finalization_buffer_ms?: number
          group_search_size?: number
          id?: string
          max_paralelo?: number
          max_por_invocacao?: number
          max_retries?: number
          modo_processamento?: string
          retry_base_delay_ms?: number
          soft_timeout_ms?: number
          tipo_monitoramento_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "parametros_monitoramento_djen_tipo_fk"
            columns: ["tipo_monitoramento_id"]
            isOneToOne: true
            referencedRelation: "tipo_monitoramento"
            referencedColumns: ["id"]
          },
        ]
      }
      parcelas_evento: {
        Row: {
          created_at: string
          data_vencimento: string
          evento_id: string
          id: string
          numero: number
          observacoes: string | null
          pago_em: string | null
          status: string
          updated_at: string
          valor: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_vencimento: string
          evento_id: string
          id?: string
          numero: number
          observacoes?: string | null
          pago_em?: string | null
          status?: string
          updated_at?: string
          valor?: number | null
        }
        Update: {
          created_at?: string
          data_vencimento?: string
          evento_id?: string
          id?: string
          numero?: number
          observacoes?: string | null
          pago_em?: string | null
          status?: string
          updated_at?: string
          valor?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "parcelas_evento_evento_id_fkey"
            columns: ["evento_id"]
            isOneToOne: false
            referencedRelation: "eventos_agenda"
            referencedColumns: ["id"]
          },
        ]
      }
      partes_processo_benner: {
        Row: {
          created_at: string | null
          dados_benner_id: string
          documento: string | null
          id: string
          is_advogado: boolean | null
          nome: string
          origem: string | null
          polo: string | null
          tipo_pessoa: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          dados_benner_id: string
          documento?: string | null
          id?: string
          is_advogado?: boolean | null
          nome: string
          origem?: string | null
          polo?: string | null
          tipo_pessoa?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          dados_benner_id?: string
          documento?: string | null
          id?: string
          is_advogado?: boolean | null
          nome?: string
          origem?: string | null
          polo?: string | null
          tipo_pessoa?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "partes_processo_benner_dados_benner_id_fkey"
            columns: ["dados_benner_id"]
            isOneToOne: false
            referencedRelation: "dados_benner"
            referencedColumns: ["id"]
          },
        ]
      }
      participantes_evento: {
        Row: {
          created_at: string
          evento_id: string
          id: string
          notificar: boolean | null
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          evento_id: string
          id?: string
          notificar?: boolean | null
          usuario_id: string
        }
        Update: {
          created_at?: string
          evento_id?: string
          id?: string
          notificar?: boolean | null
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "participantes_evento_evento_id_fkey"
            columns: ["evento_id"]
            isOneToOne: false
            referencedRelation: "eventos_agenda"
            referencedColumns: ["id"]
          },
        ]
      }
      pastas: {
        Row: {
          cliente_id: string | null
          coordenacao_id: string | null
          created_at: string
          criado_por: string
          descricao: string | null
          id: string
          nome: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cliente_id?: string | null
          coordenacao_id?: string | null
          created_at?: string
          criado_por: string
          descricao?: string | null
          id?: string
          nome: string
          status?: string
          updated_at?: string
        }
        Update: {
          cliente_id?: string | null
          coordenacao_id?: string | null
          created_at?: string
          criado_por?: string
          descricao?: string | null
          id?: string
          nome?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pastas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pastas_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: false
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      pautas_tst: {
        Row: {
          aba_origem: string | null
          aba_planilha: string
          advogado_interno: string | null
          aparelhamento_banco: string | null
          aparelhamento_reclamante: string | null
          chance_exito_banco: string | null
          chance_exito_reclamante: string | null
          comentarios_advogado: string | null
          comentarios_advogado_banco: string | null
          coordenacao_id: string | null
          cores_celulas: NonNullable<Json>
          created_at: string
          credenciado: string | null
          dados_benner_id: string | null
          data_fatal: string | null
          data_julgamento: string | null
          data_publicacao: string | null
          decisao: string | null
          desistencia_recurso: string | null
          dossie: string | null
          entrega_memoriais: string | null
          equipe: string | null
          formulario: string | null
          honra: string | null
          horario: string | null
          id: string
          link_acesso: string | null
          materia_recurso_banco: string | null
          materia_recurso_reclamante: string | null
          midia_negativa: string | null
          modalidade: string | null
          natureza: string | null
          observacoes: string | null
          observacoes3: string | null
          observacoes4: string | null
          orgao: string | null
          origem: string
          parte_recorrente: string | null
          planilha_equipe: string
          processo_digits: string | null
          processo_id: string | null
          processo_numero: string | null
          providencias: string | null
          publicacao_djen_id: string | null
          reclamada: string | null
          reclamante: string | null
          recolhimentos: string | null
          relator: string | null
          responsavel_planilha: string | null
          resultado_proxima_sessao: string | null
          retorno_esclarecimentos: string | null
          semana_inicio: string | null
          situacao_planilha: string | null
          solicitacao_providencias_banco: string | null
          solicitacao_rosa_oliveira: string | null
          status_avaliacao: string
          sustentacao_oral: string | null
          tema: string | null
          tipo_recurso: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aba_origem?: string | null
          aba_planilha?: string
          advogado_interno?: string | null
          aparelhamento_banco?: string | null
          aparelhamento_reclamante?: string | null
          chance_exito_banco?: string | null
          chance_exito_reclamante?: string | null
          comentarios_advogado?: string | null
          comentarios_advogado_banco?: string | null
          coordenacao_id?: string | null
          cores_celulas?: NonNullable<Json>
          created_at?: string
          credenciado?: string | null
          dados_benner_id?: string | null
          data_fatal?: string | null
          data_julgamento?: string | null
          data_publicacao?: string | null
          decisao?: string | null
          desistencia_recurso?: string | null
          dossie?: string | null
          entrega_memoriais?: string | null
          equipe?: string | null
          formulario?: string | null
          honra?: string | null
          horario?: string | null
          id?: string
          link_acesso?: string | null
          materia_recurso_banco?: string | null
          materia_recurso_reclamante?: string | null
          midia_negativa?: string | null
          modalidade?: string | null
          natureza?: string | null
          observacoes?: string | null
          observacoes3?: string | null
          observacoes4?: string | null
          orgao?: string | null
          origem?: string
          parte_recorrente?: string | null
          planilha_equipe?: string
          processo_digits?: never
          processo_id?: string | null
          processo_numero?: string | null
          providencias?: string | null
          publicacao_djen_id?: string | null
          reclamada?: string | null
          reclamante?: string | null
          recolhimentos?: string | null
          relator?: string | null
          responsavel_planilha?: string | null
          resultado_proxima_sessao?: string | null
          retorno_esclarecimentos?: string | null
          semana_inicio?: string | null
          situacao_planilha?: string | null
          solicitacao_providencias_banco?: string | null
          solicitacao_rosa_oliveira?: string | null
          status_avaliacao?: string
          sustentacao_oral?: string | null
          tema?: string | null
          tipo_recurso?: string | null
          updated_at?: string
        }
        Update: {
          aba_origem?: string | null
          aba_planilha?: string
          advogado_interno?: string | null
          aparelhamento_banco?: string | null
          aparelhamento_reclamante?: string | null
          chance_exito_banco?: string | null
          chance_exito_reclamante?: string | null
          comentarios_advogado?: string | null
          comentarios_advogado_banco?: string | null
          coordenacao_id?: string | null
          cores_celulas?: NonNullable<Json>
          created_at?: string
          credenciado?: string | null
          dados_benner_id?: string | null
          data_fatal?: string | null
          data_julgamento?: string | null
          data_publicacao?: string | null
          decisao?: string | null
          desistencia_recurso?: string | null
          dossie?: string | null
          entrega_memoriais?: string | null
          equipe?: string | null
          formulario?: string | null
          honra?: string | null
          horario?: string | null
          id?: string
          link_acesso?: string | null
          materia_recurso_banco?: string | null
          materia_recurso_reclamante?: string | null
          midia_negativa?: string | null
          modalidade?: string | null
          natureza?: string | null
          observacoes?: string | null
          observacoes3?: string | null
          observacoes4?: string | null
          orgao?: string | null
          origem?: string
          parte_recorrente?: string | null
          planilha_equipe?: string
          processo_digits?: never
          processo_id?: string | null
          processo_numero?: string | null
          providencias?: string | null
          publicacao_djen_id?: string | null
          reclamada?: string | null
          reclamante?: string | null
          recolhimentos?: string | null
          relator?: string | null
          responsavel_planilha?: string | null
          resultado_proxima_sessao?: string | null
          retorno_esclarecimentos?: string | null
          semana_inicio?: string | null
          situacao_planilha?: string | null
          solicitacao_providencias_banco?: string | null
          solicitacao_rosa_oliveira?: string | null
          status_avaliacao?: string
          sustentacao_oral?: string | null
          tema?: string | null
          tipo_recurso?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pautas_tst_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
        ]
      }
      pautas_tst_responsaveis: {
        Row: {
          created_at: string
          id: string
          pauta_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          pauta_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          pauta_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pautas_tst_responsaveis_pauta_id_fkey"
            columns: ["pauta_id"]
            isOneToOne: false
            referencedRelation: "pautas_tst"
            referencedColumns: ["id"]
          },
        ]
      }
      pecas_geradas: {
        Row: {
          conteudo: string
          created_at: string
          criado_por: string | null
          custo_usd: number | null
          id: string
          modelo_ia: string | null
          observacoes: string | null
          processo_id: string | null
          revisado: boolean
          revisado_em: string | null
          revisado_por: string | null
          tese_id: string | null
          tipo_peca: string
          tokens_input: number | null
          tokens_output: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          conteudo?: string
          created_at?: string
          criado_por?: string | null
          custo_usd?: number | null
          id?: string
          modelo_ia?: string | null
          observacoes?: string | null
          processo_id?: string | null
          revisado?: boolean
          revisado_em?: string | null
          revisado_por?: string | null
          tese_id?: string | null
          tipo_peca?: string
          tokens_input?: number | null
          tokens_output?: number | null
          updated_at?: string
        }
        Update: {
          conteudo?: string
          created_at?: string
          criado_por?: string | null
          custo_usd?: number | null
          id?: string
          modelo_ia?: string | null
          observacoes?: string | null
          processo_id?: string | null
          revisado?: boolean
          revisado_em?: string | null
          revisado_por?: string | null
          tese_id?: string | null
          tipo_peca?: string
          tokens_input?: number | null
          tokens_output?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pecas_geradas_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pecas_geradas_tese_id_fkey"
            columns: ["tese_id"]
            isOneToOne: false
            referencedRelation: "teses_juridicas"
            referencedColumns: ["id"]
          },
        ]
      }
      pedidos_por_dossie: {
        Row: {
          created_at: string
          dossie: string
          id: string
          origem: string | null
          pedido: string
          pedido_normalizado: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dossie: string
          id?: string
          origem?: string | null
          pedido: string
          pedido_normalizado: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          dossie?: string
          id?: string
          origem?: string | null
          pedido?: string
          pedido_normalizado?: string
          updated_at?: string
        }
        Relationships: []
      }
      pedidos_por_dossie_cargas: {
        Row: {
          arquivo: string
          created_at: string
          dossies: number
          id: string
          importado_por: string | null
          pedidos_existentes: number
          pedidos_novos: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          arquivo: string
          created_at?: string
          dossies?: number
          id?: string
          importado_por?: string | null
          pedidos_existentes?: number
          pedidos_novos?: number
          updated_at?: string
        }
        Update: {
          arquivo?: string
          created_at?: string
          dossies?: number
          id?: string
          importado_por?: string | null
          pedidos_existentes?: number
          pedidos_novos?: number
          updated_at?: string
        }
        Relationships: []
      }
      pedidos_processo: {
        Row: {
          acordao: boolean | null
          created_at: string
          criado_por: string | null
          data: string | null
          desembargador_turma: string | null
          id: string
          juiz_sentenca: string | null
          lei: string | null
          ministro_turma_sessao: string | null
          observacao: string | null
          pedido: string
          processo_id: string
          relator: string | null
          resultado_recurso: string | null
          resultado_sentenca: string | null
          sentenca: boolean | null
          tst: boolean | null
          turma: string | null
          updated_at: string
          valor_pedido: number | null
        }
        ComputedFields: never
        Insert: {
          acordao?: boolean | null
          created_at?: string
          criado_por?: string | null
          data?: string | null
          desembargador_turma?: string | null
          id?: string
          juiz_sentenca?: string | null
          lei?: string | null
          ministro_turma_sessao?: string | null
          observacao?: string | null
          pedido: string
          processo_id: string
          relator?: string | null
          resultado_recurso?: string | null
          resultado_sentenca?: string | null
          sentenca?: boolean | null
          tst?: boolean | null
          turma?: string | null
          updated_at?: string
          valor_pedido?: number | null
        }
        Update: {
          acordao?: boolean | null
          created_at?: string
          criado_por?: string | null
          data?: string | null
          desembargador_turma?: string | null
          id?: string
          juiz_sentenca?: string | null
          lei?: string | null
          ministro_turma_sessao?: string | null
          observacao?: string | null
          pedido?: string
          processo_id?: string
          relator?: string | null
          resultado_recurso?: string | null
          resultado_sentenca?: string | null
          sentenca?: boolean | null
          tst?: boolean | null
          turma?: string | null
          updated_at?: string
          valor_pedido?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "pedidos_processo_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
        ]
      }
      permissoes_agendamento_coordenacao: {
        Row: {
          cargo: string | null
          coordenacao_id: string
          created_at: string
          id: string
          permitido: boolean
          tipo_item: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          cargo?: string | null
          coordenacao_id: string
          created_at?: string
          id?: string
          permitido?: boolean
          tipo_item: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          cargo?: string | null
          coordenacao_id?: string
          created_at?: string
          id?: string
          permitido?: boolean
          tipo_item?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "permissoes_agendamento_coordenacao_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: false
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      permissoes_menu_coordenacao: {
        Row: {
          cargo: string | null
          coordenacao_id: string
          created_at: string
          id: string
          menu_path: string
          permitido: boolean
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          cargo?: string | null
          coordenacao_id: string
          created_at?: string
          id?: string
          menu_path: string
          permitido?: boolean
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          cargo?: string | null
          coordenacao_id?: string
          created_at?: string
          id?: string
          menu_path?: string
          permitido?: boolean
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "permissoes_menu_coordenacao_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: false
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "permissoes_menu_coordenacao_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "permissoes_menu_coordenacao_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles_basic"
            referencedColumns: ["id"]
          },
        ]
      }
      permissoes_menu_usuario: {
        Row: {
          created_at: string
          id: string
          menu_path: string
          permitido: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          menu_path: string
          permitido?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          menu_path?: string
          permitido?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      permissoes_situacao_tipo_tarefa: {
        Row: {
          ativa: boolean
          comentario_obrigatorio: boolean
          coordenacao_id: string
          created_at: string
          created_by: string | null
          id: string
          perfis: string[]
          situacao: string
          tipo_tarefa: string
          updated_at: string
          usuarios: string[]
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          comentario_obrigatorio?: boolean
          coordenacao_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          perfis?: string[]
          situacao: string
          tipo_tarefa: string
          updated_at?: string
          usuarios?: string[]
        }
        Update: {
          ativa?: boolean
          comentario_obrigatorio?: boolean
          coordenacao_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          perfis?: string[]
          situacao?: string
          tipo_tarefa?: string
          updated_at?: string
          usuarios?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "permissoes_situacao_tipo_tarefa_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: false
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      pje_direto_cron_token: {
        Row: {
          id: number
          token: string
        }
        ComputedFields: never
        Insert: {
          id?: number
          token?: string
        }
        Update: {
          id?: number
          token?: string
        }
        Relationships: []
      }
      processo_jurisprudencias: {
        Row: {
          created_at: string
          criado_por: string
          dta_julgamento: string | null
          dta_publicacao: string | null
          ementa: string | null
          id: string
          id_tst: string
          numero_formatado: string | null
          observacao: string | null
          orgao_judicante: string | null
          processo_id: string
          relator: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          criado_por?: string
          dta_julgamento?: string | null
          dta_publicacao?: string | null
          ementa?: string | null
          id?: string
          id_tst: string
          numero_formatado?: string | null
          observacao?: string | null
          orgao_judicante?: string | null
          processo_id: string
          relator?: string | null
        }
        Update: {
          created_at?: string
          criado_por?: string
          dta_julgamento?: string | null
          dta_publicacao?: string | null
          ementa?: string | null
          id?: string
          id_tst?: string
          numero_formatado?: string | null
          observacao?: string | null
          orgao_judicante?: string | null
          processo_id?: string
          relator?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "processo_jurisprudencias_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
        ]
      }
      processo_jurisprudencias_tribunais: {
        Row: {
          created_at: string
          criado_por: string
          decisao: NonNullable<Json>
          id: string
          id_externo: string
          link_oficial: string | null
          observacao: string | null
          processo_id: string
          tribunal: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          criado_por?: string
          decisao?: NonNullable<Json>
          id?: string
          id_externo: string
          link_oficial?: string | null
          observacao?: string | null
          processo_id: string
          tribunal: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          criado_por?: string
          decisao?: NonNullable<Json>
          id?: string
          id_externo?: string
          link_oficial?: string | null
          observacao?: string | null
          processo_id?: string
          tribunal?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "processo_jurisprudencias_tribunais_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
        ]
      }
      processo_tags_catalogo: {
        Row: {
          ativo: boolean
          cor: string
          created_at: string
          created_by: string | null
          id: string
          nome: string
          ordem: number
          publica: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          cor?: string
          created_at?: string
          created_by?: string | null
          id?: string
          nome: string
          ordem?: number
          publica?: boolean
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          cor?: string
          created_at?: string
          created_by?: string | null
          id?: string
          nome?: string
          ordem?: number
          publica?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      processos: {
        Row: {
          acompanhamento_ativado_em: string | null
          acompanhamento_com_anexos: boolean
          acompanhamento_especial: boolean
          acompanhamento_freq_diaria: number
          acompanhamento_ia: boolean
          acompanhamento_ia_alterado_em: string | null
          acompanhamento_ia_alterado_por: string | null
          acompanhamento_tentativas_dia: number
          acompanhamento_tribunais_superiores: boolean
          acompanhamento_ultima_checagem_em: string | null
          acompanhamento_ultima_falha: string | null
          acompanhamento_ultima_tentativa_em: string | null
          acompanhamento_ultimo_step_date: string | null
          adicao_baixa: string | null
          advogado_externo: string | null
          advogado_responsavel_id: string | null
          advogados_identificados: Json | null
          andamento_atual: string | null
          aparelhamento_banco: string | null
          aparelhamento_reclamante: string | null
          area: string
          assunto: string | null
          ativo_passivo: string | null
          auto_infracao: string | null
          autor: string | null
          benner_atualizado: boolean | null
          calculo_validado: string | null
          cargo_reconhecimento_vinculo: string | null
          categoria_importacao: string | null
          chance_exito_banco: string | null
          chance_exito_reclamante: string | null
          classe: string | null
          cliente_id: string | null
          cnpj_fiscalizado: string | null
          comarca: string | null
          coordenacao_id: string | null
          cpf_cnpj_parte_contraria: string | null
          created_at: string
          criado_por_tst: string | null
          custo_encerramento: number | null
          dados_relatorio_cliente: NonNullable<Json>
          data_arquivamento: string | null
          data_citacao: string | null
          data_consulta: string | null
          data_desligamento: string | null
          data_distribuicao: string | null
          data_encerramento: string | null
          data_encerramento_cobranca: string | null
          data_fatal: string | null
          data_fato_gerador: string | null
          data_hora_encerramento: string | null
          data_lavratura: string | null
          data_recebimento: string | null
          data_situacao: string | null
          data_transito_estimada: string | null
          decisao_quarteirizado: string | null
          decisao_tst: string | null
          deposito_judicial: number | null
          deposito_judicial_tst: string | null
          depositos_vinculados: string | null
          descricao: string | null
          dossie_tst: string | null
          empresa_terceirizada: string | null
          entidade: string | null
          epoca_razao: string | null
          equipe_tst: string | null
          esfera: string | null
          execucao_tst: string | null
          fase: string | null
          fiscal_responsavel: string | null
          forma_pagamento: string | null
          formulario_tst: string | null
          funcao: string | null
          funcao_parte_contraria: string | null
          honra_tst: string | null
          id: string
          identificador_projuris: string | null
          impactante: boolean
          instancia: string | null
          judit_campos: NonNullable<Json>
          judit_ia_observacoes: string | null
          justica: string | null
          justificativa_risco: string | null
          lei_13467_2017: string | null
          localidade: string | null
          materia: string | null
          materia_mpt: string | null
          materias_recurso_banco: string | null
          materias_recurso_reclamante: string | null
          midia_negativa_tst: string | null
          monitorar_andamentos: boolean
          monitorar_djen: boolean | null
          motivo_encerramento: string | null
          mudanca_risco: boolean | null
          multa_custas_tst: string | null
          natureza: string | null
          natureza_financeira: string | null
          nit_fiscalizado: string | null
          nome_cliente_envolvido: string | null
          numero: string
          numeros_tribunais_superiores: NonNullable<Json>
          objeto: string | null
          observacao_advogado: string | null
          observacao_cobranca: string | null
          observacao_resp_subsidiaria: string | null
          observacoes_processo: string | null
          orgao_julgador: string | null
          orgao_origem: string | null
          parte_recorrente_tst: string | null
          pasta_cliente: string | null
          pasta_fisica: string | null
          pasta_id: string | null
          pedido_acidente_doenca: string | null
          pedido_adicional_noturno: string | null
          pedido_danos_materiais: string | null
          pedido_danos_morais_acidente: string | null
          pedido_danos_morais_assedio: string | null
          pedido_danos_morais_outros: string | null
          pedido_descaract_jornada_12_36: string | null
          pedido_diferencas_salariais: string | null
          pedido_dobras: string | null
          pedido_domingos_feriados: string | null
          pedido_estabilidade: string | null
          pedido_excesso_jornada: string | null
          pedido_indenizacao_substitutiva: string | null
          pedido_insalubridade_periculosidade: string | null
          pedido_intervalo_interjornada: string | null
          pedido_intervalo_intrajornada: string | null
          pedido_limbo_previdenciario: string | null
          pedido_multas_ccts: string | null
          pedido_multas_clt: string | null
          pedido_pensao_vitalicia: string | null
          pedido_plantoes_extras: string | null
          pedido_reconhecimento_vinculo: string | null
          pedido_rescisao_indireta: string | null
          pedido_reversao_justa_causa: string | null
          pedido_reversao_pedido_demissao: string | null
          pedido_sobrecarga_trabalho: string | null
          pedido_valor: string | null
          pedidos: string | null
          periodo_condenacao: string | null
          periodo_contratacao: string | null
          periodo_laborado: string | null
          polo_ativo: string | null
          polo_passivo: string | null
          prazo_fatal_conferido: boolean
          prazo_fatal_conferido_em: string | null
          prazo_fatal_conferido_por: string | null
          preparo_tst: string | null
          prioridade_djen: boolean
          probabilidade: string | null
          processo_coletivo_origem: string | null
          processos_relacionados: string | null
          providencias_tst: string | null
          provisionamento_possivel: number | null
          provisionamento_provavel: number | null
          provisionamento_remoto: number | null
          rateio: string | null
          reclamados: string | null
          reclamante: string | null
          recurso_terceiros_tst: string | null
          relator: string | null
          relator_favorabilidade: string | null
          relator_tst: string | null
          relatorio_origem: string | null
          requerido: string | null
          responsabilidade_antes_data: number | null
          responsabilidade_apos_data: number | null
          responsabilidade_subsidiaria: string | null
          responsabilidade_tipo: string | null
          responsaveis_projuris: string | null
          responsavel_tst: string | null
          responsavel_tst_id: string | null
          resultado: string | null
          resumo_ia_tst: string | null
          risco: string | null
          risco_anterior: string | null
          risco_atual: string | null
          rito_processual: string | null
          segredo_justica: boolean | null
          setor: string | null
          sigla_unidade: string | null
          sistema: string | null
          situacao_original: string | null
          status: Database["public"]["Enums"]["status_processo"]
          status_pedido: string | null
          status_transito: string | null
          status_tst: string | null
          substituido_nome: string | null
          sugestao_providencia_tst: string | null
          tema_tst: string | null
          terceiro_envolvido: string | null
          tipo_controladora: string | null
          tipo_estabilidade: string | null
          tipo_pagamento: string | null
          tipo_processo: string | null
          tipo_recurso_banco: string | null
          tipo_recurso_reclamante: string | null
          transitado_julgado: boolean | null
          transito_julgado_tst: string | null
          tribunal: string | null
          turma_favorabilidade: string | null
          turma_tst: string | null
          uf: string | null
          ultima_consulta_judit: string | null
          ultimo_andamento_mpt: string | null
          unidade_cliente: string | null
          updated_at: string
          valor_causa: number | null
          valor_condenacao: number | null
          valor_multa: number | null
          valor_pagamento: number | null
          valor_pago: number | null
          valor_perda_anterior: number | null
          valor_perda_atual: number | null
          valor_provisionado: number | null
          vara: string | null
        }
        ComputedFields: never
        Insert: {
          acompanhamento_ativado_em?: string | null
          acompanhamento_com_anexos?: boolean
          acompanhamento_especial?: boolean
          acompanhamento_freq_diaria?: number
          acompanhamento_ia?: boolean
          acompanhamento_ia_alterado_em?: string | null
          acompanhamento_ia_alterado_por?: string | null
          acompanhamento_tentativas_dia?: number
          acompanhamento_tribunais_superiores?: boolean
          acompanhamento_ultima_checagem_em?: string | null
          acompanhamento_ultima_falha?: string | null
          acompanhamento_ultima_tentativa_em?: string | null
          acompanhamento_ultimo_step_date?: string | null
          adicao_baixa?: string | null
          advogado_externo?: string | null
          advogado_responsavel_id?: string | null
          advogados_identificados?: Json | null
          andamento_atual?: string | null
          aparelhamento_banco?: string | null
          aparelhamento_reclamante?: string | null
          area: string
          assunto?: string | null
          ativo_passivo?: string | null
          auto_infracao?: string | null
          autor?: string | null
          benner_atualizado?: boolean | null
          calculo_validado?: string | null
          cargo_reconhecimento_vinculo?: string | null
          categoria_importacao?: string | null
          chance_exito_banco?: string | null
          chance_exito_reclamante?: string | null
          classe?: string | null
          cliente_id?: string | null
          cnpj_fiscalizado?: string | null
          comarca?: string | null
          coordenacao_id?: string | null
          cpf_cnpj_parte_contraria?: string | null
          created_at?: string
          criado_por_tst?: string | null
          custo_encerramento?: number | null
          dados_relatorio_cliente?: NonNullable<Json>
          data_arquivamento?: string | null
          data_citacao?: string | null
          data_consulta?: string | null
          data_desligamento?: string | null
          data_distribuicao?: string | null
          data_encerramento?: string | null
          data_encerramento_cobranca?: string | null
          data_fatal?: string | null
          data_fato_gerador?: string | null
          data_hora_encerramento?: string | null
          data_lavratura?: string | null
          data_recebimento?: string | null
          data_situacao?: string | null
          data_transito_estimada?: string | null
          decisao_quarteirizado?: string | null
          decisao_tst?: string | null
          deposito_judicial?: number | null
          deposito_judicial_tst?: string | null
          depositos_vinculados?: string | null
          descricao?: string | null
          dossie_tst?: string | null
          empresa_terceirizada?: string | null
          entidade?: string | null
          epoca_razao?: string | null
          equipe_tst?: string | null
          esfera?: string | null
          execucao_tst?: string | null
          fase?: string | null
          fiscal_responsavel?: string | null
          forma_pagamento?: string | null
          formulario_tst?: string | null
          funcao?: string | null
          funcao_parte_contraria?: string | null
          honra_tst?: string | null
          id?: string
          identificador_projuris?: string | null
          impactante?: boolean
          instancia?: string | null
          judit_campos?: NonNullable<Json>
          judit_ia_observacoes?: string | null
          justica?: string | null
          justificativa_risco?: string | null
          lei_13467_2017?: string | null
          localidade?: string | null
          materia?: string | null
          materia_mpt?: string | null
          materias_recurso_banco?: string | null
          materias_recurso_reclamante?: string | null
          midia_negativa_tst?: string | null
          monitorar_andamentos?: boolean
          monitorar_djen?: boolean | null
          motivo_encerramento?: string | null
          mudanca_risco?: boolean | null
          multa_custas_tst?: string | null
          natureza?: string | null
          natureza_financeira?: string | null
          nit_fiscalizado?: string | null
          nome_cliente_envolvido?: string | null
          numero: string
          numeros_tribunais_superiores?: NonNullable<Json>
          objeto?: string | null
          observacao_advogado?: string | null
          observacao_cobranca?: string | null
          observacao_resp_subsidiaria?: string | null
          observacoes_processo?: string | null
          orgao_julgador?: string | null
          orgao_origem?: string | null
          parte_recorrente_tst?: string | null
          pasta_cliente?: string | null
          pasta_fisica?: string | null
          pasta_id?: string | null
          pedido_acidente_doenca?: string | null
          pedido_adicional_noturno?: string | null
          pedido_danos_materiais?: string | null
          pedido_danos_morais_acidente?: string | null
          pedido_danos_morais_assedio?: string | null
          pedido_danos_morais_outros?: string | null
          pedido_descaract_jornada_12_36?: string | null
          pedido_diferencas_salariais?: string | null
          pedido_dobras?: string | null
          pedido_domingos_feriados?: string | null
          pedido_estabilidade?: string | null
          pedido_excesso_jornada?: string | null
          pedido_indenizacao_substitutiva?: string | null
          pedido_insalubridade_periculosidade?: string | null
          pedido_intervalo_interjornada?: string | null
          pedido_intervalo_intrajornada?: string | null
          pedido_limbo_previdenciario?: string | null
          pedido_multas_ccts?: string | null
          pedido_multas_clt?: string | null
          pedido_pensao_vitalicia?: string | null
          pedido_plantoes_extras?: string | null
          pedido_reconhecimento_vinculo?: string | null
          pedido_rescisao_indireta?: string | null
          pedido_reversao_justa_causa?: string | null
          pedido_reversao_pedido_demissao?: string | null
          pedido_sobrecarga_trabalho?: string | null
          pedido_valor?: string | null
          pedidos?: string | null
          periodo_condenacao?: string | null
          periodo_contratacao?: string | null
          periodo_laborado?: string | null
          polo_ativo?: string | null
          polo_passivo?: string | null
          prazo_fatal_conferido?: boolean
          prazo_fatal_conferido_em?: string | null
          prazo_fatal_conferido_por?: string | null
          preparo_tst?: string | null
          prioridade_djen?: boolean
          probabilidade?: string | null
          processo_coletivo_origem?: string | null
          processos_relacionados?: string | null
          providencias_tst?: string | null
          provisionamento_possivel?: number | null
          provisionamento_provavel?: number | null
          provisionamento_remoto?: number | null
          rateio?: string | null
          reclamados?: string | null
          reclamante?: string | null
          recurso_terceiros_tst?: string | null
          relator?: string | null
          relator_favorabilidade?: string | null
          relator_tst?: string | null
          relatorio_origem?: string | null
          requerido?: string | null
          responsabilidade_antes_data?: number | null
          responsabilidade_apos_data?: number | null
          responsabilidade_subsidiaria?: string | null
          responsabilidade_tipo?: string | null
          responsaveis_projuris?: string | null
          responsavel_tst?: string | null
          responsavel_tst_id?: string | null
          resultado?: string | null
          resumo_ia_tst?: string | null
          risco?: string | null
          risco_anterior?: string | null
          risco_atual?: string | null
          rito_processual?: string | null
          segredo_justica?: boolean | null
          setor?: string | null
          sigla_unidade?: string | null
          sistema?: string | null
          situacao_original?: string | null
          status?: Database["public"]["Enums"]["status_processo"]
          status_pedido?: string | null
          status_transito?: string | null
          status_tst?: string | null
          substituido_nome?: string | null
          sugestao_providencia_tst?: string | null
          tema_tst?: string | null
          terceiro_envolvido?: string | null
          tipo_controladora?: string | null
          tipo_estabilidade?: string | null
          tipo_pagamento?: string | null
          tipo_processo?: string | null
          tipo_recurso_banco?: string | null
          tipo_recurso_reclamante?: string | null
          transitado_julgado?: boolean | null
          transito_julgado_tst?: string | null
          tribunal?: string | null
          turma_favorabilidade?: string | null
          turma_tst?: string | null
          uf?: string | null
          ultima_consulta_judit?: string | null
          ultimo_andamento_mpt?: string | null
          unidade_cliente?: string | null
          updated_at?: string
          valor_causa?: number | null
          valor_condenacao?: number | null
          valor_multa?: number | null
          valor_pagamento?: number | null
          valor_pago?: number | null
          valor_perda_anterior?: number | null
          valor_perda_atual?: number | null
          valor_provisionado?: number | null
          vara?: string | null
        }
        Update: {
          acompanhamento_ativado_em?: string | null
          acompanhamento_com_anexos?: boolean
          acompanhamento_especial?: boolean
          acompanhamento_freq_diaria?: number
          acompanhamento_ia?: boolean
          acompanhamento_ia_alterado_em?: string | null
          acompanhamento_ia_alterado_por?: string | null
          acompanhamento_tentativas_dia?: number
          acompanhamento_tribunais_superiores?: boolean
          acompanhamento_ultima_checagem_em?: string | null
          acompanhamento_ultima_falha?: string | null
          acompanhamento_ultima_tentativa_em?: string | null
          acompanhamento_ultimo_step_date?: string | null
          adicao_baixa?: string | null
          advogado_externo?: string | null
          advogado_responsavel_id?: string | null
          advogados_identificados?: Json | null
          andamento_atual?: string | null
          aparelhamento_banco?: string | null
          aparelhamento_reclamante?: string | null
          area?: string
          assunto?: string | null
          ativo_passivo?: string | null
          auto_infracao?: string | null
          autor?: string | null
          benner_atualizado?: boolean | null
          calculo_validado?: string | null
          cargo_reconhecimento_vinculo?: string | null
          categoria_importacao?: string | null
          chance_exito_banco?: string | null
          chance_exito_reclamante?: string | null
          classe?: string | null
          cliente_id?: string | null
          cnpj_fiscalizado?: string | null
          comarca?: string | null
          coordenacao_id?: string | null
          cpf_cnpj_parte_contraria?: string | null
          created_at?: string
          criado_por_tst?: string | null
          custo_encerramento?: number | null
          dados_relatorio_cliente?: NonNullable<Json>
          data_arquivamento?: string | null
          data_citacao?: string | null
          data_consulta?: string | null
          data_desligamento?: string | null
          data_distribuicao?: string | null
          data_encerramento?: string | null
          data_encerramento_cobranca?: string | null
          data_fatal?: string | null
          data_fato_gerador?: string | null
          data_hora_encerramento?: string | null
          data_lavratura?: string | null
          data_recebimento?: string | null
          data_situacao?: string | null
          data_transito_estimada?: string | null
          decisao_quarteirizado?: string | null
          decisao_tst?: string | null
          deposito_judicial?: number | null
          deposito_judicial_tst?: string | null
          depositos_vinculados?: string | null
          descricao?: string | null
          dossie_tst?: string | null
          empresa_terceirizada?: string | null
          entidade?: string | null
          epoca_razao?: string | null
          equipe_tst?: string | null
          esfera?: string | null
          execucao_tst?: string | null
          fase?: string | null
          fiscal_responsavel?: string | null
          forma_pagamento?: string | null
          formulario_tst?: string | null
          funcao?: string | null
          funcao_parte_contraria?: string | null
          honra_tst?: string | null
          id?: string
          identificador_projuris?: string | null
          impactante?: boolean
          instancia?: string | null
          judit_campos?: NonNullable<Json>
          judit_ia_observacoes?: string | null
          justica?: string | null
          justificativa_risco?: string | null
          lei_13467_2017?: string | null
          localidade?: string | null
          materia?: string | null
          materia_mpt?: string | null
          materias_recurso_banco?: string | null
          materias_recurso_reclamante?: string | null
          midia_negativa_tst?: string | null
          monitorar_andamentos?: boolean
          monitorar_djen?: boolean | null
          motivo_encerramento?: string | null
          mudanca_risco?: boolean | null
          multa_custas_tst?: string | null
          natureza?: string | null
          natureza_financeira?: string | null
          nit_fiscalizado?: string | null
          nome_cliente_envolvido?: string | null
          numero?: string
          numeros_tribunais_superiores?: NonNullable<Json>
          objeto?: string | null
          observacao_advogado?: string | null
          observacao_cobranca?: string | null
          observacao_resp_subsidiaria?: string | null
          observacoes_processo?: string | null
          orgao_julgador?: string | null
          orgao_origem?: string | null
          parte_recorrente_tst?: string | null
          pasta_cliente?: string | null
          pasta_fisica?: string | null
          pasta_id?: string | null
          pedido_acidente_doenca?: string | null
          pedido_adicional_noturno?: string | null
          pedido_danos_materiais?: string | null
          pedido_danos_morais_acidente?: string | null
          pedido_danos_morais_assedio?: string | null
          pedido_danos_morais_outros?: string | null
          pedido_descaract_jornada_12_36?: string | null
          pedido_diferencas_salariais?: string | null
          pedido_dobras?: string | null
          pedido_domingos_feriados?: string | null
          pedido_estabilidade?: string | null
          pedido_excesso_jornada?: string | null
          pedido_indenizacao_substitutiva?: string | null
          pedido_insalubridade_periculosidade?: string | null
          pedido_intervalo_interjornada?: string | null
          pedido_intervalo_intrajornada?: string | null
          pedido_limbo_previdenciario?: string | null
          pedido_multas_ccts?: string | null
          pedido_multas_clt?: string | null
          pedido_pensao_vitalicia?: string | null
          pedido_plantoes_extras?: string | null
          pedido_reconhecimento_vinculo?: string | null
          pedido_rescisao_indireta?: string | null
          pedido_reversao_justa_causa?: string | null
          pedido_reversao_pedido_demissao?: string | null
          pedido_sobrecarga_trabalho?: string | null
          pedido_valor?: string | null
          pedidos?: string | null
          periodo_condenacao?: string | null
          periodo_contratacao?: string | null
          periodo_laborado?: string | null
          polo_ativo?: string | null
          polo_passivo?: string | null
          prazo_fatal_conferido?: boolean
          prazo_fatal_conferido_em?: string | null
          prazo_fatal_conferido_por?: string | null
          preparo_tst?: string | null
          prioridade_djen?: boolean
          probabilidade?: string | null
          processo_coletivo_origem?: string | null
          processos_relacionados?: string | null
          providencias_tst?: string | null
          provisionamento_possivel?: number | null
          provisionamento_provavel?: number | null
          provisionamento_remoto?: number | null
          rateio?: string | null
          reclamados?: string | null
          reclamante?: string | null
          recurso_terceiros_tst?: string | null
          relator?: string | null
          relator_favorabilidade?: string | null
          relator_tst?: string | null
          relatorio_origem?: string | null
          requerido?: string | null
          responsabilidade_antes_data?: number | null
          responsabilidade_apos_data?: number | null
          responsabilidade_subsidiaria?: string | null
          responsabilidade_tipo?: string | null
          responsaveis_projuris?: string | null
          responsavel_tst?: string | null
          responsavel_tst_id?: string | null
          resultado?: string | null
          resumo_ia_tst?: string | null
          risco?: string | null
          risco_anterior?: string | null
          risco_atual?: string | null
          rito_processual?: string | null
          segredo_justica?: boolean | null
          setor?: string | null
          sigla_unidade?: string | null
          sistema?: string | null
          situacao_original?: string | null
          status?: Database["public"]["Enums"]["status_processo"]
          status_pedido?: string | null
          status_transito?: string | null
          status_tst?: string | null
          substituido_nome?: string | null
          sugestao_providencia_tst?: string | null
          tema_tst?: string | null
          terceiro_envolvido?: string | null
          tipo_controladora?: string | null
          tipo_estabilidade?: string | null
          tipo_pagamento?: string | null
          tipo_processo?: string | null
          tipo_recurso_banco?: string | null
          tipo_recurso_reclamante?: string | null
          transitado_julgado?: boolean | null
          transito_julgado_tst?: string | null
          tribunal?: string | null
          turma_favorabilidade?: string | null
          turma_tst?: string | null
          uf?: string | null
          ultima_consulta_judit?: string | null
          ultimo_andamento_mpt?: string | null
          unidade_cliente?: string | null
          updated_at?: string
          valor_causa?: number | null
          valor_condenacao?: number | null
          valor_multa?: number | null
          valor_pagamento?: number | null
          valor_pago?: number | null
          valor_perda_anterior?: number | null
          valor_perda_atual?: number | null
          valor_provisionado?: number | null
          vara?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "processos_advogado_responsavel_id_fkey"
            columns: ["advogado_responsavel_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "processos_advogado_responsavel_id_fkey"
            columns: ["advogado_responsavel_id"]
            isOneToOne: false
            referencedRelation: "profiles_basic"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "processos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "processos_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: false
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "processos_pasta_id_fkey"
            columns: ["pasta_id"]
            isOneToOne: false
            referencedRelation: "pastas"
            referencedColumns: ["id"]
          },
        ]
      }
      processos_capturados: {
        Row: {
          assunto: string | null
          captura_id: string | null
          classe: string | null
          cofre_senha_id: string | null
          created_at: string
          dados_completos: Json | null
          data_distribuicao: string | null
          documentos: Json | null
          id: string
          movimentacoes: Json | null
          partes: Json | null
          processo_numero: string
          sistema: string
          situacao: string | null
          tribunal: string | null
          ultima_atualizacao: string | null
          updated_at: string
          valor_causa: number | null
          vara: string | null
        }
        ComputedFields: never
        Insert: {
          assunto?: string | null
          captura_id?: string | null
          classe?: string | null
          cofre_senha_id?: string | null
          created_at?: string
          dados_completos?: Json | null
          data_distribuicao?: string | null
          documentos?: Json | null
          id?: string
          movimentacoes?: Json | null
          partes?: Json | null
          processo_numero: string
          sistema: string
          situacao?: string | null
          tribunal?: string | null
          ultima_atualizacao?: string | null
          updated_at?: string
          valor_causa?: number | null
          vara?: string | null
        }
        Update: {
          assunto?: string | null
          captura_id?: string | null
          classe?: string | null
          cofre_senha_id?: string | null
          created_at?: string
          dados_completos?: Json | null
          data_distribuicao?: string | null
          documentos?: Json | null
          id?: string
          movimentacoes?: Json | null
          partes?: Json | null
          processo_numero?: string
          sistema?: string
          situacao?: string | null
          tribunal?: string | null
          ultima_atualizacao?: string | null
          updated_at?: string
          valor_causa?: number | null
          vara?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "processos_capturados_captura_id_fkey"
            columns: ["captura_id"]
            isOneToOne: false
            referencedRelation: "capturas_intimacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "processos_capturados_cofre_senha_id_fkey"
            columns: ["cofre_senha_id"]
            isOneToOne: false
            referencedRelation: "cofre_senhas"
            referencedColumns: ["id"]
          },
        ]
      }
      processos_coordenacoes_responsaveis: {
        Row: {
          coordenacao_id: string
          created_at: string
          created_by: string | null
          id: string
          principal: boolean
          processo_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          coordenacao_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          principal?: boolean
          processo_id: string
          updated_at?: string
        }
        Update: {
          coordenacao_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          principal?: boolean
          processo_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "processos_coordenacoes_responsaveis_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: false
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "processos_coordenacoes_responsaveis_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
        ]
      }
      processos_documentos_download: {
        Row: {
          cofre_senha_id: string | null
          created_at: string
          data_documento: string | null
          downloaded_at: string | null
          downloaded_by: string | null
          id: string
          mensagem_erro: string | null
          nome_arquivo: string
          processo_id: string
          status_download: string
          storage_path: string
          tamanho_bytes: number | null
          tipo_documento: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cofre_senha_id?: string | null
          created_at?: string
          data_documento?: string | null
          downloaded_at?: string | null
          downloaded_by?: string | null
          id?: string
          mensagem_erro?: string | null
          nome_arquivo: string
          processo_id: string
          status_download?: string
          storage_path: string
          tamanho_bytes?: number | null
          tipo_documento?: string
          updated_at?: string
        }
        Update: {
          cofre_senha_id?: string | null
          created_at?: string
          data_documento?: string | null
          downloaded_at?: string | null
          downloaded_by?: string | null
          id?: string
          mensagem_erro?: string | null
          nome_arquivo?: string
          processo_id?: string
          status_download?: string
          storage_path?: string
          tamanho_bytes?: number | null
          tipo_documento?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "processos_documentos_download_cofre_senha_id_fkey"
            columns: ["cofre_senha_id"]
            isOneToOne: false
            referencedRelation: "cofre_senhas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "processos_documentos_download_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
        ]
      }
      processos_partes: {
        Row: {
          created_at: string
          created_by: string | null
          documento: string | null
          fonte: string
          id: string
          is_advogado: boolean
          lado_efetivo: string | null
          nome: string
          polo: string | null
          processo_id: string
          raw: Json | null
          tipo_pessoa: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          documento?: string | null
          fonte?: string
          id?: string
          is_advogado?: boolean
          lado_efetivo?: string | null
          nome: string
          polo?: string | null
          processo_id: string
          raw?: Json | null
          tipo_pessoa?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          documento?: string | null
          fonte?: string
          id?: string
          is_advogado?: boolean
          lado_efetivo?: string | null
          nome?: string
          polo?: string | null
          processo_id?: string
          raw?: Json | null
          tipo_pessoa?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "processos_partes_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
        ]
      }
      processos_responsaveis: {
        Row: {
          ativo: boolean | null
          coordenacao_id: string | null
          created_at: string
          id: string
          papel: string | null
          processo_id: string
          updated_at: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          coordenacao_id?: string | null
          created_at?: string
          id?: string
          papel?: string | null
          processo_id: string
          updated_at?: string
          usuario_id: string
        }
        Update: {
          ativo?: boolean | null
          coordenacao_id?: string | null
          created_at?: string
          id?: string
          papel?: string | null
          processo_id?: string
          updated_at?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "processos_responsaveis_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: false
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "processos_responsaveis_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "processos_responsaveis_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "processos_responsaveis_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "profiles_basic"
            referencedColumns: ["id"]
          },
        ]
      }
      processos_testemunhas: {
        Row: {
          arrolada_por: string | null
          cpf_rg: string | null
          created_at: string
          created_by: string | null
          email: string | null
          id: string
          nome: string
          observacoes: string | null
          processo_id: string
          telefone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          arrolada_por?: string | null
          cpf_rg?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          nome: string
          observacoes?: string | null
          processo_id: string
          telefone?: string | null
          updated_at?: string
        }
        Update: {
          arrolada_por?: string | null
          cpf_rg?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          nome?: string
          observacoes?: string | null
          processo_id?: string
          telefone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "processos_testemunhas_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
        ]
      }
      processos_vinculos: {
        Row: {
          created_at: string
          created_by: string | null
          descricao: string | null
          id: string
          processo_origem_id: string
          processo_vinculado_id: string
          tipo_vinculo: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          id?: string
          processo_origem_id: string
          processo_vinculado_id: string
          tipo_vinculo: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          id?: string
          processo_origem_id?: string
          processo_vinculado_id?: string
          tipo_vinculo?: string
        }
        Relationships: [
          {
            foreignKeyName: "processos_vinculos_processo_origem_id_fkey"
            columns: ["processo_origem_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "processos_vinculos_processo_vinculado_id_fkey"
            columns: ["processo_vinculado_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
        ]
      }
      processos_vinculos_auditoria: {
        Row: {
          acao: string
          created_at: string
          id: string
          processo_origem_id: string | null
          processo_vinculado_id: string | null
          tipo_vinculo: string | null
          usuario_id: string | null
          vinculo_id: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          created_at?: string
          id?: string
          processo_origem_id?: string | null
          processo_vinculado_id?: string | null
          tipo_vinculo?: string | null
          usuario_id?: string | null
          vinculo_id?: string | null
        }
        Update: {
          acao?: string
          created_at?: string
          id?: string
          processo_origem_id?: string | null
          processo_vinculado_id?: string | null
          tipo_vinculo?: string | null
          usuario_id?: string | null
          vinculo_id?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          area_principal: string | null
          ativo: boolean
          avatar_url: string | null
          coordenacao_padrao_id: string | null
          created_at: string
          email: string
          filial: string | null
          id: string
          nome: string
          notificacoes_email: boolean
          notificacoes_email_360: boolean
          oab: string | null
          pref_ordenacao_dist_tst: Json | null
          telefone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area_principal?: string | null
          ativo?: boolean
          avatar_url?: string | null
          coordenacao_padrao_id?: string | null
          created_at?: string
          email: string
          filial?: string | null
          id: string
          nome: string
          notificacoes_email?: boolean
          notificacoes_email_360?: boolean
          oab?: string | null
          pref_ordenacao_dist_tst?: Json | null
          telefone?: string | null
          updated_at?: string
        }
        Update: {
          area_principal?: string | null
          ativo?: boolean
          avatar_url?: string | null
          coordenacao_padrao_id?: string | null
          created_at?: string
          email?: string
          filial?: string | null
          id?: string
          nome?: string
          notificacoes_email?: boolean
          notificacoes_email_360?: boolean
          oab?: string | null
          pref_ordenacao_dist_tst?: Json | null
          telefone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_coordenacao_padrao_id_fkey"
            columns: ["coordenacao_padrao_id"]
            isOneToOne: false
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      projuris_vinculo_stage: {
        Row: {
          chave: string
          extra: string | null
          tipo: string
          valor: string
        }
        ComputedFields: never
        Insert: {
          chave: string
          extra?: string | null
          tipo: string
          valor: string
        }
        Update: {
          chave?: string
          extra?: string | null
          tipo?: string
          valor?: string
        }
        Relationships: []
      }
      prompts_ia_publicacoes: {
        Row: {
          ativo: boolean
          coordenacao_id: string
          created_at: string
          created_by: string | null
          id: string
          prompt: string
          tipo_item: Database["public"]["Enums"]["tipo_item_prompt_ia"]
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          coordenacao_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          prompt: string
          tipo_item: Database["public"]["Enums"]["tipo_item_prompt_ia"]
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          ativo?: boolean
          coordenacao_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          prompt?: string
          tipo_item?: Database["public"]["Enums"]["tipo_item_prompt_ia"]
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "prompts_ia_publicacoes_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: false
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      prompts_ia_tst: {
        Row: {
          ativo: boolean
          coordenacao_id: string
          created_at: string
          created_by: string | null
          descricao: string | null
          id: string
          modelo: string
          prompt: string
          titulo: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          coordenacao_id: string
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          id?: string
          modelo?: string
          prompt: string
          titulo: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          ativo?: boolean
          coordenacao_id?: string
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          id?: string
          modelo?: string
          prompt?: string
          titulo?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "prompts_ia_tst_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: false
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      publicacoes_djen: {
        Row: {
          advogados_json: Json | null
          conteudo: string | null
          coordenacao_id: string | null
          created_at: string
          data_disponibilizacao: string | null
          data_publicacao: string | null
          dedup_conteudo_key: string | null
          dedup_data_ref: string | null
          dedup_head_norm: string | null
          dedup_key: string | null
          dedup_processo_digits: string | null
          execucao_id: string | null
          fonte: string | null
          hash_conteudo: string
          id: string
          id_djen: string | null
          id_kurier: string | null
          importada_de_descartada: boolean | null
          kurier_login: string | null
          lida: boolean
          meio: string | null
          monitoramento_id: string
          orgao: string | null
          partes_json: Json | null
          polo_ativo: string | null
          polo_passivo: string | null
          processo_id: string | null
          processo_numero: string | null
          publicacao_unica: boolean
          resumo_gerado_em: string | null
          resumo_ia: string | null
          status: Database["public"]["Enums"]["djen_status"]
          tipo_comunicacao: string | null
          tipo_publicacao: string
          tribunal: string | null
        }
        ComputedFields: never
        Insert: {
          advogados_json?: Json | null
          conteudo?: string | null
          coordenacao_id?: string | null
          created_at?: string
          data_disponibilizacao?: string | null
          data_publicacao?: string | null
          dedup_conteudo_key?: string | null
          dedup_data_ref?: string | null
          dedup_head_norm?: string | null
          dedup_key?: string | null
          dedup_processo_digits?: string | null
          execucao_id?: string | null
          fonte?: string | null
          hash_conteudo: string
          id?: string
          id_djen?: string | null
          id_kurier?: string | null
          importada_de_descartada?: boolean | null
          kurier_login?: string | null
          lida?: boolean
          meio?: string | null
          monitoramento_id: string
          orgao?: string | null
          partes_json?: Json | null
          polo_ativo?: string | null
          polo_passivo?: string | null
          processo_id?: string | null
          processo_numero?: string | null
          publicacao_unica?: boolean
          resumo_gerado_em?: string | null
          resumo_ia?: string | null
          status?: Database["public"]["Enums"]["djen_status"]
          tipo_comunicacao?: string | null
          tipo_publicacao?: string
          tribunal?: string | null
        }
        Update: {
          advogados_json?: Json | null
          conteudo?: string | null
          coordenacao_id?: string | null
          created_at?: string
          data_disponibilizacao?: string | null
          data_publicacao?: string | null
          dedup_conteudo_key?: string | null
          dedup_data_ref?: string | null
          dedup_head_norm?: string | null
          dedup_key?: string | null
          dedup_processo_digits?: string | null
          execucao_id?: string | null
          fonte?: string | null
          hash_conteudo?: string
          id?: string
          id_djen?: string | null
          id_kurier?: string | null
          importada_de_descartada?: boolean | null
          kurier_login?: string | null
          lida?: boolean
          meio?: string | null
          monitoramento_id?: string
          orgao?: string | null
          partes_json?: Json | null
          polo_ativo?: string | null
          polo_passivo?: string | null
          processo_id?: string | null
          processo_numero?: string | null
          publicacao_unica?: boolean
          resumo_gerado_em?: string | null
          resumo_ia?: string | null
          status?: Database["public"]["Enums"]["djen_status"]
          tipo_comunicacao?: string | null
          tipo_publicacao?: string
          tribunal?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "publicacoes_djen_monitoramento_id_fkey"
            columns: ["monitoramento_id"]
            isOneToOne: false
            referencedRelation: "monitoramentos_djen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "publicacoes_djen_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
        ]
      }
      publicacoes_djen_descartadas: {
        Row: {
          advogados_json: Json | null
          chave_descarte: string | null
          conteudo: string | null
          coordenacao_id: string | null
          created_at: string
          data_disponibilizacao: string | null
          data_publicacao: string | null
          dedup_data_ref: string | null
          dedup_head_norm: string | null
          dedup_processo_digits: string | null
          descartado_por: string | null
          descartado_por_nome: string | null
          fonte: string | null
          hash_conteudo: string
          id: string
          id_djen: string | null
          id_origem: string | null
          lida: boolean
          lote_descarte_id: string | null
          meio: string | null
          monitoramento_id: string | null
          motivo_descarte: string
          orgao: string | null
          partes_json: Json | null
          payload_origem: Json | null
          processo_id: string | null
          processo_numero: string | null
          tipo_comunicacao: string | null
          tipo_origem_origem: string | null
          tribunal: string | null
        }
        ComputedFields: never
        Insert: {
          advogados_json?: Json | null
          chave_descarte?: string | null
          conteudo?: string | null
          coordenacao_id?: string | null
          created_at?: string
          data_disponibilizacao?: string | null
          data_publicacao?: string | null
          dedup_data_ref?: string | null
          dedup_head_norm?: string | null
          dedup_processo_digits?: string | null
          descartado_por?: string | null
          descartado_por_nome?: string | null
          fonte?: string | null
          hash_conteudo: string
          id?: string
          id_djen?: string | null
          id_origem?: string | null
          lida?: boolean
          lote_descarte_id?: string | null
          meio?: string | null
          monitoramento_id?: string | null
          motivo_descarte: string
          orgao?: string | null
          partes_json?: Json | null
          payload_origem?: Json | null
          processo_id?: string | null
          processo_numero?: string | null
          tipo_comunicacao?: string | null
          tipo_origem_origem?: string | null
          tribunal?: string | null
        }
        Update: {
          advogados_json?: Json | null
          chave_descarte?: string | null
          conteudo?: string | null
          coordenacao_id?: string | null
          created_at?: string
          data_disponibilizacao?: string | null
          data_publicacao?: string | null
          dedup_data_ref?: string | null
          dedup_head_norm?: string | null
          dedup_processo_digits?: string | null
          descartado_por?: string | null
          descartado_por_nome?: string | null
          fonte?: string | null
          hash_conteudo?: string
          id?: string
          id_djen?: string | null
          id_origem?: string | null
          lida?: boolean
          lote_descarte_id?: string | null
          meio?: string | null
          monitoramento_id?: string | null
          motivo_descarte?: string
          orgao?: string | null
          partes_json?: Json | null
          payload_origem?: Json | null
          processo_id?: string | null
          processo_numero?: string | null
          tipo_comunicacao?: string | null
          tipo_origem_origem?: string | null
          tribunal?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "publicacoes_djen_descartadas_monitoramento_id_fkey"
            columns: ["monitoramento_id"]
            isOneToOne: false
            referencedRelation: "monitoramentos_djen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "publicacoes_djen_descartadas_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
        ]
      }
      publicacoes_djen_execucoes: {
        Row: {
          created_at: string
          execucao_id: string
          publicacao_id: string
          tipo_engine: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          execucao_id: string
          publicacao_id: string
          tipo_engine: string
        }
        Update: {
          created_at?: string
          execucao_id?: string
          publicacao_id?: string
          tipo_engine?: string
        }
        Relationships: [
          {
            foreignKeyName: "publicacoes_djen_execucoes_execucao_fk"
            columns: ["execucao_id"]
            isOneToOne: false
            referencedRelation: "execucoes_agendadas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "publicacoes_djen_execucoes_publicacao_fk"
            columns: ["publicacao_id"]
            isOneToOne: false
            referencedRelation: "publicacoes_djen"
            referencedColumns: ["id"]
          },
        ]
      }
      publicacoes_djen_global_hash: {
        Row: {
          created_at: string
          escopo_dedup: string
          hash_global: string
          id: string
          primeiro_monitoramento_id: string
          publicacao_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          escopo_dedup: string
          hash_global: string
          id?: string
          primeiro_monitoramento_id: string
          publicacao_id?: string | null
        }
        Update: {
          created_at?: string
          escopo_dedup?: string
          hash_global?: string
          id?: string
          primeiro_monitoramento_id?: string
          publicacao_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "publicacoes_djen_global_hash_primeiro_monitoramento_id_fkey"
            columns: ["primeiro_monitoramento_id"]
            isOneToOne: false
            referencedRelation: "monitoramentos_djen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "publicacoes_djen_global_hash_publicacao_id_fkey"
            columns: ["publicacao_id"]
            isOneToOne: false
            referencedRelation: "publicacoes_djen"
            referencedColumns: ["id"]
          },
        ]
      }
      publicacoes_djen_leituras: {
        Row: {
          id: string
          lida_em: string
          publicacao_id: string
          tabela_origem: string
          usuario_id: string
          usuario_nome: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          lida_em?: string
          publicacao_id: string
          tabela_origem: string
          usuario_id: string
          usuario_nome?: string | null
        }
        Update: {
          id?: string
          lida_em?: string
          publicacao_id?: string
          tabela_origem?: string
          usuario_id?: string
          usuario_nome?: string | null
        }
        Relationships: []
      }
      publicacoes_djen_processos: {
        Row: {
          advogados_json: Json | null
          conteudo: string | null
          coordenacao_id: string | null
          created_at: string
          data_disponibilizacao: string | null
          data_encontrado: string
          data_publicacao: string | null
          dedup_data_ref: string | null
          dedup_head_norm: string | null
          dedup_key: string | null
          dedup_processo_digits: string | null
          fonte: string | null
          hash_conteudo: string
          id: string
          id_djen: string | null
          lida: boolean
          meio: string | null
          monitoramento_id: string | null
          orgao: string | null
          partes_json: Json | null
          processo_id: string
          processo_numero: string
          status: Database["public"]["Enums"]["djen_status"]
          tipo_comunicacao: string | null
          tribunal: string | null
        }
        ComputedFields: never
        Insert: {
          advogados_json?: Json | null
          conteudo?: string | null
          coordenacao_id?: string | null
          created_at?: string
          data_disponibilizacao?: string | null
          data_encontrado?: string
          data_publicacao?: string | null
          dedup_data_ref?: string | null
          dedup_head_norm?: string | null
          dedup_key?: string | null
          dedup_processo_digits?: string | null
          fonte?: string | null
          hash_conteudo: string
          id?: string
          id_djen?: string | null
          lida?: boolean
          meio?: string | null
          monitoramento_id?: string | null
          orgao?: string | null
          partes_json?: Json | null
          processo_id: string
          processo_numero: string
          status?: Database["public"]["Enums"]["djen_status"]
          tipo_comunicacao?: string | null
          tribunal?: string | null
        }
        Update: {
          advogados_json?: Json | null
          conteudo?: string | null
          coordenacao_id?: string | null
          created_at?: string
          data_disponibilizacao?: string | null
          data_encontrado?: string
          data_publicacao?: string | null
          dedup_data_ref?: string | null
          dedup_head_norm?: string | null
          dedup_key?: string | null
          dedup_processo_digits?: string | null
          fonte?: string | null
          hash_conteudo?: string
          id?: string
          id_djen?: string | null
          lida?: boolean
          meio?: string | null
          monitoramento_id?: string | null
          orgao?: string | null
          partes_json?: Json | null
          processo_id?: string
          processo_numero?: string
          status?: Database["public"]["Enums"]["djen_status"]
          tipo_comunicacao?: string | null
          tribunal?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "publicacoes_djen_processos_monitoramento_id_fkey"
            columns: ["monitoramento_id"]
            isOneToOne: false
            referencedRelation: "monitoramentos_djen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "publicacoes_djen_processos_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
        ]
      }
      publicacoes_djen_servidor: {
        Row: {
          advogados_json: Json | null
          conteudo: string | null
          coordenacao_id: string | null
          created_at: string
          data_disponibilizacao: string | null
          data_publicacao: string | null
          dedup_conteudo_key: string | null
          dedup_data_ref: string | null
          dedup_head_norm: string | null
          dedup_key: string | null
          dedup_processo_digits: string | null
          execucao_id: string | null
          fonte: string | null
          hash_conteudo: string
          id: string
          id_djen: string | null
          kurier_login: string | null
          meio: string | null
          monitoramento_id: string
          orgao: string | null
          origem: string
          partes_json: Json | null
          polo_ativo: string | null
          polo_passivo: string | null
          processo_numero: string | null
          tipo_comunicacao: string | null
          tipo_publicacao: string
          tribunal: string | null
        }
        ComputedFields: never
        Insert: {
          advogados_json?: Json | null
          conteudo?: string | null
          coordenacao_id?: string | null
          created_at?: string
          data_disponibilizacao?: string | null
          data_publicacao?: string | null
          dedup_conteudo_key?: string | null
          dedup_data_ref?: string | null
          dedup_head_norm?: string | null
          dedup_key?: string | null
          dedup_processo_digits?: string | null
          execucao_id?: string | null
          fonte?: string | null
          hash_conteudo: string
          id?: string
          id_djen?: string | null
          kurier_login?: string | null
          meio?: string | null
          monitoramento_id: string
          orgao?: string | null
          origem?: string
          partes_json?: Json | null
          polo_ativo?: string | null
          polo_passivo?: string | null
          processo_numero?: string | null
          tipo_comunicacao?: string | null
          tipo_publicacao?: string
          tribunal?: string | null
        }
        Update: {
          advogados_json?: Json | null
          conteudo?: string | null
          coordenacao_id?: string | null
          created_at?: string
          data_disponibilizacao?: string | null
          data_publicacao?: string | null
          dedup_conteudo_key?: string | null
          dedup_data_ref?: string | null
          dedup_head_norm?: string | null
          dedup_key?: string | null
          dedup_processo_digits?: string | null
          execucao_id?: string | null
          fonte?: string | null
          hash_conteudo?: string
          id?: string
          id_djen?: string | null
          kurier_login?: string | null
          meio?: string | null
          monitoramento_id?: string
          orgao?: string | null
          origem?: string
          partes_json?: Json | null
          polo_ativo?: string | null
          polo_passivo?: string | null
          processo_numero?: string | null
          tipo_comunicacao?: string | null
          tipo_publicacao?: string
          tribunal?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "publicacoes_djen_servidor_execucao_id_fkey"
            columns: ["execucao_id"]
            isOneToOne: false
            referencedRelation: "execucoes_servidor"
            referencedColumns: ["id"]
          },
        ]
      }
      publicacoes_djen_servidor_execucoes: {
        Row: {
          created_at: string
          execucao_id: string
          publicacao_id: string
          tipo_engine: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          execucao_id: string
          publicacao_id: string
          tipo_engine: string
        }
        Update: {
          created_at?: string
          execucao_id?: string
          publicacao_id?: string
          tipo_engine?: string
        }
        Relationships: [
          {
            foreignKeyName: "publicacoes_djen_servidor_execucoes_execucao_id_fkey"
            columns: ["execucao_id"]
            isOneToOne: false
            referencedRelation: "execucoes_servidor"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "publicacoes_djen_servidor_execucoes_publicacao_id_fkey"
            columns: ["publicacao_id"]
            isOneToOne: false
            referencedRelation: "publicacoes_djen_servidor"
            referencedColumns: ["id"]
          },
        ]
      }
      publicacoes_pje: {
        Row: {
          conteudo: string | null
          created_at: string
          data_publicacao: string | null
          fonte: string | null
          hash_conteudo: string
          id: string
          lida: boolean
          monitoramento_id: string
          processo_numero: string | null
        }
        ComputedFields: never
        Insert: {
          conteudo?: string | null
          created_at?: string
          data_publicacao?: string | null
          fonte?: string | null
          hash_conteudo: string
          id?: string
          lida?: boolean
          monitoramento_id: string
          processo_numero?: string | null
        }
        Update: {
          conteudo?: string | null
          created_at?: string
          data_publicacao?: string | null
          fonte?: string | null
          hash_conteudo?: string
          id?: string
          lida?: boolean
          monitoramento_id?: string
          processo_numero?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "publicacoes_pje_monitoramento_id_fkey"
            columns: ["monitoramento_id"]
            isOneToOne: false
            referencedRelation: "monitoramentos_pje"
            referencedColumns: ["id"]
          },
        ]
      }
      publicacoes_stf: {
        Row: {
          coordenacao_id: string | null
          created_at: string
          data_divulgacao: string | null
          data_publicacao: string | null
          fonte: string
          hash_conteudo: string
          id: string
          lida: boolean
          monitoramento_id: string
          processo_numero: string | null
          relator: string | null
          resumo_gerado_em: string | null
          resumo_ia: string | null
          stf_id: string | null
          texto_html: string | null
          texto_limpo: string | null
          tipo: string | null
        }
        ComputedFields: never
        Insert: {
          coordenacao_id?: string | null
          created_at?: string
          data_divulgacao?: string | null
          data_publicacao?: string | null
          fonte?: string
          hash_conteudo: string
          id?: string
          lida?: boolean
          monitoramento_id: string
          processo_numero?: string | null
          relator?: string | null
          resumo_gerado_em?: string | null
          resumo_ia?: string | null
          stf_id?: string | null
          texto_html?: string | null
          texto_limpo?: string | null
          tipo?: string | null
        }
        Update: {
          coordenacao_id?: string | null
          created_at?: string
          data_divulgacao?: string | null
          data_publicacao?: string | null
          fonte?: string
          hash_conteudo?: string
          id?: string
          lida?: boolean
          monitoramento_id?: string
          processo_numero?: string | null
          relator?: string | null
          resumo_gerado_em?: string | null
          resumo_ia?: string | null
          stf_id?: string | null
          texto_html?: string | null
          texto_limpo?: string | null
          tipo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "publicacoes_stf_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: false
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "publicacoes_stf_monitoramento_id_fkey"
            columns: ["monitoramento_id"]
            isOneToOne: false
            referencedRelation: "monitoramentos_djen"
            referencedColumns: ["id"]
          },
        ]
      }
      remessas_benner: {
        Row: {
          arquivo_nome: string | null
          arquivo_path: string | null
          coordenacao_id: string | null
          created_at: string
          created_by: string | null
          data_conciliacao: string | null
          data_envio: string | null
          data_geracao: string
          email_assunto: string | null
          email_cc: string[] | null
          email_corpo: string | null
          email_destinatarios: string[] | null
          enviado_por: string | null
          filtros_aplicados: Json | null
          id: string
          numero_sequencial: string
          observacoes: string | null
          quantidade_aceitos: number
          quantidade_itens: number
          quantidade_pendentes: number
          quantidade_rejeitados: number
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          arquivo_nome?: string | null
          arquivo_path?: string | null
          coordenacao_id?: string | null
          created_at?: string
          created_by?: string | null
          data_conciliacao?: string | null
          data_envio?: string | null
          data_geracao?: string
          email_assunto?: string | null
          email_cc?: string[] | null
          email_corpo?: string | null
          email_destinatarios?: string[] | null
          enviado_por?: string | null
          filtros_aplicados?: Json | null
          id?: string
          numero_sequencial: string
          observacoes?: string | null
          quantidade_aceitos?: number
          quantidade_itens?: number
          quantidade_pendentes?: number
          quantidade_rejeitados?: number
          status?: string
          updated_at?: string
        }
        Update: {
          arquivo_nome?: string | null
          arquivo_path?: string | null
          coordenacao_id?: string | null
          created_at?: string
          created_by?: string | null
          data_conciliacao?: string | null
          data_envio?: string | null
          data_geracao?: string
          email_assunto?: string | null
          email_cc?: string[] | null
          email_corpo?: string | null
          email_destinatarios?: string[] | null
          enviado_por?: string | null
          filtros_aplicados?: Json | null
          id?: string
          numero_sequencial?: string
          observacoes?: string | null
          quantidade_aceitos?: number
          quantidade_itens?: number
          quantidade_pendentes?: number
          quantidade_rejeitados?: number
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      remessas_benner_itens: {
        Row: {
          created_at: string
          dado_benner_id: string | null
          dossie: string | null
          id: string
          motivo_retorno: string | null
          processo: string | null
          relator: string | null
          remessa_id: string
          status_retorno: string
          tribunal: string | null
          turma: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dado_benner_id?: string | null
          dossie?: string | null
          id?: string
          motivo_retorno?: string | null
          processo?: string | null
          relator?: string | null
          remessa_id: string
          status_retorno?: string
          tribunal?: string | null
          turma?: string | null
        }
        Update: {
          created_at?: string
          dado_benner_id?: string | null
          dossie?: string | null
          id?: string
          motivo_retorno?: string | null
          processo?: string | null
          relator?: string | null
          remessa_id?: string
          status_retorno?: string
          tribunal?: string | null
          turma?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "remessas_benner_itens_remessa_id_fkey"
            columns: ["remessa_id"]
            isOneToOne: false
            referencedRelation: "remessas_benner"
            referencedColumns: ["id"]
          },
        ]
      }
      remessas_benner_tags: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          remessa_id: string
          tag_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          remessa_id: string
          tag_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          remessa_id?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "remessas_benner_tags_remessa_id_fkey"
            columns: ["remessa_id"]
            isOneToOne: false
            referencedRelation: "remessas_benner"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "remessas_benner_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "processo_tags_catalogo"
            referencedColumns: ["id"]
          },
        ]
      }
      repositorio_conversas: {
        Row: {
          created_at: string
          id: string
          titulo: string | null
          updated_at: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          titulo?: string | null
          updated_at?: string
          usuario_id: string
        }
        Update: {
          created_at?: string
          id?: string
          titulo?: string | null
          updated_at?: string
          usuario_id?: string
        }
        Relationships: []
      }
      repositorio_documentos: {
        Row: {
          categoria: string
          created_at: string
          descricao: string | null
          erro_processamento: string | null
          id: string
          mime_type: string | null
          nome: string
          nome_original: string
          numero_processo_extraido: string | null
          processado: boolean | null
          processo_id: string | null
          storage_path: string
          tags: string[] | null
          tamanho_bytes: number | null
          tipo_documento: string | null
          updated_at: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          categoria?: string
          created_at?: string
          descricao?: string | null
          erro_processamento?: string | null
          id?: string
          mime_type?: string | null
          nome: string
          nome_original: string
          numero_processo_extraido?: string | null
          processado?: boolean | null
          processo_id?: string | null
          storage_path: string
          tags?: string[] | null
          tamanho_bytes?: number | null
          tipo_documento?: string | null
          updated_at?: string
          uploaded_by?: string | null
        }
        Update: {
          categoria?: string
          created_at?: string
          descricao?: string | null
          erro_processamento?: string | null
          id?: string
          mime_type?: string | null
          nome?: string
          nome_original?: string
          numero_processo_extraido?: string | null
          processado?: boolean | null
          processo_id?: string | null
          storage_path?: string
          tags?: string[] | null
          tamanho_bytes?: number | null
          tipo_documento?: string | null
          updated_at?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "repositorio_documentos_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
        ]
      }
      repositorio_mensagens: {
        Row: {
          content: string
          conversa_id: string
          created_at: string
          documentos_referenciados: string[] | null
          id: string
          role: string
        }
        ComputedFields: never
        Insert: {
          content: string
          conversa_id: string
          created_at?: string
          documentos_referenciados?: string[] | null
          id?: string
          role: string
        }
        Update: {
          content?: string
          conversa_id?: string
          created_at?: string
          documentos_referenciados?: string[] | null
          id?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "repositorio_mensagens_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "repositorio_conversas"
            referencedColumns: ["id"]
          },
        ]
      }
      responsaveis_fixos_tipo_tarefa: {
        Row: {
          coordenacao_id: string
          created_at: string
          created_by: string | null
          envolvidos: string[]
          id: string
          responsaveis: string[]
          tipo_tarefa: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          coordenacao_id: string
          created_at?: string
          created_by?: string | null
          envolvidos?: string[]
          id?: string
          responsaveis?: string[]
          tipo_tarefa: string
          updated_at?: string
        }
        Update: {
          coordenacao_id?: string
          created_at?: string
          created_by?: string | null
          envolvidos?: string[]
          id?: string
          responsaveis?: string[]
          tipo_tarefa?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "responsaveis_fixos_tipo_tarefa_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: false
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      resumos_monitoramento_djen: {
        Row: {
          created_at: string
          data_busca: string
          id: string
          monitoramento_id: string
          publicacoes_incluidas: string[] | null
          resumo: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_busca?: string
          id?: string
          monitoramento_id: string
          publicacoes_incluidas?: string[] | null
          resumo: string
        }
        Update: {
          created_at?: string
          data_busca?: string
          id?: string
          monitoramento_id?: string
          publicacoes_incluidas?: string[] | null
          resumo?: string
        }
        Relationships: [
          {
            foreignKeyName: "resumos_monitoramento_djen_monitoramento_id_fkey"
            columns: ["monitoramento_id"]
            isOneToOne: false
            referencedRelation: "monitoramentos_djen"
            referencedColumns: ["id"]
          },
        ]
      }
      ritos_processuais: {
        Row: {
          ativo: boolean
          created_at: string
          created_by: string | null
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          nome: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          nome?: string
        }
        Relationships: []
      }
      saneamentos_carteira: {
        Row: {
          andamentos_registrados: number
          campos_preenchidos: number
          com_novidade: number
          consultados: number
          coordenacao_id: string
          created_at: string
          divergencias: number
          falhas: number
          finalizado_em: string | null
          id: string
          iniciado_em: string
          iniciado_por: string | null
          ja_em_consulta: number
          movimentacoes_novas: number
          movimentacoes_vistas: number
          nao_consultados: number
          partes_atualizadas: number
          sem_dados: number
          status: string
          total_processos: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          andamentos_registrados?: number
          campos_preenchidos?: number
          com_novidade?: number
          consultados?: number
          coordenacao_id: string
          created_at?: string
          divergencias?: number
          falhas?: number
          finalizado_em?: string | null
          id?: string
          iniciado_em?: string
          iniciado_por?: string | null
          ja_em_consulta?: number
          movimentacoes_novas?: number
          movimentacoes_vistas?: number
          nao_consultados?: number
          partes_atualizadas?: number
          sem_dados?: number
          status?: string
          total_processos?: number
          updated_at?: string
        }
        Update: {
          andamentos_registrados?: number
          campos_preenchidos?: number
          com_novidade?: number
          consultados?: number
          coordenacao_id?: string
          created_at?: string
          divergencias?: number
          falhas?: number
          finalizado_em?: string | null
          id?: string
          iniciado_em?: string
          iniciado_por?: string | null
          ja_em_consulta?: number
          movimentacoes_novas?: number
          movimentacoes_vistas?: number
          nao_consultados?: number
          partes_atualizadas?: number
          sem_dados?: number
          status?: string
          total_processos?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "saneamentos_carteira_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: false
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      saneamentos_carteira_itens: {
        Row: {
          andamentos_registrados: number
          campos_divergentes: string[]
          campos_preenchidos: number
          categorias_ia: Json | null
          consultado_em: string | null
          created_at: string
          divergencias: number
          erro: string | null
          execucao_id: string | null
          id: string
          motivo: string | null
          movimentacoes_novas: number
          movimentacoes_vistas: number
          numero: string | null
          partes: string | null
          partes_atualizadas: number
          processo_id: string | null
          resumo_ia_pendente: boolean
          saneamento_id: string
          situacao: string
        }
        ComputedFields: never
        Insert: {
          andamentos_registrados?: number
          campos_divergentes?: string[]
          campos_preenchidos?: number
          categorias_ia?: Json | null
          consultado_em?: string | null
          created_at?: string
          divergencias?: number
          erro?: string | null
          execucao_id?: string | null
          id?: string
          motivo?: string | null
          movimentacoes_novas?: number
          movimentacoes_vistas?: number
          numero?: string | null
          partes?: string | null
          partes_atualizadas?: number
          processo_id?: string | null
          resumo_ia_pendente?: boolean
          saneamento_id: string
          situacao?: string
        }
        Update: {
          andamentos_registrados?: number
          campos_divergentes?: string[]
          campos_preenchidos?: number
          categorias_ia?: Json | null
          consultado_em?: string | null
          created_at?: string
          divergencias?: number
          erro?: string | null
          execucao_id?: string | null
          id?: string
          motivo?: string | null
          movimentacoes_novas?: number
          movimentacoes_vistas?: number
          numero?: string | null
          partes?: string | null
          partes_atualizadas?: number
          processo_id?: string | null
          resumo_ia_pendente?: boolean
          saneamento_id?: string
          situacao?: string
        }
        Relationships: [
          {
            foreignKeyName: "saneamentos_carteira_itens_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saneamentos_carteira_itens_saneamento_id_fkey"
            columns: ["saneamento_id"]
            isOneToOne: false
            referencedRelation: "saneamentos_carteira"
            referencedColumns: ["id"]
          },
        ]
      }
      situacoes_envio_carga: {
        Row: {
          ativo: boolean
          codigo: string
          created_at: string
          id: string
          nome: string
          ordem: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          codigo: string
          created_at?: string
          id?: string
          nome: string
          ordem?: number
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          codigo?: string
          created_at?: string
          id?: string
          nome?: string
          ordem?: number
          updated_at?: string
        }
        Relationships: []
      }
      subatividades_item: {
        Row: {
          concluida_em: string | null
          concluida_por: string | null
          created_at: string
          criado_por: string | null
          data_prevista: string | null
          id: string
          item_id: string
          observacao: string | null
          responsavel_id: string | null
          situacao: string
          tipo_item: string
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          concluida_em?: string | null
          concluida_por?: string | null
          created_at?: string
          criado_por?: string | null
          data_prevista?: string | null
          id?: string
          item_id: string
          observacao?: string | null
          responsavel_id?: string | null
          situacao?: string
          tipo_item: string
          titulo: string
          updated_at?: string
        }
        Update: {
          concluida_em?: string | null
          concluida_por?: string | null
          created_at?: string
          criado_por?: string | null
          data_prevista?: string | null
          id?: string
          item_id?: string
          observacao?: string | null
          responsavel_id?: string | null
          situacao?: string
          tipo_item?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: []
      }
      tarefa_envolvidos: {
        Row: {
          created_at: string
          id: string
          tarefa_id: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          tarefa_id: string
          usuario_id: string
        }
        Update: {
          created_at?: string
          id?: string
          tarefa_id?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tarefa_envolvidos_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "tarefas"
            referencedColumns: ["id"]
          },
        ]
      }
      tarefa_responsaveis: {
        Row: {
          created_at: string
          id: string
          tarefa_id: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          tarefa_id: string
          usuario_id: string
        }
        Update: {
          created_at?: string
          id?: string
          tarefa_id?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tarefa_responsaveis_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "tarefas"
            referencedColumns: ["id"]
          },
        ]
      }
      tarefas: {
        Row: {
          alerta_dias: number | null
          alerta_unidade: string | null
          concluido_por_nome: string | null
          coordenacao_id: string | null
          created_at: string
          criado_por: string | null
          criado_por_nome: string | null
          data_base: string | null
          data_criacao_projuris: string | null
          data_cumprimento: string | null
          data_fatal: string | null
          data_prevista: string | null
          data_vencimento: string | null
          descricao: string | null
          descricao_ultimo_andamento: string | null
          eh_defesa: boolean
          envolvimento_clientes: string | null
          envolvimento_contrarios: string | null
          grupos_trabalho: string | null
          hora_conclusao: string | null
          hora_criacao: string | null
          hora_fatal: string | null
          hora_prevista: string | null
          id: string
          identificador_modulo: string | null
          identificador_projuris: string | null
          identificador_timesheet: string | null
          instancia: string | null
          lembrete_data: string | null
          lembrete_dias: number | null
          lembrete_uteis: boolean
          lembretes_personalizados: Json | null
          link_local: string | null
          marcadores: string | null
          marcadores_vinculo: string | null
          modelo_tarefa_id: string | null
          modulo: string | null
          observacoes: string | null
          orgao: string | null
          orgao_julgador: string | null
          origem: string | null
          outras_partes: string | null
          partes_ativas: string | null
          partes_passivas: string | null
          prazo_dias: number | null
          prazo_unidade: string | null
          prioridade: Database["public"]["Enums"]["prioridade_tarefa"]
          processo_id: string | null
          quadro_kanban: string | null
          recorrencia_fim: string | null
          recorrencia_intervalo: number | null
          recorrencia_rrule: string | null
          recorrencia_tipo: string | null
          recorrente: boolean | null
          responsavel_id: string | null
          situacao_processo: string | null
          status: Database["public"]["Enums"]["status_tarefa"]
          tipo_registro: string
          tipo_tarefa: string | null
          titulo: string
          total_horas_timesheet: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          alerta_dias?: number | null
          alerta_unidade?: string | null
          concluido_por_nome?: string | null
          coordenacao_id?: string | null
          created_at?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          data_base?: string | null
          data_criacao_projuris?: string | null
          data_cumprimento?: string | null
          data_fatal?: string | null
          data_prevista?: string | null
          data_vencimento?: string | null
          descricao?: string | null
          descricao_ultimo_andamento?: string | null
          eh_defesa?: boolean
          envolvimento_clientes?: string | null
          envolvimento_contrarios?: string | null
          grupos_trabalho?: string | null
          hora_conclusao?: string | null
          hora_criacao?: string | null
          hora_fatal?: string | null
          hora_prevista?: string | null
          id?: string
          identificador_modulo?: string | null
          identificador_projuris?: string | null
          identificador_timesheet?: string | null
          instancia?: string | null
          lembrete_data?: string | null
          lembrete_dias?: number | null
          lembrete_uteis?: boolean
          lembretes_personalizados?: Json | null
          link_local?: string | null
          marcadores?: string | null
          marcadores_vinculo?: string | null
          modelo_tarefa_id?: string | null
          modulo?: string | null
          observacoes?: string | null
          orgao?: string | null
          orgao_julgador?: string | null
          origem?: string | null
          outras_partes?: string | null
          partes_ativas?: string | null
          partes_passivas?: string | null
          prazo_dias?: number | null
          prazo_unidade?: string | null
          prioridade?: Database["public"]["Enums"]["prioridade_tarefa"]
          processo_id?: string | null
          quadro_kanban?: string | null
          recorrencia_fim?: string | null
          recorrencia_intervalo?: number | null
          recorrencia_rrule?: string | null
          recorrencia_tipo?: string | null
          recorrente?: boolean | null
          responsavel_id?: string | null
          situacao_processo?: string | null
          status?: Database["public"]["Enums"]["status_tarefa"]
          tipo_registro?: string
          tipo_tarefa?: string | null
          titulo: string
          total_horas_timesheet?: string | null
          updated_at?: string
        }
        Update: {
          alerta_dias?: number | null
          alerta_unidade?: string | null
          concluido_por_nome?: string | null
          coordenacao_id?: string | null
          created_at?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          data_base?: string | null
          data_criacao_projuris?: string | null
          data_cumprimento?: string | null
          data_fatal?: string | null
          data_prevista?: string | null
          data_vencimento?: string | null
          descricao?: string | null
          descricao_ultimo_andamento?: string | null
          eh_defesa?: boolean
          envolvimento_clientes?: string | null
          envolvimento_contrarios?: string | null
          grupos_trabalho?: string | null
          hora_conclusao?: string | null
          hora_criacao?: string | null
          hora_fatal?: string | null
          hora_prevista?: string | null
          id?: string
          identificador_modulo?: string | null
          identificador_projuris?: string | null
          identificador_timesheet?: string | null
          instancia?: string | null
          lembrete_data?: string | null
          lembrete_dias?: number | null
          lembrete_uteis?: boolean
          lembretes_personalizados?: Json | null
          link_local?: string | null
          marcadores?: string | null
          marcadores_vinculo?: string | null
          modelo_tarefa_id?: string | null
          modulo?: string | null
          observacoes?: string | null
          orgao?: string | null
          orgao_julgador?: string | null
          origem?: string | null
          outras_partes?: string | null
          partes_ativas?: string | null
          partes_passivas?: string | null
          prazo_dias?: number | null
          prazo_unidade?: string | null
          prioridade?: Database["public"]["Enums"]["prioridade_tarefa"]
          processo_id?: string | null
          quadro_kanban?: string | null
          recorrencia_fim?: string | null
          recorrencia_intervalo?: number | null
          recorrencia_rrule?: string | null
          recorrencia_tipo?: string | null
          recorrente?: boolean | null
          responsavel_id?: string | null
          situacao_processo?: string | null
          status?: Database["public"]["Enums"]["status_tarefa"]
          tipo_registro?: string
          tipo_tarefa?: string | null
          titulo?: string
          total_horas_timesheet?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tarefas_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: false
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tarefas_modelo_tarefa_id_fkey"
            columns: ["modelo_tarefa_id"]
            isOneToOne: false
            referencedRelation: "modelos_titulo_coordenacao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tarefas_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tarefas_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tarefas_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "profiles_basic"
            referencedColumns: ["id"]
          },
        ]
      }
      tarefas_duplicadas_backup: {
        Row: {
          created_at: string | null
          criado_por: string | null
          data_fatal: string | null
          data_vencimento: string | null
          deleted_at: string | null
          id: string
          kept_id: string | null
          origem: string | null
          processo_id: string | null
          responsavel_id: string | null
          tipo_tarefa: string | null
          titulo: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          criado_por?: string | null
          data_fatal?: string | null
          data_vencimento?: string | null
          deleted_at?: string | null
          id: string
          kept_id?: string | null
          origem?: string | null
          processo_id?: string | null
          responsavel_id?: string | null
          tipo_tarefa?: string | null
          titulo?: string | null
        }
        Update: {
          created_at?: string | null
          criado_por?: string | null
          data_fatal?: string | null
          data_vencimento?: string | null
          deleted_at?: string | null
          id?: string
          kept_id?: string | null
          origem?: string | null
          processo_id?: string | null
          responsavel_id?: string | null
          tipo_tarefa?: string | null
          titulo?: string | null
        }
        Relationships: []
      }
      tarefas_publicacoes: {
        Row: {
          created_at: string
          id: string
          publicacao_id: string
          tarefa_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          publicacao_id: string
          tarefa_id: string
        }
        Update: {
          created_at?: string
          id?: string
          publicacao_id?: string
          tarefa_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tarefas_publicacoes_publicacao_id_fkey"
            columns: ["publicacao_id"]
            isOneToOne: false
            referencedRelation: "publicacoes_djen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tarefas_publicacoes_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "tarefas"
            referencedColumns: ["id"]
          },
        ]
      }
      tarefas_publicacoes_processos: {
        Row: {
          created_at: string
          id: string
          publicacao_processo_id: string
          tarefa_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          publicacao_processo_id: string
          tarefa_id: string
        }
        Update: {
          created_at?: string
          id?: string
          publicacao_processo_id?: string
          tarefa_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tarefas_publicacoes_processos_publicacao_processo_id_fkey"
            columns: ["publicacao_processo_id"]
            isOneToOne: false
            referencedRelation: "publicacoes_djen_processos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tarefas_publicacoes_processos_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "tarefas"
            referencedColumns: ["id"]
          },
        ]
      }
      tarefas_relacionadas: {
        Row: {
          created_at: string
          criado_por: string | null
          id: string
          tarefa_origem_id: string
          tarefa_relacionada_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          criado_por?: string | null
          id?: string
          tarefa_origem_id: string
          tarefa_relacionada_id: string
        }
        Update: {
          created_at?: string
          criado_por?: string | null
          id?: string
          tarefa_origem_id?: string
          tarefa_relacionada_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tarefas_relacionadas_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tarefas_relacionadas_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "profiles_basic"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tarefas_relacionadas_tarefa_origem_id_fkey"
            columns: ["tarefa_origem_id"]
            isOneToOne: false
            referencedRelation: "tarefas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tarefas_relacionadas_tarefa_relacionada_id_fkey"
            columns: ["tarefa_relacionada_id"]
            isOneToOne: false
            referencedRelation: "tarefas"
            referencedColumns: ["id"]
          },
        ]
      }
      termos_monitoramento: {
        Row: {
          ativo: boolean
          categoria: string
          created_at: string
          criado_por: string
          descricao: string | null
          id: string
          prioridade: string
          termo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          categoria?: string
          created_at?: string
          criado_por: string
          descricao?: string | null
          id?: string
          prioridade?: string
          termo: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          categoria?: string
          created_at?: string
          criado_por?: string
          descricao?: string | null
          id?: string
          prioridade?: string
          termo?: string
          updated_at?: string
        }
        Relationships: []
      }
      teses_juridicas: {
        Row: {
          area: string
          assunto_cnj: string | null
          ativo: boolean
          coordenacao_id: string | null
          created_at: string
          criado_por: string | null
          fundamentos: string
          id: string
          materia: string | null
          origem_arquivo: string | null
          peca_modelo: string | null
          tags: string[] | null
          tipo_peca: string
          tipo_recurso: string | null
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area?: string
          assunto_cnj?: string | null
          ativo?: boolean
          coordenacao_id?: string | null
          created_at?: string
          criado_por?: string | null
          fundamentos?: string
          id?: string
          materia?: string | null
          origem_arquivo?: string | null
          peca_modelo?: string | null
          tags?: string[] | null
          tipo_peca?: string
          tipo_recurso?: string | null
          titulo: string
          updated_at?: string
        }
        Update: {
          area?: string
          assunto_cnj?: string | null
          ativo?: boolean
          coordenacao_id?: string | null
          created_at?: string
          criado_por?: string | null
          fundamentos?: string
          id?: string
          materia?: string | null
          origem_arquivo?: string | null
          peca_modelo?: string | null
          tags?: string[] | null
          tipo_peca?: string
          tipo_recurso?: string | null
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "teses_juridicas_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: false
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      tipo_monitoramento: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          nome: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome: string
          slug: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      tmp_mapa_anexos_projuris: {
        Row: {
          cnj: string | null
          novo: string | null
          pasta: string
        }
        ComputedFields: never
        Insert: {
          cnj?: string | null
          novo?: string | null
          pasta: string
        }
        Update: {
          cnj?: string | null
          novo?: string | null
          pasta?: string
        }
        Relationships: []
      }
      tmp_mapa_tarefa_processo_20261125: {
        Row: {
          feito: boolean | null
          id: string | null
          pid: string | null
        }
        ComputedFields: never
        Insert: {
          feito?: boolean | null
          id?: string | null
          pid?: string | null
        }
        Update: {
          feito?: boolean | null
          id?: string | null
          pid?: string | null
        }
        Relationships: []
      }
      tmp_status_projuris_20261125: {
        Row: {
          chave: string
          codigo: string
          conclusao: string | null
        }
        ComputedFields: never
        Insert: {
          chave: string
          codigo: string
          conclusao?: string | null
        }
        Update: {
          chave?: string
          codigo?: string
          conclusao?: string | null
        }
        Relationships: []
      }
      tmp_tarefas_sem_proc_rel_20261125: {
        Row: {
          cnj: string | null
          codigo: string | null
          data: string | null
          motivo: string | null
          titulo: string | null
        }
        ComputedFields: never
        Insert: {
          cnj?: string | null
          codigo?: string | null
          data?: string | null
          motivo?: string | null
          titulo?: string | null
        }
        Update: {
          cnj?: string | null
          codigo?: string | null
          data?: string | null
          motivo?: string | null
          titulo?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      workers_djen_vps: {
        Row: {
          coordenacao_id: string
          created_at: string
          id: string
          ip_address: string | null
          nome_worker: string
          progresso: Json | null
          publicacoes_encontradas: number | null
          publicacoes_novas: number | null
          sessao_id: string | null
          status: string
          ultimo_erro: string | null
          ultimo_heartbeat: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          coordenacao_id: string
          created_at?: string
          id?: string
          ip_address?: string | null
          nome_worker?: string
          progresso?: Json | null
          publicacoes_encontradas?: number | null
          publicacoes_novas?: number | null
          sessao_id?: string | null
          status?: string
          ultimo_erro?: string | null
          ultimo_heartbeat?: string | null
          updated_at?: string
        }
        Update: {
          coordenacao_id?: string
          created_at?: string
          id?: string
          ip_address?: string | null
          nome_worker?: string
          progresso?: Json | null
          publicacoes_encontradas?: number | null
          publicacoes_novas?: number | null
          sessao_id?: string | null
          status?: string
          ultimo_erro?: string | null
          ultimo_heartbeat?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "workers_djen_vps_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: false
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      workers_servidor: {
        Row: {
          created_at: string
          current_execucao_id: string | null
          current_tipo: string | null
          heartbeat_at: string
          host: string | null
          id: string
          metadata: Json | null
          started_at: string
          status: string
          updated_at: string
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_execucao_id?: string | null
          current_tipo?: string | null
          heartbeat_at?: string
          host?: string | null
          id?: string
          metadata?: Json | null
          started_at?: string
          status?: string
          updated_at?: string
          worker_id: string
        }
        Update: {
          created_at?: string
          current_execucao_id?: string | null
          current_tipo?: string | null
          heartbeat_at?: string
          host?: string | null
          id?: string
          metadata?: Json | null
          started_at?: string
          status?: string
          updated_at?: string
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workers_servidor_current_execucao_id_fkey"
            columns: ["current_execucao_id"]
            isOneToOne: false
            referencedRelation: "execucoes_servidor"
            referencedColumns: ["id"]
          },
        ]
      }
      workflow_etapa_atividades: {
        Row: {
          created_at: string
          etapa_id: string
          id: string
          observacao: string | null
          ordem: number
          responsavel_id: string | null
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          etapa_id: string
          id?: string
          observacao?: string | null
          ordem?: number
          responsavel_id?: string | null
          titulo: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          etapa_id?: string
          id?: string
          observacao?: string | null
          ordem?: number
          responsavel_id?: string | null
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "workflow_etapa_atividades_etapa_id_fkey"
            columns: ["etapa_id"]
            isOneToOne: false
            referencedRelation: "workflow_etapas"
            referencedColumns: ["id"]
          },
        ]
      }
      workflow_etapa_envolvidos: {
        Row: {
          etapa_id: string
          id: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          etapa_id: string
          id?: string
          usuario_id: string
        }
        Update: {
          etapa_id?: string
          id?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workflow_etapa_envolvidos_etapa_id_fkey"
            columns: ["etapa_id"]
            isOneToOne: false
            referencedRelation: "workflow_etapas"
            referencedColumns: ["id"]
          },
        ]
      }
      workflow_etapa_responsaveis: {
        Row: {
          etapa_id: string
          id: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          etapa_id: string
          id?: string
          usuario_id: string
        }
        Update: {
          etapa_id?: string
          id?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workflow_etapa_responsaveis_etapa_id_fkey"
            columns: ["etapa_id"]
            isOneToOne: false
            referencedRelation: "workflow_etapas"
            referencedColumns: ["id"]
          },
        ]
      }
      workflow_etapas: {
        Row: {
          campos_item: NonNullable<Json>
          checklist_modelo_id: string | null
          condicao: string
          created_at: string
          descricao: string | null
          dias_fatal: number | null
          dias_previsto: number
          etapa_anterior_id: string | null
          exibir_kanban: boolean
          id: string
          ordem: number
          prioridade: Database["public"]["Enums"]["prioridade_tarefa"]
          regra_responsavel: string
          responsavel_id: string | null
          tipo_item: string
          tipo_prazo: string
          titulo: string
          updated_at: string
          workflow_id: string
        }
        ComputedFields: never
        Insert: {
          campos_item?: NonNullable<Json>
          checklist_modelo_id?: string | null
          condicao?: string
          created_at?: string
          descricao?: string | null
          dias_fatal?: number | null
          dias_previsto?: number
          etapa_anterior_id?: string | null
          exibir_kanban?: boolean
          id?: string
          ordem?: number
          prioridade?: Database["public"]["Enums"]["prioridade_tarefa"]
          regra_responsavel?: string
          responsavel_id?: string | null
          tipo_item: string
          tipo_prazo?: string
          titulo: string
          updated_at?: string
          workflow_id: string
        }
        Update: {
          campos_item?: NonNullable<Json>
          checklist_modelo_id?: string | null
          condicao?: string
          created_at?: string
          descricao?: string | null
          dias_fatal?: number | null
          dias_previsto?: number
          etapa_anterior_id?: string | null
          exibir_kanban?: boolean
          id?: string
          ordem?: number
          prioridade?: Database["public"]["Enums"]["prioridade_tarefa"]
          regra_responsavel?: string
          responsavel_id?: string | null
          tipo_item?: string
          tipo_prazo?: string
          titulo?: string
          updated_at?: string
          workflow_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workflow_etapas_checklist_modelo_id_fkey"
            columns: ["checklist_modelo_id"]
            isOneToOne: false
            referencedRelation: "checklist_modelos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workflow_etapas_etapa_anterior_id_fkey"
            columns: ["etapa_anterior_id"]
            isOneToOne: false
            referencedRelation: "workflow_etapas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workflow_etapas_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workflow_etapas_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "profiles_basic"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workflow_etapas_workflow_id_fkey"
            columns: ["workflow_id"]
            isOneToOne: false
            referencedRelation: "workflows"
            referencedColumns: ["id"]
          },
        ]
      }
      workflow_execucao_etapas: {
        Row: {
          created_at: string
          data_fatal_calculada: string | null
          data_prevista_calculada: string | null
          etapa_id: string
          execucao_id: string
          id: string
          item_id: string | null
          item_tipo: string
          ordem: number
          status: string
          sucesso: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_fatal_calculada?: string | null
          data_prevista_calculada?: string | null
          etapa_id: string
          execucao_id: string
          id?: string
          item_id?: string | null
          item_tipo: string
          ordem?: number
          status?: string
          sucesso?: boolean
          updated_at?: string
        }
        Update: {
          created_at?: string
          data_fatal_calculada?: string | null
          data_prevista_calculada?: string | null
          etapa_id?: string
          execucao_id?: string
          id?: string
          item_id?: string | null
          item_tipo?: string
          ordem?: number
          status?: string
          sucesso?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "workflow_execucao_etapas_etapa_id_fkey"
            columns: ["etapa_id"]
            isOneToOne: false
            referencedRelation: "workflow_etapas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workflow_execucao_etapas_execucao_id_fkey"
            columns: ["execucao_id"]
            isOneToOne: false
            referencedRelation: "workflow_execucoes"
            referencedColumns: ["id"]
          },
        ]
      }
      workflow_execucoes: {
        Row: {
          coordenacao_id: string
          created_at: string
          data_inicio: string
          id: string
          iniciado_por: string | null
          observacoes: string | null
          processo_id: string | null
          publicacao_origem_id: string | null
          publicacao_origem_tipo: string | null
          responsaveis_etapas: NonNullable<Json>
          sobrescritas_etapas: NonNullable<Json>
          status: string
          updated_at: string
          workflow_id: string
        }
        ComputedFields: never
        Insert: {
          coordenacao_id: string
          created_at?: string
          data_inicio?: string
          id?: string
          iniciado_por?: string | null
          observacoes?: string | null
          processo_id?: string | null
          publicacao_origem_id?: string | null
          publicacao_origem_tipo?: string | null
          responsaveis_etapas?: NonNullable<Json>
          sobrescritas_etapas?: NonNullable<Json>
          status?: string
          updated_at?: string
          workflow_id: string
        }
        Update: {
          coordenacao_id?: string
          created_at?: string
          data_inicio?: string
          id?: string
          iniciado_por?: string | null
          observacoes?: string | null
          processo_id?: string | null
          publicacao_origem_id?: string | null
          publicacao_origem_tipo?: string | null
          responsaveis_etapas?: NonNullable<Json>
          sobrescritas_etapas?: NonNullable<Json>
          status?: string
          updated_at?: string
          workflow_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workflow_execucoes_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: false
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workflow_execucoes_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workflow_execucoes_workflow_id_fkey"
            columns: ["workflow_id"]
            isOneToOne: false
            referencedRelation: "workflows"
            referencedColumns: ["id"]
          },
        ]
      }
      workflows: {
        Row: {
          arquivado_em: string | null
          arquivado_por: string | null
          ativo: boolean
          coordenacao_id: string
          created_at: string
          criado_por: string | null
          descricao: string | null
          id: string
          nome: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          arquivado_em?: string | null
          arquivado_por?: string | null
          ativo?: boolean
          coordenacao_id: string
          created_at?: string
          criado_por?: string | null
          descricao?: string | null
          id?: string
          nome: string
          updated_at?: string
        }
        Update: {
          arquivado_em?: string | null
          arquivado_por?: string | null
          ativo?: boolean
          coordenacao_id?: string
          created_at?: string
          criado_por?: string | null
          descricao?: string | null
          id?: string
          nome?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "workflows_coordenacao_id_fkey"
            columns: ["coordenacao_id"]
            isOneToOne: false
            referencedRelation: "coordenacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      zapi_conexao_estado: {
        Row: {
          conectado: boolean
          instancia: string
          motivo: string | null
          mudou_em: string
          ultimo_alerta_em: string | null
          verificado_em: string
        }
        ComputedFields: never
        Insert: {
          conectado?: boolean
          instancia: string
          motivo?: string | null
          mudou_em?: string
          ultimo_alerta_em?: string | null
          verificado_em?: string
        }
        Update: {
          conectado?: boolean
          instancia?: string
          motivo?: string | null
          mudou_em?: string
          ultimo_alerta_em?: string | null
          verificado_em?: string
        }
        Relationships: []
      }
    }
    Views: {
      profiles_basic: {
        Row: {
          id: string | null
          nome: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string | null
          nome?: string | null
        }
        Update: {
          id?: string | null
          nome?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      _agend_rotulo_campo: { Args: { k: string }; Returns: string }
      _agend_valor_norm: { Args: { v: Json }; Returns: string }
      _agenda_tarefas_visiveis: {
        Args: {
          p_coords: string[]
          p_fim: string
          p_ini: string
          p_recorrentes: boolean
          p_usuario: string
        }
        Returns: {
          alerta_dias: number | null
          alerta_unidade: string | null
          concluido_por_nome: string | null
          coordenacao_id: string | null
          created_at: string
          criado_por: string | null
          criado_por_nome: string | null
          data_base: string | null
          data_criacao_projuris: string | null
          data_cumprimento: string | null
          data_fatal: string | null
          data_prevista: string | null
          data_vencimento: string | null
          descricao: string | null
          descricao_ultimo_andamento: string | null
          eh_defesa: boolean
          envolvimento_clientes: string | null
          envolvimento_contrarios: string | null
          grupos_trabalho: string | null
          hora_conclusao: string | null
          hora_criacao: string | null
          hora_fatal: string | null
          hora_prevista: string | null
          id: string
          identificador_modulo: string | null
          identificador_projuris: string | null
          identificador_timesheet: string | null
          instancia: string | null
          lembrete_data: string | null
          lembrete_dias: number | null
          lembrete_uteis: boolean
          lembretes_personalizados: Json | null
          link_local: string | null
          marcadores: string | null
          marcadores_vinculo: string | null
          modelo_tarefa_id: string | null
          modulo: string | null
          observacoes: string | null
          orgao: string | null
          orgao_julgador: string | null
          origem: string | null
          outras_partes: string | null
          partes_ativas: string | null
          partes_passivas: string | null
          prazo_dias: number | null
          prazo_unidade: string | null
          prioridade: Database["public"]["Enums"]["prioridade_tarefa"]
          processo_id: string | null
          quadro_kanban: string | null
          recorrencia_fim: string | null
          recorrencia_intervalo: number | null
          recorrencia_rrule: string | null
          recorrencia_tipo: string | null
          recorrente: boolean | null
          responsavel_id: string | null
          situacao_processo: string | null
          status: Database["public"]["Enums"]["status_tarefa"]
          tipo_registro: string
          tipo_tarefa: string | null
          titulo: string
          total_horas_timesheet: string | null
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "tarefas"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      _calcular_data_lembrete_interno: {
        Args: {
          p_coordenacao: string
          p_data: string
          p_dias: number
          p_uteis: boolean
        }
        Returns: string
      }
      _ckt_exigir_coordenacao: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      _ckt_norm: { Args: { t: string }; Returns: string }
      _ckt_trib: { Args: { t: string }; Returns: string }
      _lembrete_feriados_nacionais: { Args: { ano: number }; Returns: string[] }
      _pode_gerir_coordenacao: { Args: { _coord: string }; Returns: boolean }
      acquire_kurier_execution_lease: {
        Args: {
          _exec_id: string
          _lease_seconds?: number
          _lease_token: string
        }
        Returns: boolean
      }
      add_fonte_importacao: {
        Args: { p_fonte: string; p_id: string }
        Returns: undefined
      }
      analyze_publicacoes_djen: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      aplicar_etiqueta_cliente_base: {
        Args: { _dry_run?: boolean; _etiqueta_id: string }
        Returns: Json
      }
      aplicar_etiquetas_cliente_processo: {
        Args: { _processo_id: string; _publicacao_id?: string }
        Returns: number
      }
      apply_data_planilha_fix: { Args: { items: Json }; Returns: number }
      arquivado_tst_data_distribuicao: { Args: { _s: Json }; Returns: string }
      arquivar_dados_benner: {
        Args: { _id: string; _motivo?: string }
        Returns: boolean
      }
      arquivar_duplicados_dados_benner_ids: {
        Args: { _ids: string[]; _motivo?: string }
        Returns: {
          arquivados: number
          grupos: number
        }[]
      }
      arquivar_workflow: { Args: { _workflow_id: string }; Returns: undefined }
      assistente_geral_pode_editar: {
        Args: { _id: string; _tabela: string; _user_id: string }
        Returns: boolean
      }
      atualizar_comparacao_kurier_teste: {
        Args: { p_ate: string; p_de: string }
        Returns: number
      }
      atualizar_comparacao_kurier_teste_auto: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      atualizar_cor_processo_tag: {
        Args: { _cor: string; _tag_id: string }
        Returns: {
          cor: string
          id: string
        }[]
      }
      atualizar_visibilidade_processo_tag: {
        Args: { _publica: boolean; _tag_id: string }
        Returns: {
          id: string
          publica: boolean
        }[]
      }
      backfill_djen_status_batch: {
        Args: { p_limit?: number }
        Returns: {
          processados: number
          restantes: number
        }[]
      }
      backfill_djenp_status_batch: {
        Args: { p_limit?: number }
        Returns: {
          processados: number
          restantes: number
        }[]
      }
      backfill_publicacoes_djen_unica: {
        Args: { p_batch_size?: number }
        Returns: number
      }
      buscar_distribuicoes_tst_agora: {
        Args: { _dias?: number }
        Returns: number
      }
      buscar_pautas_tst_agora: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      buscar_processos_global: {
        Args: { _limite?: number; _termo: string }
        Returns: {
          assunto: string
          id: string
          numero: string
          polo_ativo: string
          polo_passivo: string
        }[]
      }
      buscar_teses_aplicaveis: {
        Args: { p_limite?: number; p_processo_id: string; p_tipo_peca?: string }
        Returns: Json
      }
      calcular_data_lembrete: {
        Args: {
          p_coordenacao: string
          p_data: string
          p_dias: number
          p_uteis: boolean
        }
        Returns: string
      }
      calcular_primeiro_dia_util: {
        Args: { data_base: string; dias_uteis_adicionar?: number }
        Returns: string
      }
      can_access_evento: {
        Args: { _evento_id: string; _user_id: string }
        Returns: boolean
      }
      can_access_processo: {
        Args: { _processo_id: string; _user_id: string }
        Returns: boolean
      }
      can_comment_audiencia: {
        Args: { _audiencia_id: string; _user_id: string }
        Returns: boolean
      }
      can_comment_tarefa: {
        Args: { _tarefa_id: string; _user_id: string }
        Returns: boolean
      }
      can_manage_evento: {
        Args: { _evento_id: string; _user_id: string }
        Returns: boolean
      }
      cancelar_execucao_servidor: { Args: { p_id: string }; Returns: undefined }
      comparar_kurier_djen_por_login: {
        Args: {
          p_fim: string
          p_ini: string
          p_limite?: number
          p_logins: string[]
          p_vinculos?: string[]
        }
        Returns: Json
      }
      compute_djen_conteudo_dedup_key: {
        Args: {
          p_conteudo: string
          p_coordenacao: string
          p_created_at: string
          p_data_disp: string
          p_data_pub: string
          p_processo_numero: string
        }
        Returns: string
      }
      compute_djen_dedup_key: {
        Args: {
          p_coordenacao: string
          p_created_at: string
          p_data_disp: string
          p_data_pub: string
          p_processo_numero: string
        }
        Returns: string
      }
      contar_vinculos_usuario_coordenacao: {
        Args: { _coordenacao_id: string; _usuario: string }
        Returns: Json
      }
      coordenadores_da_coordenacao: {
        Args: { _coordenacao_id: string }
        Returns: {
          usuario_id: string
        }[]
      }
      corrigir_status_tarefas_projuris: {
        Args: { _coordenacao_id: string; _itens: Json }
        Returns: number
      }
      corrigir_titulos_por_modelo_projuris: {
        Args: { _coordenacao_id: string; _limite?: number }
        Returns: number
      }
      corrigir_titulos_tarefas_projuris: {
        Args: { _coordenacao_id: string; _itens: Json }
        Returns: number
      }
      count_djen_publicacoes_deduplicadas_hoje: {
        Args: Record<PropertyKey, never>
        Returns: {
          total_bruto: number
          total_unicas: number
        }[]
      }
      count_djen_publicacoes_deduplicadas_hoje_nao_lidas: {
        Args: Record<PropertyKey, never>
        Returns: {
          total_bruto: number
          total_unicas: number
        }[]
      }
      count_djen_publicacoes_deduplicadas_hoje_por_coordenacao: {
        Args: { p_coordenacao_id: string }
        Returns: {
          total_bruto: number
          total_unicas: number
        }[]
      }
      count_djen_publicacoes_deduplicadas_hoje_por_coordenacao_nao_li: {
        Args: { p_coordenacao_id: string }
        Returns: {
          total_bruto: number
          total_unicas: number
        }[]
      }
      count_djen_publicacoes_unificadas: {
        Args: {
          p_apenas_nao_lidas?: boolean
          p_coordenacao_id: string
          p_fim?: string
          p_inicio?: string
          p_monitoramento_id?: string
          p_search_query?: string
        }
        Returns: number
      }
      count_tarefas_urgentes_coordenacao: {
        Args: { p_coordenacao_id: string }
        Returns: number
      }
      criar_audiencia_detectada: {
        Args: {
          p_conteudo_publicacao?: string
          p_contexto?: string
          p_data_audiencia?: string
          p_hora?: string
          p_local_audiencia?: string
          p_movimentacao_id?: string
          p_origem?: string
          p_processo_id: string
          p_processo_numero: string
          p_publicacao_id?: string
          p_tipo_audiencia?: string
          p_titulo?: string
        }
        Returns: string
      }
      dados_benner_arquivados_existentes: {
        Args: { _digitos: string[] }
        Returns: {
          digitos: string
        }[]
      }
      dados_benner_processos_existentes: {
        Args: { _digitos: string[] }
        Returns: {
          digitos: string
          dossie: string
        }[]
      }
      descartar_duplicadas_coordenacao:
        | { Args: { p_coordenacao_id: string }; Returns: Json }
        | {
            Args: {
              p_coordenacao_id: string
              p_data_disp_fim?: string
              p_data_disp_inicio?: string
            }
            Returns: Json
          }
      descartar_duplicadas_coordenacao_servidor: {
        Args: {
          p_coordenacao_id: string
          p_data_disp_fim?: string
          p_data_disp_inicio?: string
        }
        Returns: Json
      }
      descartar_publicacao_manualmente: {
        Args: { p_id: string; p_motivo?: string; p_tipo_origem: string }
        Returns: Json
      }
      desfazer_descarte_individual: { Args: { p_id: string }; Returns: Json }
      desfazer_descarte_lote: { Args: { p_lote_id: string }; Returns: Json }
      destravar_execucao_servidor: {
        Args: { p_id: string }
        Returns: undefined
      }
      desvincular_usuario_coordenacao: {
        Args: {
          _coordenacao_id: string
          _substituto?: string
          _usuario: string
        }
        Returns: Json
      }
      deve_rodar_monitoramento: { Args: { p_tipo: string }; Returns: boolean }
      djen_first_comunicacao_id_from_json: {
        Args: { p_advogados: Json; p_partes: Json }
        Returns: string
      }
      djen_normalize_conteudo_descarte_sem_intimados: {
        Args: { p_text: string }
        Returns: string
      }
      djen_normalize_conteudo_sem_destinatarios: {
        Args: { p_text: string }
        Returns: string
      }
      djen_pick_kurier_raw_processo: {
        Args: { p_comunicacao_id: string; p_data_disponibilizacao?: string }
        Returns: {
          login_usado: string
          processo: string
        }[]
      }
      djen_strip_destinatarios: { Args: { p_text: string }; Returns: string }
      encerrar_lembretes_audiencia_vencidos: {
        Args: { p_atraso_max_min?: number }
        Returns: number
      }
      encerrar_saneamento_carteira: { Args: { _id: string }; Returns: string }
      enfileirar_aviso_item: {
        Args: {
          _ator: string
          _contexto?: Json
          _entidade: string
          _extra?: string[]
          _id: string
          _tipo: string
        }
        Returns: undefined
      }
      enfileirar_execucao_servidor: {
        Args: {
          p_agendado_para?: string
          p_payload?: Json
          p_rodada?: number
          p_slot?: string
          p_tipo: string
        }
        Returns: string
      }
      envolvido_com_permissao_situacao: {
        Args: { _status: string; _tarefa: string; _user: string }
        Returns: boolean
      }
      equipe_da_pauta: {
        Args: { p_equipe: string; p_numero: string }
        Returns: string
      }
      escopo_acompanhamento_especial: {
        Args: { _uid: string }
        Returns: string[]
      }
      etiquetar_processo_distribuicao_tst: {
        Args: { _processo_id: string }
        Returns: undefined
      }
      excluir_cliente_com_desvinculo: {
        Args: { p_cliente_id: string }
        Returns: Json
      }
      extract_cnj_from_text: { Args: { p_text: string }; Returns: string }
      find_processo_by_digits: {
        Args: { _numero: string }
        Returns: {
          coordenacao_id: string
          id: string
          numero: string
        }[]
      }
      find_processo_id_by_numero: { Args: { _numero: string }; Returns: string }
      garantir_publicacao_unificada: {
        Args: { p_servidor_id: string }
        Returns: string
      }
      gerar_comparacao_kurier_teste: {
        Args: { p_ate: string; p_de: string; p_origem?: string }
        Returns: number
      }
      gerar_distribuicoes_tst_auto: {
        Args: { _dias?: number }
        Returns: number
      }
      gerar_numero_remessa_benner: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      gerar_pautas_tst_auto: { Args: { _dias?: number }; Returns: number }
      get_acomp_especial_divergencias: {
        Args: {
          _ate?: string
          _desde?: string
          _limit?: number
          _somente_pendentes?: boolean
        }
        Returns: {
          campo: string
          coordenacao_id: string
          detectado_em: string
          id: string
          numero: string
          polo_ativo: string
          polo_passivo: string
          processo_id: string
          processo_numero: string
          resolvido_em: string
          valor_atual: string
          valor_judit: string
        }[]
      }
      get_acomp_especial_eventos: {
        Args: {
          _ate?: string
          _desde?: string
          _limit?: number
          _somente_nao_lidas?: boolean
        }
        Returns: {
          anexos_count: number
          conteudo: string
          coordenacao_id: string
          criado_em: string
          id: string
          instancia: string
          lido_em: string
          numero: string
          polo_ativo: string
          polo_passivo: string
          processo_id: string
          retroativo: boolean
          step_date: string
          tribunal: string
        }[]
      }
      get_agenda_escritorio: {
        Args: {
          p_coordenacoes: string[]
          p_fim: string
          p_fim_ts?: string
          p_fontes?: string[]
          p_inicio: string
          p_inicio_ts?: string
          p_limit?: number
          p_offset?: number
          p_status?: string
          p_status_in?: string[]
          p_status_not_in?: string[]
          p_tipos?: string[]
        }
        Returns: Json
      }
      get_agenda_pessoal: {
        Args: {
          p_fim: string
          p_fim_ts?: string
          p_fontes?: string[]
          p_inicio: string
          p_inicio_ts?: string
          p_limit?: number
          p_offset?: number
          p_status?: string
          p_status_in?: string[]
          p_status_not_in?: string[]
          p_tipos?: string[]
          p_usuario: string
        }
        Returns: Json
      }
      get_cliente_ids_for_user: {
        Args: { _user_id: string }
        Returns: string[]
      }
      get_cliente_portal_stats: { Args: { _user_id: string }; Returns: Json }
      get_cliente_processos_paginados: {
        Args: {
          _area?: string
          _page?: number
          _page_size?: number
          _search?: string
          _status?: string
          _user_id: string
        }
        Returns: {
          advogado_responsavel: Json
          area: string
          assunto: string
          comarca: string
          created_at: string
          data_distribuicao: string
          id: string
          numero: string
          polo_ativo: string
          polo_passivo: string
          status: string
          total_count: number
          tribunal: string
          vara: string
        }[]
      }
      get_convite_by_token: {
        Args: { p_token: string }
        Returns: {
          email: string
          expira_em: string
          id: string
          status: string
        }[]
      }
      get_coordenacao_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          coordenacao_id: string
          coordenacao_nome: string
          processos_distribuidos: number
          processos_nao_distribuidos: number
          total_processos: number
        }[]
      }
      get_dados_benner_arquivados_duplicados: {
        Args: Record<PropertyKey, never>
        Returns: {
          aba_origem: string
          arquivado_em: string
          coordenacao_id: string
          dossie: string
          id: string
          processo: string
          snapshot: Json
        }[]
      }
      get_dados_benner_sem_responsavel: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
        }[]
      }
      get_dashboard_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      get_distribuicao_tst_multi_resp_ids: {
        Args: { filters?: Json }
        Returns: {
          id: string
        }[]
      }
      get_distribuicao_tst_responsaveis_counts: {
        Args: { filters?: Json }
        Returns: {
          count: number
          id: string
          nome: string
          pronto: number
        }[]
      }
      get_distribuicao_tst_situacao_totais: {
        Args: { filters?: Json }
        Returns: {
          a_fazer: number
          acordo: number
          cejusc: number
          midia_negativa: number
          outro_escritorio: number
          periodo_fim: string
          periodo_inicio: string
          prontos_envio: number
          recurso_terceiro: number
          segredo_justica: number
          total: number
          transito_julgado: number
        }[]
      }
      get_distribuicao_tst_stats: {
        Args: { filters?: Json }
        Returns: {
          a_fazer: number
          arquivados: number
          ate_2025: number
          benner_nao: number
          benner_sim: number
          com_equipe: number
          com_materia_dossie: number
          de_2026: number
          dossies_invalidos: number
          dossies_nao_preenchidos: number
          dossies_validos: number
          enviado: number
          judit_nao_preenchido: number
          judit_preenchido: number
          nao_precisa_fazer: number
          outros_situacao: number
          planilhado: number
          problema_judit: number
          processos_ativos: number
          processos_invalidos: number
          processos_unicos: number
          processos_validos: number
          pronto_envio: number
          pronto_envio_puro: number
          sem_equipe: number
          sem_materia_dossie: number
          sem_responsavel: number
          sem_turma: number
          total: number
          transito_julgado: number
        }[]
      }
      get_djen_descartadas_dedup: {
        Args: {
          p_apenas_hoje?: boolean
          p_conteudo_query?: string
          p_coordenacao_id?: string
          p_data_disponibilizacao_fim?: string
          p_data_disponibilizacao_inicio?: string
          p_fim?: string
          p_inicio?: string
          p_limit?: number
          p_monitoramento_id?: string
          p_offset?: number
          p_read_status?: string
          p_search_query?: string
        }
        Returns: {
          advogados_json: Json
          conteudo: string
          coordenacao_id: string
          coordenacao_nome: string
          created_at: string
          data_disponibilizacao: string
          data_publicacao: string
          descartado_por: string
          descartado_por_nome: string
          fonte: string
          id: string
          lida: boolean
          lido_por: Json
          meio: string
          monitoramento_descricao: string
          monitoramento_id: string
          monitoramento_oab: string
          monitoramento_termo: string
          monitoramento_tipo: string
          monitoramento_uf: string
          motivo_descarte: string
          orgao: string
          partes_json: Json
          processo_numero: string
          tipo_comunicacao: string
          total_count: number
          tribunal: string
        }[]
      }
      get_djen_publicacoes_servidor_unificadas: {
        Args: {
          p_apenas_hoje?: boolean
          p_coordenacao_id?: string
          p_data_disponibilizacao_fim?: string
          p_data_disponibilizacao_inicio?: string
          p_dedup?: boolean
          p_fim?: string
          p_inicio?: string
          p_limit?: number
          p_monitoramento_id?: string
          p_offset?: number
          p_read_status?: string
          p_search_query?: string
          p_tipo_origem?: string
          p_tribunal?: string
        }
        Returns: {
          advogados_json: Json
          conteudo: string
          coordenacao_id: string
          coordenacao_nome: string
          created_at: string
          data_disponibilizacao: string
          data_publicacao: string
          fonte: string
          id: string
          id_djen: string
          lida: boolean
          lido_por: Json
          meio: string
          monitoramento_descricao: string
          monitoramento_id: string
          monitoramento_oab: string
          monitoramento_termo: string
          monitoramento_tipo: string
          monitoramento_uf: string
          orgao: string
          partes_json: Json
          polo_ativo: string
          polo_passivo: string
          processo_id: string
          processo_numero: string
          tipo_comunicacao: string
          tipo_origem: string
          tribunal: string
        }[]
      }
      get_djen_publicacoes_unificadas: {
        Args: {
          p_apenas_nao_lidas?: boolean
          p_conteudo_query?: string
          p_coordenacao_id?: string
          p_data_disponibilizacao_fim?: string
          p_data_disponibilizacao_inicio?: string
          p_dedup?: boolean
          p_fim?: string
          p_inicio?: string
          p_limit?: number
          p_monitoramento_id?: string
          p_offset?: number
          p_ordem?: string
          p_read_status?: string
          p_search_query?: string
          p_tipo_origem?: string
          p_tribunal?: string
        }
        Returns: {
          advogados_json: Json
          conteudo: string
          coordenacao_id: string
          coordenacao_nome: string
          created_at: string
          data_disponibilizacao: string
          data_publicacao: string
          fonte: string
          id: string
          lida: boolean
          lido_por: Json
          meio: string
          monitoramento_descricao: string
          monitoramento_id: string
          monitoramento_oab: string
          monitoramento_termo: string
          monitoramento_tipo: string
          monitoramento_uf: string
          orgao: string
          partes_json: Json
          polo_ativo: string
          polo_passivo: string
          processo_id: string
          processo_numero: string
          tipo_comunicacao: string
          tipo_origem: string
          tribunal: string
        }[]
      }
      get_djen_stats_per_user:
        | {
            Args: {
              p_coordenacao_id?: string
              p_fim?: string
              p_inicio?: string
            }
            Returns: {
              lidas: number
              nao_lidas: number
              total: number
            }[]
          }
        | {
            Args: {
              p_coordenacao_id?: string
              p_fim?: string
              p_inicio?: string
              p_monitoramento_id?: string
              p_search_query?: string
              p_tipo_origem?: string
            }
            Returns: {
              nao_lidas_processos: number
              nao_lidas_termos: number
              total_processos: number
              total_termos: number
            }[]
          }
        | {
            Args: {
              p_coordenacao_id?: string
              p_data_disponibilizacao_fim?: string
              p_data_disponibilizacao_inicio?: string
              p_fim?: string
              p_inicio?: string
              p_monitoramento_id?: string
              p_search_query?: string
              p_tipo_origem?: string
              p_tribunal?: string
            }
            Returns: {
              nao_lidas_processos: number
              nao_lidas_termos: number
              nao_lidas_unicas: number
              total_bruto: number
              total_processos: number
              total_termos: number
              total_unicas: number
            }[]
          }
      get_djen_stats_servidor_per_user: {
        Args: {
          p_apenas_hoje?: boolean
          p_coordenacao_id?: string
          p_data_disponibilizacao_fim?: string
          p_data_disponibilizacao_inicio?: string
          p_dedup?: boolean
          p_fim?: string
          p_inicio?: string
          p_monitoramento_id?: string
          p_search_query?: string
          p_tipo_origem?: string
          p_tribunal?: string
        }
        Returns: {
          nao_lidas_processos: number
          nao_lidas_termos: number
          nao_lidas_unicas: number
          total_bruto: number
          total_processos: number
          total_termos: number
          total_unicas: number
        }[]
      }
      get_duplicados_tst: {
        Args: Record<PropertyKey, never>
        Returns: {
          chave: string
          ids: string[]
        }[]
      }
      get_equipe_tarefas_stats: {
        Args: { p_coordenacao_ids: string[] }
        Returns: {
          atrasadas: number
          cargo: string
          cumpridas: number
          email: string
          nome: string
          pendentes: number
          total_tarefas: number
          urgentes: number
          usuario_id: string
        }[]
      }
      get_ia_schema: { Args: Record<PropertyKey, never>; Returns: Json }
      get_indicadores_atividades: {
        Args: {
          p_agrupamento?: string
          p_coordenacao_id?: string
          p_fim?: string
          p_inicio: string
          p_usuario_id?: string
        }
        Returns: {
          audiencias: number
          eventos: number
          periodo: string
          prazos: number
          tarefas: number
        }[]
      }
      get_inteligencia_dashboard: {
        Args: {
          p_coordenacao_id?: string
          p_data_fim?: string
          p_data_inicio?: string
          p_equipe?: string
          p_tribunal?: string
        }
        Returns: Json
      }
      get_inteligencia_filtros: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_inteligencia_judit: {
        Args: { p_coordenacao_id?: string; p_equipe?: string }
        Returns: Json
      }
      get_inteligencia_ofensores: {
        Args: {
          p_coordenacao_id?: string
          p_data_fim?: string
          p_data_inicio?: string
          p_equipe?: string
          p_tribunal?: string
        }
        Returns: Json
      }
      get_inteligencia_oportunidades_acordo: {
        Args: {
          p_coordenacao_id?: string
          p_equipe?: string
          p_limite?: number
          p_tribunal?: string
        }
        Returns: Json
      }
      get_inteligencia_processos: {
        Args: {
          p_coordenacao_id?: string
          p_data_fim?: string
          p_data_inicio?: string
          p_tribunal?: string
        }
        Returns: Json
      }
      get_inteligencia_score_exito: {
        Args: { p_relator?: string; p_tipo_recurso?: string; p_turma?: string }
        Returns: Json
      }
      get_itens_nao_tratados_por_coordenacao: {
        Args: { p_coordenacao_ids: string[] }
        Returns: {
          audiencias: number
          coordenacao_id: string
          eventos: number
          parcelas: number
          prazos: number
          tarefas: number
          total: number
        }[]
      }
      get_leituras_publicacoes: {
        Args: { p_ids: string[] }
        Returns: {
          lida_em: string
          publicacao_id: string
          tabela_origem: string
          usuario_id: string
          usuario_nome: string
        }[]
      }
      get_meses_data_distribuicao_real: {
        Args: Record<PropertyKey, never>
        Returns: {
          mes_ano: string
          total: number
        }[]
      }
      get_monitoramento_counts: {
        Args: Record<PropertyKey, never>
        Returns: {
          divergencias: number
          movimentacoes: number
        }[]
      }
      get_notificacoes_counts_by_coordenacao: {
        Args: {
          p_coordenacao_ids: string[]
          p_periodo_fim?: string
          p_periodo_inicio?: string
          p_prioridade_filter?: string
          p_search_query?: string
          p_status_filter?: string
        }
        Returns: {
          alertas360: number
          andamentos: number
          audiencias: number
          coordenacao_id: string
          distribuicoes: number
          djen: number
          intimacoes: number
          prazos: number
          proc_nao_cadastrados: number
          redistribuicoes: number
          tarefas: number
          total: number
        }[]
      }
      get_painel_totais: {
        Args: { filters?: Json }
        Returns: {
          ata: number
          audiencia: number
          evento: number
          parcelamento: number
          prazo: number
          tarefa: number
        }[]
      }
      get_pedidos_por_dossie_agrupados: {
        Args: { p_limit?: number; p_offset?: number }
        Returns: {
          dossie: string
          pedidos: string[]
          pedidos_normalizados: string[]
        }[]
      }
      get_processos_paginados: {
        Args: {
          _acompanhamento_especial?: boolean
          _area?: string
          _cliente_ids?: string[]
          _com_audiencia?: boolean
          _com_intimacao?: boolean
          _com_movimento?: boolean
          _com_publicacao_djen?: boolean
          _com_tarefa?: boolean
          _com_testemunha?: boolean
          _coordenacao_id?: string
          _etiqueta_ids?: string[]
          _instancia?: string
          _page?: number
          _page_size?: number
          _periodo_fim?: string
          _periodo_inicio?: string
          _responsavel_id?: string
          _rito?: string
          _search?: string
          _segredo_justica?: boolean
          _status?: string
          _testemunha_nome?: string
          _tipo_processo?: string
        }
        Returns: {
          advogado_responsavel: Json
          area: string
          assunto: string
          cliente: Json
          comarca: string
          coordenacao_id: string
          created_at: string
          data_distribuicao: string
          id: string
          numero: string
          pasta_id: string
          polo_ativo: string
          polo_passivo: string
          status: string
          tipo_processo: string
          total_count: number
          tribunal: string
          valor_causa: number
          vara: string
        }[]
      }
      get_publicacoes_contagens_por_monitoramento: {
        Args: Record<PropertyKey, never>
        Returns: {
          monitoramento_id: string
          nao_lidas: number
          total: number
        }[]
      }
      get_publicacoes_contagens_por_monitoramento_periodo: {
        Args: { p_fim: string; p_inicio: string }
        Returns: {
          monitoramento_id: string
          nao_lidas: number
          total: number
        }[]
      }
      get_publicacoes_mesma_comunicacao: {
        Args: {
          p_ids_descartadas?: string[]
          p_ids_processos?: string[]
          p_ids_termos?: string[]
        }
        Returns: {
          publicacao_id: string
          tabela_origem: string
        }[]
      }
      get_publicacoes_relacionadas_por_dedup: {
        Args: {
          p_ids_descartadas?: string[]
          p_ids_processos?: string[]
          p_ids_termos?: string[]
        }
        Returns: {
          publicacao_id: string
          tabela_origem: string
        }[]
      }
      get_ranking_atendimento_geral: {
        Args: {
          p_coordenacao_id?: string
          p_fim: string
          p_inicio: string
          p_usuario_id?: string
        }
        Returns: {
          abertos_audiencias: number
          abertos_eventos: number
          abertos_parcelamentos: number
          abertos_prazos: number
          abertos_tarefas: number
          abertos_total: number
          atividades_concluidas: number
          atividades_total: number
          concluidos: number
          concluidos_atraso: number
          concluidos_avaliaveis: number
          concluidos_no_prazo: number
          nome: string
          prazos_perdidos: number
          usuario_id: string
        }[]
      }
      get_ranking_atendimento_tst: {
        Args: {
          p_coordenacao_id?: string
          p_fim: string
          p_inicio: string
          p_usuario_id?: string
        }
        Returns: {
          com_pendencia: number
          judit_preenchidos: number
          nome: string
          pendencias_total: number
          prontos: number
          sem_pendencia: number
          total: number
          usuario_id: string
        }[]
      }
      get_ranking_criados_sistema: {
        Args: { p_coordenacao_id?: string; p_fim: string; p_inicio: string }
        Returns: {
          atrasados: number
          atribuidos: number
          b_atraso: number
          b_no_prazo: number
          baixou: number
          concluidos: number
          criados: number
          no_prazo: number
          nome: string
          pendentes: number
          tipo: string
          uid: string
        }[]
      }
      get_ranking_publicacoes: {
        Args: {
          p_coordenacao_id?: string
          p_fim: string
          p_inicio: string
          p_usuario_id?: string
        }
        Returns: {
          nome: string
          publicacoes_tratadas: number
          usuario_id: string
        }[]
      }
      get_relatorio_andamentos: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_relatorio_atividades: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_relatorio_clientes: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_relatorio_prazos: { Args: Record<PropertyKey, never>; Returns: Json }
      get_relatorio_resumo: { Args: Record<PropertyKey, never>; Returns: Json }
      get_relatorio_tarefas: { Args: Record<PropertyKey, never>; Returns: Json }
      get_usabilidade_sistema: {
        Args: { _coordenacao_id?: string; _fim: string; _inicio: string }
        Returns: Json
      }
      get_user_coordenacao: { Args: { _user_id: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      importar_comentarios_projuris: {
        Args: { _corte: string; _itens: Json; _migracao: string }
        Returns: Json
      }
      iniciar_saneamento_carteira: {
        Args: { _coordenacao_id: string; _processo_ids: string[] }
        Returns: string
      }
      is_admin_or_coordenador: { Args: { _user_id: string }; Returns: boolean }
      is_assistente_juridico_geral: {
        Args: { _user_id: string }
        Returns: boolean
      }
      is_cliente: { Args: { _user_id: string }; Returns: boolean }
      is_member_of_coordenacao: {
        Args: { _coordenacao_id: string; _user_id: string }
        Returns: boolean
      }
      is_membro_coordenacao: {
        Args: { _coordenacao_id: string }
        Returns: boolean
      }
      is_user_active: { Args: { _user_id: string }; Returns: boolean }
      jsonb_text_array: { Args: { j: Json }; Returns: string[] }
      jurisprudencia_stj_norm: { Args: { valor: string }; Returns: string }
      jurisprudencia_stj_tsquery: {
        Args: { modo: string; valor: string }
        Returns: unknown
      }
      kurier_normalize_conteudo_sem_parte_intimacao: {
        Args: { p_text: string }
        Returns: string
      }
      lease_proxima_execucao_servidor: {
        Args: { p_tipos?: string[]; p_worker_id: string }
        Returns: {
          agendado_para: string
          created_at: string
          dedupe_key: string | null
          erro: string | null
          finalizado_em: string | null
          heartbeat_at: string | null
          id: string
          iniciado_em: string | null
          payload: Json | null
          progresso: Json | null
          progresso_atualizado_em: string | null
          resultado: Json | null
          rodada_do_dia: number | null
          slot_horario: string | null
          status: string
          tentativas: number
          tipo: string
          updated_at: string
          worker_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "execucoes_servidor"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      lembretes_audiencia_devidos: {
        Args: { p_atraso_max_min?: number; p_limite?: number }
        Returns: {
          audiencia_id: string
          cliente: string
          comarca: string
          coordenacao_id: string
          criado_por: string
          data_audiencia: string
          hora: string
          hora_brasilia: string
          id: string
          minutos_antes: number
          processo_numero: string
          status: string
          tipo_audiencia: string
        }[]
      }
      limpar_auditoria_distribuicao_tst_antiga: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      limpar_execucoes_antigas: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      listar_arquivados_tst_por_periodo: {
        Args: {
          _ate?: string
          _de?: string
          _origem?: string
          _so_dossie?: boolean
        }
        Returns: {
          aba_origem: string
          arquivado_em: string
          data_distribuicao: string
          dossie: string
          id: string
          processo: string
        }[]
      }
      listar_coordenacoes_basico: {
        Args: Record<PropertyKey, never>
        Returns: {
          area: string
          id: string
          nome: string
        }[]
      }
      listar_membros_basico: {
        Args: Record<PropertyKey, never>
        Returns: {
          coordenacao_id: string
          coordenacao_nome: string
          nome: string
          usuario_id: string
        }[]
      }
      marcar_acomp_especial_lidas: {
        Args: { _ids?: string[] }
        Returns: number
      }
      marcar_publicacoes_lidas_por_dedup: {
        Args: {
          p_ids_descartadas?: string[]
          p_ids_processos?: string[]
          p_ids_termos?: string[]
        }
        Returns: Json
      }
      mark_djen_duplicadas_global: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      mark_djenp_duplicadas_global: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      merge_processos_duplicados: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      modelos_tarefas_periodo: {
        Args: { _ate: string; _coords?: string[]; _de: string }
        Returns: {
          cor: string
          id: string
          nome: string
        }[]
      }
      normalizar_cargo_perfil: { Args: { p: string }; Returns: string }
      normalizar_equipe_tst: { Args: { _e: string }; Returns: string }
      pauta_advogado_interno: { Args: { _benner: string }; Returns: string }
      pauta_nome_autoridade: { Args: { _n: string }; Returns: boolean }
      pauta_partes_polo: { Args: { _pj: Json; _polo: string }; Returns: string }
      pauta_preencher_de_benner: {
        Args: { _pauta: string }
        Returns: undefined
      }
      pauta_relator_padrao: { Args: { _v: string }; Returns: string }
      pautas_completar_periodo: {
        Args: { _ate: string; _de: string }
        Returns: number
      }
      pautas_importar_faltantes: { Args: { _linhas: Json }; Returns: Json }
      pautas_reverificar_benner: {
        Args: { _dias_atras?: number }
        Returns: number
      }
      pesquisar_jurisprudencia_stj: {
        Args: {
          _base?: string
          _expressao_exata?: string
          _numero_processo?: string
          _ordenacao?: string
          _pagina?: number
          _publicacao_final?: string
          _publicacao_inicial?: string
          _qualquer_termo?: string
          _relator?: string
          _sem_termos?: string
          _tamanho?: number
          _termo?: string
        }
        Returns: {
          assuntos: string
          data_distribuicao: string
          data_publicacao: string
          data_recebimento: string
          descricao_monocratica: string
          fonte_url: string
          ministro: string
          numero_registro: string
          processo: string
          recurso: string
          seq_documento: number
          tem_inteiro_teor: boolean
          teor: string
          tipo_documento: string
          total: number
        }[]
      }
      pode_alterar_participantes: {
        Args: { _item: string; _tabela: string }
        Returns: boolean
      }
      pode_alterar_situacao_item:
        | { Args: { _tarefa: string; _user: string }; Returns: boolean }
        | {
            Args: { _status: string; _tarefa: string; _user: string }
            Returns: boolean
          }
      pode_arquivar_workflow: {
        Args: { _workflow_id: string }
        Returns: boolean
      }
      pode_configurar_agendamento: {
        Args: { _coord: string; _tipo: string; _user: string }
        Returns: boolean
      }
      pode_gerenciar_etiquetas: {
        Args: { _coordenacao_id: string }
        Returns: boolean
      }
      pode_trocar_responsavel_item: {
        Args: { _tarefa: string; _user: string }
        Returns: boolean
      }
      pos_djen_servidor_gerar_tst: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      processar_restauracao_kurier_lote: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      projuris_corte_ativo: {
        Args: { _uid: string }
        Returns: {
          data_corte: string
          lote_criado_em: string
        }[]
      }
      proximo_dia_util: { Args: { data_base: string }; Returns: string }
      reaper_execucoes_servidor_travadas: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      rebuild_publicacoes_djen_unica_flags: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      recalcular_saneamento_carteira: {
        Args: { _id: string }
        Returns: undefined
      }
      recuperar_complementos_projuris: {
        Args: { _fontes: Json; _migracao_id: string }
        Returns: Json
      }
      reivindicar_jurisprudencia_stj_lote: {
        Args: { _data: string }
        Returns: boolean
      }
      relatorio_publicacoes_lidas: {
        Args: { p_coord?: string; p_fim: string; p_ini: string }
        Returns: {
          coordenacao_id: string
          data_publicacao: string
          lida_em: string
          origem: string
          processo: string
          tribunal: string
          usuario: string
        }[]
      }
      release_kurier_execution_lease: {
        Args: { _exec_id: string; _lease_token: string }
        Returns: undefined
      }
      replicar_etiqueta_processo: {
        Args: {
          _aplicar: boolean
          _created_by?: string
          _etiqueta_id: string
          _processo_id: string
        }
        Returns: undefined
      }
      reset_jobs_orfaos_servidor: {
        Args: { p_timeout_minutes?: number }
        Returns: number
      }
      resolver_coord_processo: {
        Args: { p_processo_id: string; p_processo_numero: string }
        Returns: string
      }
      resolver_destinatarios_comentario: {
        Args: { _entidade: string; _entidade_id: string }
        Returns: string[]
      }
      resolver_responsaveis_entidade: {
        Args: { _entidade: string; _entidade_id: string }
        Returns: string[]
      }
      restaurar_conteudo_kurier_truncado: {
        Args: { p_ate: string; p_de: string }
        Returns: Json
      }
      restaurar_dados_benner_arquivado: {
        Args: { _id: string }
        Returns: string
      }
      restaurar_workflow: { Args: { _workflow_id: string }; Returns: undefined }
      resumo_comentarios_itens: {
        Args: { _ids: string[]; _tipo: string }
        Returns: {
          cobranca: boolean
          meu: boolean
          outros: boolean
          ref: string
          ultimo: string
        }[]
      }
      salvar_cores_situacoes: {
        Args: { _coord: string; _cores: Json }
        Returns: Json
      }
      salvar_modo_ia_acompanhamento: {
        Args: { _coord: string; _modo: string }
        Returns: string
      }
      search_users_basic: {
        Args: { _limit?: number; _query?: string }
        Returns: {
          id: string
          nome: string
        }[]
      }
      show_limit: { Args: Record<PropertyKey, never>; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      sincronizar_audiencia_prazos: {
        Args: { p_audiencia_id: string; p_prazo_ids: string[] }
        Returns: undefined
      }
      sincronizar_audiencia_workflows: {
        Args: { p_audiencia_id: string; p_execucao_ids: string[] }
        Returns: undefined
      }
      sou_participante_audiencia: {
        Args: { _audiencia: string }
        Returns: boolean
      }
      sou_participante_tarefa: { Args: { _tarefa: string }; Returns: boolean }
      strip_destinatarios: { Args: { content: string }; Returns: string }
      subtrair_dias_uteis: {
        Args: { data_base: string; dias_uteis_subtrair: number }
        Returns: string
      }
      tem_pedidos_dossie: {
        Args: {
          db: Omit<
            Database["public"]["Tables"]["dados_benner"]["Row"],
            Database["public"]["Tables"]["dados_benner"]["ComputedFields"]
          >
        }
        Returns: boolean
      }
      teste_geral_sistema_banco: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      tipo_permissao_da_tarefa: { Args: { _tipo: string }; Returns: string }
      try_uuid: { Args: { _txt: string }; Returns: string }
      tst_pendencias_count: {
        Args: {
          r: Omit<
            Database["public"]["Tables"]["dados_benner"]["Row"],
            Database["public"]["Tables"]["dados_benner"]["ComputedFields"]
          >
        }
        Returns: number
      }
      unaccent: { Args: { "": string }; Returns: string }
      unaccent_safe: { Args: { t: string }; Returns: string }
      user_can_access_publicacao_djen: {
        Args: { _publicacao_id: string; _user_id: string }
        Returns: boolean
      }
      usuario_ativo_com_papel: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      usuario_interno_ativo: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      vincular_pautas_distribuicao: {
        Args: { _somente_ids?: string[] }
        Returns: number
      }
    }
    Enums: {
      app_role:
        | "admin"
        | "coordenador"
        | "advogado"
        | "estagiario"
        | "assistente"
        | "secretaria"
        | "cliente"
        | "advogado_temporario"
        | "assistente_coordenador"
        | "assistente_juridico_geral"
        | "controladoria"
      area_atuacao: "civil" | "trabalhista" | "empresarial" | "direito_privado"
      classificacao_tst_enum: "POSITIVO" | "NEGATIVO" | "IMPEDIDA"
      djen_status: "encontrada" | "descartada" | "duplicada"
      prioridade_tarefa: "baixa" | "media" | "alta" | "urgente"
      status_processo:
        | "ativo"
        | "pendente"
        | "urgente"
        | "encerrado"
        | "arquivado"
        | "arquivado_parcialmente"
        | "arquivado_definitivamente"
        | "suspenso"
      status_tarefa:
        | "pendente"
        | "cumprido"
        | "atrasado"
        | "cancelado"
        | "a_confirmar"
        | "em_execucao"
        | "revisao"
        | "verificado"
        | "concluido_sem_sucesso"
        | "protocolado"
        | "baixado"
        | "minutado_revisao"
        | "reagendado"
        | "tratado"
        | "cancelado_oculto"
      tipo_item_prompt_ia: "prazo" | "tarefa" | "evento" | "audiencia"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: [
        "admin",
        "coordenador",
        "advogado",
        "estagiario",
        "assistente",
        "secretaria",
        "cliente",
        "advogado_temporario",
        "assistente_coordenador",
        "assistente_juridico_geral",
        "controladoria",
      ],
      area_atuacao: ["civil", "trabalhista", "empresarial", "direito_privado"],
      classificacao_tst_enum: ["POSITIVO", "NEGATIVO", "IMPEDIDA"],
      djen_status: ["encontrada", "descartada", "duplicada"],
      prioridade_tarefa: ["baixa", "media", "alta", "urgente"],
      status_processo: [
        "ativo",
        "pendente",
        "urgente",
        "encerrado",
        "arquivado",
        "arquivado_parcialmente",
        "arquivado_definitivamente",
        "suspenso",
      ],
      status_tarefa: [
        "pendente",
        "cumprido",
        "atrasado",
        "cancelado",
        "a_confirmar",
        "em_execucao",
        "revisao",
        "verificado",
        "concluido_sem_sucesso",
        "protocolado",
        "baixado",
        "minutado_revisao",
        "reagendado",
        "tratado",
        "cancelado_oculto",
      ],
      tipo_item_prompt_ia: ["prazo", "tarefa", "evento", "audiencia"],
    },
  },
} as const
