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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      alunos: {
        Row: {
          bolsista: boolean
          created_at: string
          data_contrato: string | null
          id: string
          is_active: boolean
          maior_de_idade: boolean
          nome_aluno: string
          nome_responsavel: string | null
          responsavel_id: string | null
          telefone_celular: string | null
          turma_id: string | null
        }
        Insert: {
          bolsista?: boolean
          created_at?: string
          data_contrato?: string | null
          id?: string
          is_active?: boolean
          maior_de_idade?: boolean
          nome_aluno: string
          nome_responsavel?: string | null
          responsavel_id?: string | null
          telefone_celular?: string | null
          turma_id?: string | null
        }
        Update: {
          bolsista?: boolean
          created_at?: string
          data_contrato?: string | null
          id?: string
          is_active?: boolean
          maior_de_idade?: boolean
          nome_aluno?: string
          nome_responsavel?: string | null
          responsavel_id?: string | null
          telefone_celular?: string | null
          turma_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "alunos_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "responsaveis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alunos_turma_id_fkey"
            columns: ["turma_id"]
            isOneToOne: false
            referencedRelation: "turmas"
            referencedColumns: ["id"]
          },
        ]
      }
      caixa: {
        Row: {
          ano_caixa: number
          categoria: string
          created_at: string
          data_movimento: string
          descricao: string
          id: string
          mes_caixa: number
          pagador: string | null
          pagamento_id: string | null
          tipo_movimento: string
          valor: number
        }
        Insert: {
          ano_caixa: number
          categoria?: string
          created_at?: string
          data_movimento: string
          descricao: string
          id?: string
          mes_caixa: number
          pagador?: string | null
          pagamento_id?: string | null
          tipo_movimento: string
          valor: number
        }
        Update: {
          ano_caixa?: number
          categoria?: string
          created_at?: string
          data_movimento?: string
          descricao?: string
          id?: string
          mes_caixa?: number
          pagador?: string | null
          pagamento_id?: string | null
          tipo_movimento?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "caixa_pagamento_id_fkey"
            columns: ["pagamento_id"]
            isOneToOne: false
            referencedRelation: "pagamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      eventos: {
        Row: {
          created_at: string
          data_evento: string
          id: string
          nome_evento: string
          status_evento: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          data_evento: string
          id?: string
          nome_evento: string
          status_evento?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          data_evento?: string
          id?: string
          nome_evento?: string
          status_evento?: string
          updated_at?: string
        }
        Relationships: []
      }
      historico_parcelas_evento: {
        Row: {
          created_at: string
          data_pagamento: string | null
          data_vencimento: string
          id: string
          numero_parcela: number
          participante_id: string
          status_pagamento: string
          valor_parcela: number
        }
        Insert: {
          created_at?: string
          data_pagamento?: string | null
          data_vencimento: string
          id?: string
          numero_parcela: number
          participante_id: string
          status_pagamento?: string
          valor_parcela: number
        }
        Update: {
          created_at?: string
          data_pagamento?: string | null
          data_vencimento?: string
          id?: string
          numero_parcela?: number
          participante_id?: string
          status_pagamento?: string
          valor_parcela?: number
        }
        Relationships: [
          {
            foreignKeyName: "historico_parcelas_evento_participante_id_fkey"
            columns: ["participante_id"]
            isOneToOne: false
            referencedRelation: "participantes_evento"
            referencedColumns: ["id"]
          },
        ]
      }
      livro_caixa: {
        Row: {
          aluno_id: string
          ano_referencia: number
          data_registro: string
          forma_pagamento: string
          id: string
          mes_referencia: number
          nome_pagador: string
          valor: number
        }
        Insert: {
          aluno_id: string
          ano_referencia: number
          data_registro?: string
          forma_pagamento: string
          id?: string
          mes_referencia: number
          nome_pagador: string
          valor: number
        }
        Update: {
          aluno_id?: string
          ano_referencia?: number
          data_registro?: string
          forma_pagamento?: string
          id?: string
          mes_referencia?: number
          nome_pagador?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "livro_caixa_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
        ]
      }
      pagamentos: {
        Row: {
          aluno_id: string
          boleto_url: string | null
          comprovante_url: string | null
          created_at: string
          data_pagamento: string | null
          data_recebimento: string | null
          data_vencimento: string | null
          id: string
          mes_referencia: string
          nome_pagador: string | null
          status: string
          updated_at: string
          valor: number
          valor_pago: number | null
          valor_recebido: number | null
        }
        Insert: {
          aluno_id: string
          boleto_url?: string | null
          comprovante_url?: string | null
          created_at?: string
          data_pagamento?: string | null
          data_recebimento?: string | null
          data_vencimento?: string | null
          id?: string
          mes_referencia: string
          nome_pagador?: string | null
          status?: string
          updated_at?: string
          valor?: number
          valor_pago?: number | null
          valor_recebido?: number | null
        }
        Update: {
          aluno_id?: string
          boleto_url?: string | null
          comprovante_url?: string | null
          created_at?: string
          data_pagamento?: string | null
          data_recebimento?: string | null
          data_vencimento?: string | null
          id?: string
          mes_referencia?: string
          nome_pagador?: string | null
          status?: string
          updated_at?: string
          valor?: number
          valor_pago?: number | null
          valor_recebido?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "pagamentos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
        ]
      }
      participantes_evento: {
        Row: {
          aluno_id: string
          created_at: string
          data_primeira_parcela: string | null
          evento_id: string
          id: string
          metodo_pagamento: string
          numero_parcelas: number
          responsavel_id: string | null
          situacao_pagamento: string | null
          turma_id: string
          updated_at: string
          valor_total_participacao: number
        }
        Insert: {
          aluno_id: string
          created_at?: string
          data_primeira_parcela?: string | null
          evento_id: string
          id?: string
          metodo_pagamento: string
          numero_parcelas?: number
          responsavel_id?: string | null
          situacao_pagamento?: string | null
          turma_id: string
          updated_at?: string
          valor_total_participacao: number
        }
        Update: {
          aluno_id?: string
          created_at?: string
          data_primeira_parcela?: string | null
          evento_id?: string
          id?: string
          metodo_pagamento?: string
          numero_parcelas?: number
          responsavel_id?: string | null
          situacao_pagamento?: string | null
          turma_id?: string
          updated_at?: string
          valor_total_participacao?: number
        }
        Relationships: [
          {
            foreignKeyName: "participantes_evento_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "participantes_evento_evento_id_fkey"
            columns: ["evento_id"]
            isOneToOne: false
            referencedRelation: "eventos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "participantes_evento_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "responsaveis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "participantes_evento_turma_id_fkey"
            columns: ["turma_id"]
            isOneToOne: false
            referencedRelation: "turmas"
            referencedColumns: ["id"]
          },
        ]
      }
      presencas: {
        Row: {
          aluno_id: string
          created_at: string | null
          data: string
          id: string
          status: string
          turma_id: string
          updated_at: string | null
        }
        Insert: {
          aluno_id: string
          created_at?: string | null
          data: string
          id?: string
          status: string
          turma_id: string
          updated_at?: string | null
        }
        Update: {
          aluno_id?: string
          created_at?: string | null
          data?: string
          id?: string
          status?: string
          turma_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "presencas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presencas_turma_id_fkey"
            columns: ["turma_id"]
            isOneToOne: false
            referencedRelation: "turmas"
            referencedColumns: ["id"]
          },
        ]
      }
      professores: {
        Row: {
          created_at: string
          id: string
          modalidade: string
          nome_completo: string
          telefone: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          modalidade: string
          nome_completo: string
          telefone: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          modalidade?: string
          nome_completo?: string
          telefone?: string
          user_id?: string | null
        }
        Relationships: []
      }
      responsaveis: {
        Row: {
          created_at: string
          email: string | null
          id: string
          nome_completo: string
          telefone: string | null
        }
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          nome_completo: string
          telefone?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          nome_completo?: string
          telefone?: string | null
        }
        Relationships: []
      }
      transacoes_eventos: {
        Row: {
          aluno_id: string | null
          created_at: string
          data_transacao: string
          descricao: string
          evento_id: string
          id: string
          metodo_pagamento: string | null
          observacoes: string | null
          parcela_referente: string | null
          responsavel_id: string | null
          tipo_transacao: string
          valor: number
        }
        Insert: {
          aluno_id?: string | null
          created_at?: string
          data_transacao: string
          descricao: string
          evento_id: string
          id?: string
          metodo_pagamento?: string | null
          observacoes?: string | null
          parcela_referente?: string | null
          responsavel_id?: string | null
          tipo_transacao: string
          valor: number
        }
        Update: {
          aluno_id?: string | null
          created_at?: string
          data_transacao?: string
          descricao?: string
          evento_id?: string
          id?: string
          metodo_pagamento?: string | null
          observacoes?: string | null
          parcela_referente?: string | null
          responsavel_id?: string | null
          tipo_transacao?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "transacoes_eventos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transacoes_eventos_evento_id_fkey"
            columns: ["evento_id"]
            isOneToOne: false
            referencedRelation: "eventos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transacoes_eventos_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "responsaveis"
            referencedColumns: ["id"]
          },
        ]
      }
      turmas: {
        Row: {
          created_at: string
          dias_da_semana: string[] | null
          id: string
          modalidade: string
          nome: string
          professor_id: string | null
        }
        Insert: {
          created_at?: string
          dias_da_semana?: string[] | null
          id?: string
          modalidade: string
          nome: string
          professor_id?: string | null
        }
        Update: {
          created_at?: string
          dias_da_semana?: string[] | null
          id?: string
          modalidade?: string
          nome?: string
          professor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "turmas_professor_id_fkey"
            columns: ["professor_id"]
            isOneToOne: false
            referencedRelation: "professores"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      pagadores_view: {
        Row: {
          id: string | null
          nome: string | null
          telefone: string | null
          tipo: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user" | "professor"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["admin", "user", "professor"],
    },
  },
} as const
