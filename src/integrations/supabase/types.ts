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
      access_logs: {
        Row: {
          created_at: string
          data_hora: string
          dispositivo: string | null
          id: string
          ip: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          data_hora?: string
          dispositivo?: string | null
          id?: string
          ip?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          data_hora?: string
          dispositivo?: string | null
          id?: string
          ip?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "access_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      alert_logs: {
        Row: {
          comercial_id: string | null
          created_at: string | null
          id: string
          lido: boolean | null
          mensagem: string
          regra_id: string | null
          severidade: Database["public"]["Enums"]["alert_prioridade"] | null
        }
        Insert: {
          comercial_id?: string | null
          created_at?: string | null
          id?: string
          lido?: boolean | null
          mensagem: string
          regra_id?: string | null
          severidade?: Database["public"]["Enums"]["alert_prioridade"] | null
        }
        Update: {
          comercial_id?: string | null
          created_at?: string | null
          id?: string
          lido?: boolean | null
          mensagem?: string
          regra_id?: string | null
          severidade?: Database["public"]["Enums"]["alert_prioridade"] | null
        }
        Relationships: [
          {
            foreignKeyName: "alert_logs_comercial_id_fkey"
            columns: ["comercial_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alert_logs_regra_id_fkey"
            columns: ["regra_id"]
            isOneToOne: false
            referencedRelation: "alert_rules"
            referencedColumns: ["id"]
          },
        ]
      }
      alert_rules: {
        Row: {
          ativo: boolean | null
          condicao: string
          created_at: string | null
          created_by: string | null
          descricao: string | null
          filtro_loja: string | null
          filtro_nivel: Database["public"]["Enums"]["alert_nivel"]
          filtro_publico: string | null
          id: string
          metrica: string
          nome: string
          periodo: string
          prioridade: Database["public"]["Enums"]["alert_prioridade"] | null
          valor: number
        }
        Insert: {
          ativo?: boolean | null
          condicao: string
          created_at?: string | null
          created_by?: string | null
          descricao?: string | null
          filtro_loja?: string | null
          filtro_nivel: Database["public"]["Enums"]["alert_nivel"]
          filtro_publico?: string | null
          id?: string
          metrica: string
          nome: string
          periodo: string
          prioridade?: Database["public"]["Enums"]["alert_prioridade"] | null
          valor: number
        }
        Update: {
          ativo?: boolean | null
          condicao?: string
          created_at?: string | null
          created_by?: string | null
          descricao?: string | null
          filtro_loja?: string | null
          filtro_nivel?: Database["public"]["Enums"]["alert_nivel"]
          filtro_publico?: string | null
          id?: string
          metrica?: string
          nome?: string
          periodo?: string
          prioridade?: Database["public"]["Enums"]["alert_prioridade"] | null
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "alert_rules_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alert_rules_filtro_loja_fkey"
            columns: ["filtro_loja"]
            isOneToOne: false
            referencedRelation: "lojas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alert_rules_filtro_loja_fkey"
            columns: ["filtro_loja"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais_global"
            referencedColumns: ["loja_id"]
          },
          {
            foreignKeyName: "alert_rules_filtro_loja_fkey"
            columns: ["filtro_loja"]
            isOneToOne: false
            referencedRelation: "mgm_stats_by_store"
            referencedColumns: ["loja_id"]
          },
        ]
      }
      alertas_gerados: {
        Row: {
          criado_em: string | null
          estado: string | null
          id: string
          loja_id: string | null
          mensagem: string | null
          nivel_visibilidade: string
          prioridade: string
          regra_id: string | null
          resolvido_em: string | null
          resolvido_por: string | null
          tipo: string
          titulo: string
          utilizador_destino: string | null
        }
        Insert: {
          criado_em?: string | null
          estado?: string | null
          id?: string
          loja_id?: string | null
          mensagem?: string | null
          nivel_visibilidade: string
          prioridade: string
          regra_id?: string | null
          resolvido_em?: string | null
          resolvido_por?: string | null
          tipo: string
          titulo: string
          utilizador_destino?: string | null
        }
        Update: {
          criado_em?: string | null
          estado?: string | null
          id?: string
          loja_id?: string | null
          mensagem?: string | null
          nivel_visibilidade?: string
          prioridade?: string
          regra_id?: string | null
          resolvido_em?: string | null
          resolvido_por?: string | null
          tipo?: string
          titulo?: string
          utilizador_destino?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "alertas_gerados_regra_id_fkey"
            columns: ["regra_id"]
            isOneToOne: false
            referencedRelation: "regras_alertas"
            referencedColumns: ["id"]
          },
        ]
      }
      alerts: {
        Row: {
          assigned_team_id: string | null
          assigned_user_id: string | null
          created_at: string | null
          created_by: string | null
          descricao: string | null
          due_at: string | null
          entidade: string | null
          entidade_id: string | null
          estado: Database["public"]["Enums"]["alert_estado"] | null
          id: string
          link_deep: string | null
          loja_id: string | null
          nivel: Database["public"]["Enums"]["alert_nivel"]
          origem_regra_id: string | null
          prioridade: Database["public"]["Enums"]["alert_prioridade"] | null
          read_at: string | null
          tipo: Database["public"]["Enums"]["alert_tipo"]
          titulo: string
          updated_at: string | null
        }
        Insert: {
          assigned_team_id?: string | null
          assigned_user_id?: string | null
          created_at?: string | null
          created_by?: string | null
          descricao?: string | null
          due_at?: string | null
          entidade?: string | null
          entidade_id?: string | null
          estado?: Database["public"]["Enums"]["alert_estado"] | null
          id?: string
          link_deep?: string | null
          loja_id?: string | null
          nivel: Database["public"]["Enums"]["alert_nivel"]
          origem_regra_id?: string | null
          prioridade?: Database["public"]["Enums"]["alert_prioridade"] | null
          read_at?: string | null
          tipo: Database["public"]["Enums"]["alert_tipo"]
          titulo: string
          updated_at?: string | null
        }
        Update: {
          assigned_team_id?: string | null
          assigned_user_id?: string | null
          created_at?: string | null
          created_by?: string | null
          descricao?: string | null
          due_at?: string | null
          entidade?: string | null
          entidade_id?: string | null
          estado?: Database["public"]["Enums"]["alert_estado"] | null
          id?: string
          link_deep?: string | null
          loja_id?: string | null
          nivel?: Database["public"]["Enums"]["alert_nivel"]
          origem_regra_id?: string | null
          prioridade?: Database["public"]["Enums"]["alert_prioridade"] | null
          read_at?: string | null
          tipo?: Database["public"]["Enums"]["alert_tipo"]
          titulo?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "alerts_assigned_user_id_fkey"
            columns: ["assigned_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alerts_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alerts_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "lojas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alerts_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais_global"
            referencedColumns: ["loja_id"]
          },
          {
            foreignKeyName: "alerts_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "mgm_stats_by_store"
            referencedColumns: ["loja_id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          id: string
          metadata: Json | null
          new_value: Json | null
          old_value: Json | null
          record_id: string
          table_name: string
          timestamp: string
          user_id: string | null
        }
        Insert: {
          action: string
          id?: string
          metadata?: Json | null
          new_value?: Json | null
          old_value?: Json | null
          record_id: string
          table_name: string
          timestamp?: string
          user_id?: string | null
        }
        Update: {
          action?: string
          id?: string
          metadata?: Json | null
          new_value?: Json | null
          old_value?: Json | null
          record_id?: string
          table_name?: string
          timestamp?: string
          user_id?: string | null
        }
        Relationships: []
      }
      ausencias: {
        Row: {
          data_fim: string
          data_inicio: string
          id: string
          id_comercial: string
          motivo: string
          status: Database["public"]["Enums"]["ausencia_status"]
        }
        Insert: {
          data_fim: string
          data_inicio: string
          id?: string
          id_comercial: string
          motivo: string
          status?: Database["public"]["Enums"]["ausencia_status"]
        }
        Update: {
          data_fim?: string
          data_inicio?: string
          id?: string
          id_comercial?: string
          motivo?: string
          status?: Database["public"]["Enums"]["ausencia_status"]
        }
        Relationships: []
      }
      b2b_activities: {
        Row: {
          activity_type: string | null
          assigned_to: string | null
          auto_generated: boolean | null
          completed_at: string | null
          completed_by: string | null
          created_at: string | null
          created_by: string | null
          deal_id: string
          deal_type: string
          description: string | null
          due_date: string
          gamification_points: number | null
          id: string
          is_paused: boolean | null
          origin_contract_id: string | null
          original_due_date: string | null
          pause_reason: string | null
          paused_at: string | null
          reassigned_from: string | null
          reassignment_date: string | null
          reassignment_notes: string | null
          status: string
          temporary_assigned_to: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          activity_type?: string | null
          assigned_to?: string | null
          auto_generated?: boolean | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string | null
          created_by?: string | null
          deal_id: string
          deal_type: string
          description?: string | null
          due_date: string
          gamification_points?: number | null
          id?: string
          is_paused?: boolean | null
          origin_contract_id?: string | null
          original_due_date?: string | null
          pause_reason?: string | null
          paused_at?: string | null
          reassigned_from?: string | null
          reassignment_date?: string | null
          reassignment_notes?: string | null
          status?: string
          temporary_assigned_to?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          activity_type?: string | null
          assigned_to?: string | null
          auto_generated?: boolean | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string | null
          created_by?: string | null
          deal_id?: string
          deal_type?: string
          description?: string | null
          due_date?: string
          gamification_points?: number | null
          id?: string
          is_paused?: boolean | null
          origin_contract_id?: string | null
          original_due_date?: string | null
          pause_reason?: string | null
          paused_at?: string | null
          reassigned_from?: string | null
          reassignment_date?: string | null
          reassignment_notes?: string | null
          status?: string
          temporary_assigned_to?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "b2b_activities_origin_contract_id_fkey"
            columns: ["origin_contract_id"]
            isOneToOne: false
            referencedRelation: "b2b_contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "b2b_activities_temporary_assigned_to_fkey"
            columns: ["temporary_assigned_to"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "b2b_activities_temporary_assigned_to_fkey"
            columns: ["temporary_assigned_to"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais_global"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "b2b_activities_temporary_assigned_to_fkey"
            columns: ["temporary_assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      b2b_activity_alerts: {
        Row: {
          activity_id: string
          alert_type: Database["public"]["Enums"]["b2b_alert_type"]
          created_at: string | null
          id: string
          kam_id: string | null
          resolved_at: string | null
        }
        Insert: {
          activity_id: string
          alert_type: Database["public"]["Enums"]["b2b_alert_type"]
          created_at?: string | null
          id?: string
          kam_id?: string | null
          resolved_at?: string | null
        }
        Update: {
          activity_id?: string
          alert_type?: Database["public"]["Enums"]["b2b_alert_type"]
          created_at?: string | null
          id?: string
          kam_id?: string | null
          resolved_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "b2b_activity_alerts_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "b2b_activities"
            referencedColumns: ["id"]
          },
        ]
      }
      b2b_activity_transfer_log: {
        Row: {
          activity_id: string
          created_at: string | null
          id: string
          kam_destino: string
          kam_origem: string
          motivo: string | null
          transferido_por: string
        }
        Insert: {
          activity_id: string
          created_at?: string | null
          id?: string
          kam_destino: string
          kam_origem: string
          motivo?: string | null
          transferido_por: string
        }
        Update: {
          activity_id?: string
          created_at?: string | null
          id?: string
          kam_destino?: string
          kam_origem?: string
          motivo?: string | null
          transferido_por?: string
        }
        Relationships: [
          {
            foreignKeyName: "b2b_activity_transfer_log_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "b2b_activities"
            referencedColumns: ["id"]
          },
        ]
      }
      b2b_alert_channels: {
        Row: {
          channel: string
          created_at: string | null
          enabled: boolean | null
          id: string
          params: Json | null
          store_id: string | null
          updated_at: string | null
        }
        Insert: {
          channel: string
          created_at?: string | null
          enabled?: boolean | null
          id?: string
          params?: Json | null
          store_id?: string | null
          updated_at?: string | null
        }
        Update: {
          channel?: string
          created_at?: string | null
          enabled?: boolean | null
          id?: string
          params?: Json | null
          store_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "b2b_alert_channels_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "lojas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "b2b_alert_channels_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais_global"
            referencedColumns: ["loja_id"]
          },
          {
            foreignKeyName: "b2b_alert_channels_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "mgm_stats_by_store"
            referencedColumns: ["loja_id"]
          },
        ]
      }
      b2b_alert_configs: {
        Row: {
          channels: Json
          conditions: Json | null
          created_at: string
          created_by: string | null
          days_threshold: number
          description: string | null
          enabled: boolean
          frequency_hours: number | null
          id: string
          name: string
          priority: string
          target_roles: Json
          type: string
          updated_at: string
        }
        Insert: {
          channels?: Json
          conditions?: Json | null
          created_at?: string
          created_by?: string | null
          days_threshold: number
          description?: string | null
          enabled?: boolean
          frequency_hours?: number | null
          id?: string
          name: string
          priority?: string
          target_roles?: Json
          type: string
          updated_at?: string
        }
        Update: {
          channels?: Json
          conditions?: Json | null
          created_at?: string
          created_by?: string | null
          days_threshold?: number
          description?: string | null
          enabled?: boolean
          frequency_hours?: number | null
          id?: string
          name?: string
          priority?: string
          target_roles?: Json
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      b2b_alert_digest: {
        Row: {
          cadence: string
          created_at: string | null
          enabled: boolean | null
          id: string
          schedule: Json | null
          scope: string
          updated_at: string | null
        }
        Insert: {
          cadence: string
          created_at?: string | null
          enabled?: boolean | null
          id?: string
          schedule?: Json | null
          scope: string
          updated_at?: string | null
        }
        Update: {
          cadence?: string
          created_at?: string | null
          enabled?: boolean | null
          id?: string
          schedule?: Json | null
          scope?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      b2b_alert_events: {
        Row: {
          created_at: string | null
          dedupe_key: string | null
          delivered: Json | null
          entity_id: string | null
          entity_type: string | null
          fired_at: string | null
          id: string
          resolved_at: string | null
          resolved_by: string | null
          rule_key: string
          severity: string | null
        }
        Insert: {
          created_at?: string | null
          dedupe_key?: string | null
          delivered?: Json | null
          entity_id?: string | null
          entity_type?: string | null
          fired_at?: string | null
          id?: string
          resolved_at?: string | null
          resolved_by?: string | null
          rule_key: string
          severity?: string | null
        }
        Update: {
          created_at?: string | null
          dedupe_key?: string | null
          delivered?: Json | null
          entity_id?: string | null
          entity_type?: string | null
          fired_at?: string | null
          id?: string
          resolved_at?: string | null
          resolved_by?: string | null
          rule_key?: string
          severity?: string | null
        }
        Relationships: []
      }
      b2b_alert_metrics: {
        Row: {
          created_at: string
          id: string
          metadata: Json | null
          metric_type: string
          notification_id: string
          value: number | null
        }
        Insert: {
          created_at?: string
          id?: string
          metadata?: Json | null
          metric_type: string
          notification_id: string
          value?: number | null
        }
        Update: {
          created_at?: string
          id?: string
          metadata?: Json | null
          metric_type?: string
          notification_id?: string
          value?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "b2b_alert_metrics_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: false
            referencedRelation: "b2b_notifications"
            referencedColumns: ["id"]
          },
        ]
      }
      b2b_alert_overrides: {
        Row: {
          channel_prefs: Json | null
          created_at: string | null
          digest_prefs: Json | null
          dnd: Json | null
          enabled: boolean | null
          id: string
          snooze_until: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          channel_prefs?: Json | null
          created_at?: string | null
          digest_prefs?: Json | null
          dnd?: Json | null
          enabled?: boolean | null
          id?: string
          snooze_until?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          channel_prefs?: Json | null
          created_at?: string | null
          digest_prefs?: Json | null
          dnd?: Json | null
          enabled?: boolean | null
          id?: string
          snooze_until?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      b2b_alert_rules: {
        Row: {
          created_at: string | null
          created_by: string | null
          enabled: boolean | null
          escalate_after_hours: number | null
          escalate_to: string | null
          id: string
          params: Json | null
          rule_key: string
          severity: string | null
          store_id: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          enabled?: boolean | null
          escalate_after_hours?: number | null
          escalate_to?: string | null
          id?: string
          params?: Json | null
          rule_key: string
          severity?: string | null
          store_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          enabled?: boolean | null
          escalate_after_hours?: number | null
          escalate_to?: string | null
          id?: string
          params?: Json | null
          rule_key?: string
          severity?: string | null
          store_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "b2b_alert_rules_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "lojas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "b2b_alert_rules_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais_global"
            referencedColumns: ["loja_id"]
          },
          {
            foreignKeyName: "b2b_alert_rules_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "mgm_stats_by_store"
            referencedColumns: ["loja_id"]
          },
        ]
      }
      b2b_alert_templates: {
        Row: {
          channel: string
          created_at: string | null
          id: string
          rule_key: string
          template_body: string
          template_subject: string | null
          updated_at: string | null
        }
        Insert: {
          channel: string
          created_at?: string | null
          id?: string
          rule_key: string
          template_body: string
          template_subject?: string | null
          updated_at?: string | null
        }
        Update: {
          channel?: string
          created_at?: string | null
          id?: string
          rule_key?: string
          template_body?: string
          template_subject?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      b2b_alertas: {
        Row: {
          created_at: string
          data_criacao: string
          data_resolucao: string | null
          id: string
          id_kam: string
          id_negocio: string | null
          mensagem_texto: string
          metadata: Json | null
          negocio_tipo: string | null
          resolvido_por: string | null
          severidade: string
          status: string
          sugestao_acao: string
          tipo: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          data_criacao?: string
          data_resolucao?: string | null
          id?: string
          id_kam: string
          id_negocio?: string | null
          mensagem_texto: string
          metadata?: Json | null
          negocio_tipo?: string | null
          resolvido_por?: string | null
          severidade?: string
          status?: string
          sugestao_acao: string
          tipo: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          data_criacao?: string
          data_resolucao?: string | null
          id?: string
          id_kam?: string
          id_negocio?: string | null
          mensagem_texto?: string
          metadata?: Json | null
          negocio_tipo?: string | null
          resolvido_por?: string | null
          severidade?: string
          status?: string
          sugestao_acao?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: []
      }
      b2b_alertas_expiracao: {
        Row: {
          contrato_id: string | null
          created_at: string | null
          data_alerta: string
          enviado: boolean | null
          id: string
        }
        Insert: {
          contrato_id?: string | null
          created_at?: string | null
          data_alerta: string
          enviado?: boolean | null
          id?: string
        }
        Update: {
          contrato_id?: string | null
          created_at?: string | null
          data_alerta?: string
          enviado?: boolean | null
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "b2b_alertas_expiracao_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "b2b_contratos"
            referencedColumns: ["id"]
          },
        ]
      }
      b2b_atividades: {
        Row: {
          created_at: string
          created_by: string | null
          descricao: string
          id: string
          id_kam: string
          id_parceiro: string
          tipo: Database["public"]["Enums"]["b2b_atividade_tipo"]
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          descricao: string
          id?: string
          id_kam: string
          id_parceiro: string
          tipo: Database["public"]["Enums"]["b2b_atividade_tipo"]
        }
        Update: {
          created_at?: string
          created_by?: string | null
          descricao?: string
          id?: string
          id_kam?: string
          id_parceiro?: string
          tipo?: Database["public"]["Enums"]["b2b_atividade_tipo"]
        }
        Relationships: [
          {
            foreignKeyName: "b2b_atividades_id_parceiro_fkey"
            columns: ["id_parceiro"]
            isOneToOne: false
            referencedRelation: "b2b_parceiros"
            referencedColumns: ["id"]
          },
        ]
      }
      b2b_contratos: {
        Row: {
          closed_at: string | null
          cma_kwh: number
          comissao_calculada: number
          contacto_email: string | null
          contacto_nome: string | null
          contacto_telefone: string | null
          created_at: string
          created_by: string | null
          data_ultimo_followup: string | null
          duracao_meses: number
          estado: string | null
          id: string
          id_comercial_original: string | null
          id_kam: string
          id_kam_substituto: string | null
          id_parceiro: string | null
          is_substituicao: boolean
          localizacao: string | null
          margem_k: number
          motivo_perda: string | null
          nome_empresa: string | null
          notas_pos_venda: string | null
          origem: Database["public"]["Enums"]["b2b_contrato_origem"]
          proximo_followup: string | null
          setor: string | null
          status_pos_venda: string | null
        }
        Insert: {
          closed_at?: string | null
          cma_kwh: number
          comissao_calculada: number
          contacto_email?: string | null
          contacto_nome?: string | null
          contacto_telefone?: string | null
          created_at?: string
          created_by?: string | null
          data_ultimo_followup?: string | null
          duracao_meses?: number
          estado?: string | null
          id?: string
          id_comercial_original?: string | null
          id_kam: string
          id_kam_substituto?: string | null
          id_parceiro?: string | null
          is_substituicao?: boolean
          localizacao?: string | null
          margem_k: number
          motivo_perda?: string | null
          nome_empresa?: string | null
          notas_pos_venda?: string | null
          origem: Database["public"]["Enums"]["b2b_contrato_origem"]
          proximo_followup?: string | null
          setor?: string | null
          status_pos_venda?: string | null
        }
        Update: {
          closed_at?: string | null
          cma_kwh?: number
          comissao_calculada?: number
          contacto_email?: string | null
          contacto_nome?: string | null
          contacto_telefone?: string | null
          created_at?: string
          created_by?: string | null
          data_ultimo_followup?: string | null
          duracao_meses?: number
          estado?: string | null
          id?: string
          id_comercial_original?: string | null
          id_kam?: string
          id_kam_substituto?: string | null
          id_parceiro?: string | null
          is_substituicao?: boolean
          localizacao?: string | null
          margem_k?: number
          motivo_perda?: string | null
          nome_empresa?: string | null
          notas_pos_venda?: string | null
          origem?: Database["public"]["Enums"]["b2b_contrato_origem"]
          proximo_followup?: string | null
          setor?: string | null
          status_pos_venda?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "b2b_contratos_id_parceiro_fkey"
            columns: ["id_parceiro"]
            isOneToOne: false
            referencedRelation: "b2b_parceiros"
            referencedColumns: ["id"]
          },
        ]
      }
      b2b_direct_deal_contacts: {
        Row: {
          contrato_id: string | null
          created_at: string | null
          email: string
          id: string
          is_principal: boolean | null
          nome: string
          telefone: string
          updated_at: string | null
        }
        Insert: {
          contrato_id?: string | null
          created_at?: string | null
          email: string
          id?: string
          is_principal?: boolean | null
          nome: string
          telefone: string
          updated_at?: string | null
        }
        Update: {
          contrato_id?: string | null
          created_at?: string | null
          email?: string
          id?: string
          is_principal?: boolean | null
          nome?: string
          telefone?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "b2b_direct_deal_contacts_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "b2b_contratos"
            referencedColumns: ["id"]
          },
        ]
      }
      b2b_followup_tasks: {
        Row: {
          contrato_id: string | null
          created_at: string | null
          descricao: string | null
          estado: string | null
          id: string
          prazo: string
          tipo: string | null
          titulo: string
          updated_at: string | null
        }
        Insert: {
          contrato_id?: string | null
          created_at?: string | null
          descricao?: string | null
          estado?: string | null
          id?: string
          prazo: string
          tipo?: string | null
          titulo: string
          updated_at?: string | null
        }
        Update: {
          contrato_id?: string | null
          created_at?: string | null
          descricao?: string | null
          estado?: string | null
          id?: string
          prazo?: string
          tipo?: string | null
          titulo?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "b2b_followup_tasks_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "b2b_contratos"
            referencedColumns: ["id"]
          },
        ]
      }
      b2b_k_margin_alerts: {
        Row: {
          alert_type: string
          comissao_calculada: number | null
          consumo_mensal_kwh: number | null
          created_at: string | null
          duracao_meses: number | null
          id: string
          k_margem: number
          kam_id: string
          simulation_id: string | null
          status: string | null
        }
        Insert: {
          alert_type: string
          comissao_calculada?: number | null
          consumo_mensal_kwh?: number | null
          created_at?: string | null
          duracao_meses?: number | null
          id?: string
          k_margem: number
          kam_id: string
          simulation_id?: string | null
          status?: string | null
        }
        Update: {
          alert_type?: string
          comissao_calculada?: number | null
          consumo_mensal_kwh?: number | null
          created_at?: string | null
          duracao_meses?: number | null
          id?: string
          k_margem?: number
          kam_id?: string
          simulation_id?: string | null
          status?: string | null
        }
        Relationships: []
      }
      b2b_kam_substitutions: {
        Row: {
          atividades_pausadas: number | null
          atividades_transferidas: number | null
          created_at: string | null
          created_by: string
          data_fim: string | null
          data_inicio: string
          id: string
          kam_destino: string | null
          kam_origem: string
          motivo: string
          status: string
          tipo: string
          updated_at: string | null
        }
        Insert: {
          atividades_pausadas?: number | null
          atividades_transferidas?: number | null
          created_at?: string | null
          created_by: string
          data_fim?: string | null
          data_inicio: string
          id?: string
          kam_destino?: string | null
          kam_origem: string
          motivo: string
          status?: string
          tipo: string
          updated_at?: string | null
        }
        Update: {
          atividades_pausadas?: number | null
          atividades_transferidas?: number | null
          created_at?: string | null
          created_by?: string
          data_fim?: string | null
          data_inicio?: string
          id?: string
          kam_destino?: string | null
          kam_origem?: string
          motivo?: string
          status?: string
          tipo?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "b2b_kam_substitutions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "b2b_kam_substitutions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais_global"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "b2b_kam_substitutions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "b2b_kam_substitutions_kam_destino_fkey"
            columns: ["kam_destino"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "b2b_kam_substitutions_kam_destino_fkey"
            columns: ["kam_destino"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais_global"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "b2b_kam_substitutions_kam_destino_fkey"
            columns: ["kam_destino"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "b2b_kam_substitutions_kam_origem_fkey"
            columns: ["kam_origem"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "b2b_kam_substitutions_kam_origem_fkey"
            columns: ["kam_origem"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais_global"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "b2b_kam_substitutions_kam_origem_fkey"
            columns: ["kam_origem"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      b2b_motivos_perda: {
        Row: {
          ativo: boolean | null
          categoria: string
          created_at: string | null
          descricao: string | null
          id: string
          motivo: string
        }
        Insert: {
          ativo?: boolean | null
          categoria: string
          created_at?: string | null
          descricao?: string | null
          id?: string
          motivo: string
        }
        Update: {
          ativo?: boolean | null
          categoria?: string
          created_at?: string | null
          descricao?: string | null
          id?: string
          motivo?: string
        }
        Relationships: []
      }
      b2b_notifications: {
        Row: {
          action_taken_at: string | null
          action_type: string | null
          channels: Json
          created_at: string
          email_sent_at: string | null
          email_status: string | null
          expires_at: string | null
          id: string
          message: string
          metadata: Json | null
          priority: string
          related_id: string | null
          related_type: string | null
          status: string
          telegram_sent_at: string | null
          telegram_status: string | null
          title: string
          type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          action_taken_at?: string | null
          action_type?: string | null
          channels?: Json
          created_at?: string
          email_sent_at?: string | null
          email_status?: string | null
          expires_at?: string | null
          id?: string
          message: string
          metadata?: Json | null
          priority?: string
          related_id?: string | null
          related_type?: string | null
          status?: string
          telegram_sent_at?: string | null
          telegram_status?: string | null
          title: string
          type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          action_taken_at?: string | null
          action_type?: string | null
          channels?: Json
          created_at?: string
          email_sent_at?: string | null
          email_status?: string | null
          expires_at?: string | null
          id?: string
          message?: string
          metadata?: Json | null
          priority?: string
          related_id?: string | null
          related_type?: string | null
          status?: string
          telegram_sent_at?: string | null
          telegram_status?: string | null
          title?: string
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      b2b_parameters: {
        Row: {
          alert_threshold_kwh: number
          alert_timings: Json
          id: number
          max_margin_partner: number
          min_cma_kwh: number
          min_margin_kam: number
          notification_channels: Json
          t_base_eur: number
          trigger_rules: Json
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          alert_threshold_kwh?: number
          alert_timings?: Json
          id?: number
          max_margin_partner?: number
          min_cma_kwh?: number
          min_margin_kam?: number
          notification_channels?: Json
          t_base_eur?: number
          trigger_rules?: Json
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          alert_threshold_kwh?: number
          alert_timings?: Json
          id?: number
          max_margin_partner?: number
          min_cma_kwh?: number
          min_margin_kam?: number
          notification_channels?: Json
          t_base_eur?: number
          trigger_rules?: Json
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: []
      }
      b2b_parametros_t: {
        Row: {
          ativo: boolean
          created_at: string
          created_by: string
          id: string
          versao: string
        }
        Insert: {
          ativo?: boolean
          created_at?: string
          created_by: string
          id?: string
          versao: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          created_by?: string
          id?: string
          versao?: string
        }
        Relationships: []
      }
      b2b_parametros_t_escaloes: {
        Row: {
          cma_max_kwh: number | null
          cma_min_kwh: number
          id: string
          ordem: number
          parametros_id: string
          t_valor_eur: number
        }
        Insert: {
          cma_max_kwh?: number | null
          cma_min_kwh?: number
          id?: string
          ordem: number
          parametros_id: string
          t_valor_eur: number
        }
        Update: {
          cma_max_kwh?: number | null
          cma_min_kwh?: number
          id?: string
          ordem?: number
          parametros_id?: string
          t_valor_eur?: number
        }
        Relationships: [
          {
            foreignKeyName: "b2b_parametros_t_escaloes_parametros_id_fkey"
            columns: ["parametros_id"]
            isOneToOne: false
            referencedRelation: "b2b_parametros_t"
            referencedColumns: ["id"]
          },
        ]
      }
      b2b_parceiros: {
        Row: {
          contacto_email: string | null
          contacto_nome: string | null
          contacto_principal: string | null
          contacto_telefone: string | null
          created_at: string
          created_by: string | null
          estado: string
          id: string
          id_kam: string
          localizacao: string | null
          motivo_perda: string | null
          nome: string
          owner_kam_id: string | null
          potencial_estimado: number | null
          potencial_estimado_kwh: number | null
          setor: string | null
        }
        Insert: {
          contacto_email?: string | null
          contacto_nome?: string | null
          contacto_principal?: string | null
          contacto_telefone?: string | null
          created_at?: string
          created_by?: string | null
          estado?: string
          id?: string
          id_kam: string
          localizacao?: string | null
          motivo_perda?: string | null
          nome: string
          owner_kam_id?: string | null
          potencial_estimado?: number | null
          potencial_estimado_kwh?: number | null
          setor?: string | null
        }
        Update: {
          contacto_email?: string | null
          contacto_nome?: string | null
          contacto_principal?: string | null
          contacto_telefone?: string | null
          created_at?: string
          created_by?: string | null
          estado?: string
          id?: string
          id_kam?: string
          localizacao?: string | null
          motivo_perda?: string | null
          nome?: string
          owner_kam_id?: string | null
          potencial_estimado?: number | null
          potencial_estimado_kwh?: number | null
          setor?: string | null
        }
        Relationships: []
      }
      b2b_parceiros_atribuicoes: {
        Row: {
          created_at: string
          created_by: string
          de_kam: string | null
          id: string
          motivo: string | null
          para_kam: string
          parceiro_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string
          de_kam?: string | null
          id?: string
          motivo?: string | null
          para_kam: string
          parceiro_id: string
        }
        Update: {
          created_at?: string
          created_by?: string
          de_kam?: string | null
          id?: string
          motivo?: string | null
          para_kam?: string
          parceiro_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "b2b_parceiros_atribuicoes_parceiro_id_fkey"
            columns: ["parceiro_id"]
            isOneToOne: false
            referencedRelation: "b2b_parceiros"
            referencedColumns: ["id"]
          },
        ]
      }
      b2b_parceiros_contactos: {
        Row: {
          created_at: string | null
          created_by: string | null
          email: string
          id: string
          is_principal: boolean | null
          nome: string
          parceiro_id: string | null
          telefone: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          email: string
          id?: string
          is_principal?: boolean | null
          nome: string
          parceiro_id?: string | null
          telefone: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          email?: string
          id?: string
          is_principal?: boolean | null
          nome?: string
          parceiro_id?: string | null
          telefone?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "b2b_parceiros_contactos_parceiro_id_fkey"
            columns: ["parceiro_id"]
            isOneToOne: false
            referencedRelation: "b2b_parceiros"
            referencedColumns: ["id"]
          },
        ]
      }
      b2b_performance_kam: {
        Row: {
          created_at: string | null
          id: string
          kam_id: string
          mes_ano: string
          taxa_conversao: number | null
          tempo_medio_pipeline: number | null
          total_contratos_diretos: number | null
          total_contratos_fechados: number | null
          total_parceiros: number | null
          updated_at: string | null
          volume_kwh_total: number | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          kam_id: string
          mes_ano: string
          taxa_conversao?: number | null
          tempo_medio_pipeline?: number | null
          total_contratos_diretos?: number | null
          total_contratos_fechados?: number | null
          total_parceiros?: number | null
          updated_at?: string | null
          volume_kwh_total?: number | null
        }
        Update: {
          created_at?: string | null
          id?: string
          kam_id?: string
          mes_ano?: string
          taxa_conversao?: number | null
          tempo_medio_pipeline?: number | null
          total_contratos_diretos?: number | null
          total_contratos_fechados?: number | null
          total_parceiros?: number | null
          updated_at?: string | null
          volume_kwh_total?: number | null
        }
        Relationships: []
      }
      b2b_portfolio_transfers: {
        Row: {
          created_at: string
          created_by: string
          de_kam: string
          id: string
          motivo: string | null
          para_kam: string
          total_contratos: number
          total_parceiros: number
        }
        Insert: {
          created_at?: string
          created_by?: string
          de_kam: string
          id?: string
          motivo?: string | null
          para_kam: string
          total_contratos: number
          total_parceiros: number
        }
        Update: {
          created_at?: string
          created_by?: string
          de_kam?: string
          id?: string
          motivo?: string | null
          para_kam?: string
          total_contratos?: number
          total_parceiros?: number
        }
        Relationships: []
      }
      b2b_recovery_alerts: {
        Row: {
          contrato_id: string | null
          created_at: string | null
          estado: string | null
          id: string
          motivo_perda: string | null
          prazo_recontacto: string | null
          updated_at: string | null
        }
        Insert: {
          contrato_id?: string | null
          created_at?: string | null
          estado?: string | null
          id?: string
          motivo_perda?: string | null
          prazo_recontacto?: string | null
          updated_at?: string | null
        }
        Update: {
          contrato_id?: string | null
          created_at?: string | null
          estado?: string | null
          id?: string
          motivo_perda?: string | null
          prazo_recontacto?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "b2b_recovery_alerts_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "b2b_contratos"
            referencedColumns: ["id"]
          },
        ]
      }
      b2b_service_calendar: {
        Row: {
          business_hours: Json | null
          created_at: string | null
          holidays: Json | null
          id: string
          quiet_hours: Json | null
          store_id: string | null
          timezone: string | null
          updated_at: string | null
        }
        Insert: {
          business_hours?: Json | null
          created_at?: string | null
          holidays?: Json | null
          id?: string
          quiet_hours?: Json | null
          store_id?: string | null
          timezone?: string | null
          updated_at?: string | null
        }
        Update: {
          business_hours?: Json | null
          created_at?: string | null
          holidays?: Json | null
          id?: string
          quiet_hours?: Json | null
          store_id?: string | null
          timezone?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "b2b_service_calendar_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "lojas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "b2b_service_calendar_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais_global"
            referencedColumns: ["loja_id"]
          },
          {
            foreignKeyName: "b2b_service_calendar_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "mgm_stats_by_store"
            referencedColumns: ["loja_id"]
          },
        ]
      }
      b2b_simulacoes: {
        Row: {
          cma_kwh: number
          consumo_mensal_kwh: number
          created_at: string
          created_by: string
          duracao_meses: number
          followup_activity_id: string | null
          id: string
          kam_id: string
          resultados: Json
          status: string | null
          t_parametros_id: string | null
          updated_at: string
          valores_k: number[]
        }
        Insert: {
          cma_kwh: number
          consumo_mensal_kwh: number
          created_at?: string
          created_by: string
          duracao_meses: number
          followup_activity_id?: string | null
          id?: string
          kam_id: string
          resultados: Json
          status?: string | null
          t_parametros_id?: string | null
          updated_at?: string
          valores_k: number[]
        }
        Update: {
          cma_kwh?: number
          consumo_mensal_kwh?: number
          created_at?: string
          created_by?: string
          duracao_meses?: number
          followup_activity_id?: string | null
          id?: string
          kam_id?: string
          resultados?: Json
          status?: string | null
          t_parametros_id?: string | null
          updated_at?: string
          valores_k?: number[]
        }
        Relationships: [
          {
            foreignKeyName: "b2b_simulacoes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "b2b_simulacoes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais_global"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "b2b_simulacoes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "b2b_simulacoes_followup_activity_id_fkey"
            columns: ["followup_activity_id"]
            isOneToOne: false
            referencedRelation: "b2b_activities"
            referencedColumns: ["id"]
          },
        ]
      }
      b2b_simulacoes_rascunho: {
        Row: {
          cenarios_testados: Json | null
          cma_kwh: number
          comissao_calculada: number
          consumo_mensal_kwh: number
          created_at: string | null
          distribuicao_comissao: Json | null
          duracao_meses: number
          id: string
          k_margem: number
          kam_id: string
          nome_cenario: string
          observacoes: string | null
          updated_at: string | null
        }
        Insert: {
          cenarios_testados?: Json | null
          cma_kwh: number
          comissao_calculada: number
          consumo_mensal_kwh: number
          created_at?: string | null
          distribuicao_comissao?: Json | null
          duracao_meses: number
          id?: string
          k_margem: number
          kam_id: string
          nome_cenario: string
          observacoes?: string | null
          updated_at?: string | null
        }
        Update: {
          cenarios_testados?: Json | null
          cma_kwh?: number
          comissao_calculada?: number
          consumo_mensal_kwh?: number
          created_at?: string | null
          distribuicao_comissao?: Json | null
          duracao_meses?: number
          id?: string
          k_margem?: number
          kam_id?: string
          nome_cenario?: string
          observacoes?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      b2b_strategy_params: {
        Row: {
          cma_minimo: number
          created_at: string | null
          faixas_comissao: Json | null
          governanca_alertas: Json | null
          id: string
          margem_max_parceiro: number
          margem_min_kam: number
          parcerias: Json | null
          t_base: number
          updated_at: string | null
          updated_by: string | null
          val_proposta_dias: number | null
        }
        Insert: {
          cma_minimo?: number
          created_at?: string | null
          faixas_comissao?: Json | null
          governanca_alertas?: Json | null
          id?: string
          margem_max_parceiro?: number
          margem_min_kam?: number
          parcerias?: Json | null
          t_base?: number
          updated_at?: string | null
          updated_by?: string | null
          val_proposta_dias?: number | null
        }
        Update: {
          cma_minimo?: number
          created_at?: string | null
          faixas_comissao?: Json | null
          governanca_alertas?: Json | null
          id?: string
          margem_max_parceiro?: number
          margem_min_kam?: number
          parcerias?: Json | null
          t_base?: number
          updated_at?: string | null
          updated_by?: string | null
          val_proposta_dias?: number | null
        }
        Relationships: []
      }
      b2b_strategy_params_history: {
        Row: {
          created_at: string | null
          id: string
          param_id: string | null
          parametro_alterado: string
          updated_by: string | null
          valor_anterior: string | null
          valor_novo: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          param_id?: string | null
          parametro_alterado: string
          updated_by?: string | null
          valor_anterior?: string | null
          valor_novo: string
        }
        Update: {
          created_at?: string | null
          id?: string
          param_id?: string | null
          parametro_alterado?: string
          updated_by?: string | null
          valor_anterior?: string | null
          valor_novo?: string
        }
        Relationships: [
          {
            foreignKeyName: "b2b_strategy_params_history_param_id_fkey"
            columns: ["param_id"]
            isOneToOne: false
            referencedRelation: "b2b_strategy_params"
            referencedColumns: ["id"]
          },
        ]
      }
      b2b_telegram_bots: {
        Row: {
          bot_name: string
          bot_token: string
          created_at: string | null
          enabled: boolean | null
          group_chat_id: string | null
          id: string
          store_id: string | null
          updated_at: string | null
        }
        Insert: {
          bot_name: string
          bot_token: string
          created_at?: string | null
          enabled?: boolean | null
          group_chat_id?: string | null
          id?: string
          store_id?: string | null
          updated_at?: string | null
        }
        Update: {
          bot_name?: string
          bot_token?: string
          created_at?: string | null
          enabled?: boolean | null
          group_chat_id?: string | null
          id?: string
          store_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "b2b_telegram_bots_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "lojas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "b2b_telegram_bots_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais_global"
            referencedColumns: ["loja_id"]
          },
          {
            foreignKeyName: "b2b_telegram_bots_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "mgm_stats_by_store"
            referencedColumns: ["loja_id"]
          },
        ]
      }
      b2c_tasks: {
        Row: {
          auto_generated: boolean | null
          comercial_id: string
          completed_at: string | null
          contacto_id: string
          created_at: string
          descricao: string
          id: string
          metadata: Json | null
          prazo: string
          resultado: string | null
          status: string
          tipo: string
          updated_at: string
        }
        Insert: {
          auto_generated?: boolean | null
          comercial_id: string
          completed_at?: string | null
          contacto_id: string
          created_at?: string
          descricao: string
          id?: string
          metadata?: Json | null
          prazo: string
          resultado?: string | null
          status?: string
          tipo: string
          updated_at?: string
        }
        Update: {
          auto_generated?: boolean | null
          comercial_id?: string
          completed_at?: string | null
          contacto_id?: string
          created_at?: string
          descricao?: string
          id?: string
          metadata?: Json | null
          prazo?: string
          resultado?: string | null
          status?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "b2c_tasks_comercial_id_fkey"
            columns: ["comercial_id"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "b2c_tasks_comercial_id_fkey"
            columns: ["comercial_id"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais_global"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "b2c_tasks_comercial_id_fkey"
            columns: ["comercial_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "b2c_tasks_contacto_id_fkey"
            columns: ["contacto_id"]
            isOneToOne: false
            referencedRelation: "rede_mgm"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_participation: {
        Row: {
          campaign_id: string
          contribution_count: number
          created_at: string
          estimated_reward_eur: number | null
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          campaign_id: string
          contribution_count?: number
          created_at?: string
          estimated_reward_eur?: number | null
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          campaign_id?: string
          contribution_count?: number
          created_at?: string
          estimated_reward_eur?: number | null
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      campaign_participations: {
        Row: {
          campaign_id: string
          contratos_contribuidos: number | null
          created_at: string | null
          id: string
          premio_estimado: number | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          campaign_id: string
          contratos_contribuidos?: number | null
          created_at?: string | null
          id?: string
          premio_estimado?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          campaign_id?: string
          contratos_contribuidos?: number | null
          created_at?: string | null
          id?: string
          premio_estimado?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      campaign_tiers: {
        Row: {
          campaign_id: string
          id: string
          reward_eur: number
          sort_index: number
          threshold: number
        }
        Insert: {
          campaign_id: string
          id?: string
          reward_eur: number
          sort_index?: number
          threshold: number
        }
        Update: {
          campaign_id?: string
          id?: string
          reward_eur?: number
          sort_index?: number
          threshold?: number
        }
        Relationships: []
      }
      campaigns: {
        Row: {
          ativo: boolean | null
          created_at: string | null
          data_fim: string
          data_inicio: string
          descricao: string
          id: string
          meta_total: number
          nome: string
          progresso_atual: number | null
          recompensa: string
          tipo: string
          updated_at: string | null
        }
        Insert: {
          ativo?: boolean | null
          created_at?: string | null
          data_fim: string
          data_inicio: string
          descricao: string
          id?: string
          meta_total: number
          nome: string
          progresso_atual?: number | null
          recompensa: string
          tipo?: string
          updated_at?: string | null
        }
        Update: {
          ativo?: boolean | null
          created_at?: string | null
          data_fim?: string
          data_inicio?: string
          descricao?: string
          id?: string
          meta_total?: number
          nome?: string
          progresso_atual?: number | null
          recompensa?: string
          tipo?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      campanhas: {
        Row: {
          ativa: boolean | null
          ativo: boolean | null
          created_at: string | null
          created_by: string | null
          criterio_vitoria: string | null
          data_fim: string
          data_inicio: string
          descricao: string | null
          id: string
          loja_id: string | null
          meta_valor: number
          metrica: string
          publico_alvo: string
          puzzle_pieces_reward: number | null
          recompensa_tipo: string
          recompensa_valor: number | null
          recompensas: Json | null
          regras_desbloqueio: Json | null
          target_roles: Json | null
          tipo: string | null
          titulo: string
          updated_at: string | null
        }
        Insert: {
          ativa?: boolean | null
          ativo?: boolean | null
          created_at?: string | null
          created_by?: string | null
          criterio_vitoria?: string | null
          data_fim: string
          data_inicio: string
          descricao?: string | null
          id?: string
          loja_id?: string | null
          meta_valor?: number
          metrica?: string
          publico_alvo?: string
          puzzle_pieces_reward?: number | null
          recompensa_tipo?: string
          recompensa_valor?: number | null
          recompensas?: Json | null
          regras_desbloqueio?: Json | null
          target_roles?: Json | null
          tipo?: string | null
          titulo: string
          updated_at?: string | null
        }
        Update: {
          ativa?: boolean | null
          ativo?: boolean | null
          created_at?: string | null
          created_by?: string | null
          criterio_vitoria?: string | null
          data_fim?: string
          data_inicio?: string
          descricao?: string | null
          id?: string
          loja_id?: string | null
          meta_valor?: number
          metrica?: string
          publico_alvo?: string
          puzzle_pieces_reward?: number | null
          recompensa_tipo?: string
          recompensa_valor?: number | null
          recompensas?: Json | null
          regras_desbloqueio?: Json | null
          target_roles?: Json | null
          tipo?: string | null
          titulo?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "campanhas_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "lojas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campanhas_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais_global"
            referencedColumns: ["loja_id"]
          },
          {
            foreignKeyName: "campanhas_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "mgm_stats_by_store"
            referencedColumns: ["loja_id"]
          },
        ]
      }
      campanhas_progresso: {
        Row: {
          campanha_id: string
          concluida: boolean | null
          created_at: string | null
          data_conclusao: string | null
          id: string
          progresso_atual: number | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          campanha_id: string
          concluida?: boolean | null
          created_at?: string | null
          data_conclusao?: string | null
          id?: string
          progresso_atual?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          campanha_id?: string
          concluida?: boolean | null
          created_at?: string | null
          data_conclusao?: string | null
          id?: string
          progresso_atual?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "campanhas_progresso_campanha_id_fkey"
            columns: ["campanha_id"]
            isOneToOne: false
            referencedRelation: "campanhas"
            referencedColumns: ["id"]
          },
        ]
      }
      clube_premium_extras: {
        Row: {
          ativo: boolean | null
          created_at: string | null
          descricao: string | null
          id: string
          metrica: string
          nome: string
          percentagem: number
          tipo: string
          updated_at: string | null
          valor_objetivo: number
        }
        Insert: {
          ativo?: boolean | null
          created_at?: string | null
          descricao?: string | null
          id?: string
          metrica: string
          nome: string
          percentagem: number
          tipo: string
          updated_at?: string | null
          valor_objetivo: number
        }
        Update: {
          ativo?: boolean | null
          created_at?: string | null
          descricao?: string | null
          id?: string
          metrica?: string
          nome?: string
          percentagem?: number
          tipo?: string
          updated_at?: string | null
          valor_objetivo?: number
        }
        Relationships: []
      }
      clube_premium_extras_alcancados: {
        Row: {
          data_alcance: string | null
          extra_id: string
          id: string
          mes_referencia: string
          user_id: string
          valor_alcancado: number
        }
        Insert: {
          data_alcance?: string | null
          extra_id: string
          id?: string
          mes_referencia: string
          user_id: string
          valor_alcancado: number
        }
        Update: {
          data_alcance?: string | null
          extra_id?: string
          id?: string
          mes_referencia?: string
          user_id?: string
          valor_alcancado?: number
        }
        Relationships: [
          {
            foreignKeyName: "clube_premium_extras_alcancados_extra_id_fkey"
            columns: ["extra_id"]
            isOneToOne: false
            referencedRelation: "clube_premium_extras"
            referencedColumns: ["id"]
          },
        ]
      }
      comissoes: {
        Row: {
          contratos_totais: number | null
          created_at: string | null
          id: string
          mes: string
          updated_at: string | null
          user_id: string
          valor_clube_premium_bruto: number | null
          valor_clube_premium_liquido: number | null
          valor_comissao: number | null
        }
        Insert: {
          contratos_totais?: number | null
          created_at?: string | null
          id?: string
          mes: string
          updated_at?: string | null
          user_id: string
          valor_clube_premium_bruto?: number | null
          valor_clube_premium_liquido?: number | null
          valor_comissao?: number | null
        }
        Update: {
          contratos_totais?: number | null
          created_at?: string | null
          id?: string
          mes?: string
          updated_at?: string | null
          user_id?: string
          valor_clube_premium_bruto?: number | null
          valor_clube_premium_liquido?: number | null
          valor_comissao?: number | null
        }
        Relationships: []
      }
      commission_settings: {
        Row: {
          active: boolean
          created_at: string
          created_by: string | null
          gate_comercial: number
          gate_kam: number
          id: string
          max_contracts: number | null
          min_contracts: number
          rate_eur: number
          tier_name: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          gate_comercial?: number
          gate_kam?: number
          id?: string
          max_contracts?: number | null
          min_contracts: number
          rate_eur: number
          tier_name: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          gate_comercial?: number
          gate_kam?: number
          id?: string
          max_contracts?: number | null
          min_contracts?: number
          rate_eur?: number
          tier_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      commission_tiers_current: {
        Row: {
          cap_inclusive: number
          gate_start: number | null
          id: string
          rate_eur: number
          role: Database["public"]["Enums"]["role_type"]
          tier_order: number
        }
        Insert: {
          cap_inclusive: number
          gate_start?: number | null
          id?: string
          rate_eur: number
          role: Database["public"]["Enums"]["role_type"]
          tier_order: number
        }
        Update: {
          cap_inclusive?: number
          gate_start?: number | null
          id?: string
          rate_eur?: number
          role?: Database["public"]["Enums"]["role_type"]
          tier_order?: number
        }
        Relationships: []
      }
      commission_tiers_kam: {
        Row: {
          created_at: string
          id: string
          max_contracts: number | null
          min_contracts: number
          rate_per_contract_eur: number
          tier_name: string
        }
        Insert: {
          created_at?: string
          id?: string
          max_contracts?: number | null
          min_contracts: number
          rate_per_contract_eur: number
          tier_name: string
        }
        Update: {
          created_at?: string
          id?: string
          max_contracts?: number | null
          min_contracts?: number
          rate_per_contract_eur?: number
          tier_name?: string
        }
        Relationships: []
      }
      configuracoes_sistema: {
        Row: {
          chave: string
          created_at: string | null
          descricao: string | null
          id: string
          updated_at: string | null
          valor: Json
        }
        Insert: {
          chave: string
          created_at?: string | null
          descricao?: string | null
          id?: string
          updated_at?: string | null
          valor: Json
        }
        Update: {
          chave?: string
          created_at?: string | null
          descricao?: string | null
          id?: string
          updated_at?: string | null
          valor?: Json
        }
        Relationships: []
      }
      conquistas: {
        Row: {
          created_at: string | null
          data: string | null
          descricao: string
          id: string
          pontos: number | null
          recompensa: string | null
          tipo: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          data?: string | null
          descricao: string
          id?: string
          pontos?: number | null
          recompensa?: string | null
          tipo?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          data?: string | null
          descricao?: string
          id?: string
          pontos?: number | null
          recompensa?: string | null
          tipo?: string | null
          user_id?: string
        }
        Relationships: []
      }
      contracts: {
        Row: {
          ano_referencia: number
          created_at: string | null
          data_assinatura: string
          id: string
          mes_referencia: number
          tipo: string
          user_id: string
          valor: number | null
        }
        Insert: {
          ano_referencia: number
          created_at?: string | null
          data_assinatura?: string
          id?: string
          mes_referencia: number
          tipo?: string
          user_id: string
          valor?: number | null
        }
        Update: {
          ano_referencia?: number
          created_at?: string | null
          data_assinatura?: string
          id?: string
          mes_referencia?: number
          tipo?: string
          user_id?: string
          valor?: number | null
        }
        Relationships: []
      }
      contratos: {
        Row: {
          created_at: string | null
          data_registo: string
          id: string
          origem: string
          quantidade: number
          tipo: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          data_registo?: string
          id?: string
          origem: string
          quantidade: number
          tipo: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          data_registo?: string
          id?: string
          origem?: string
          quantidade?: number
          tipo?: string
          user_id?: string
        }
        Relationships: []
      }
      contratos_diarios: {
        Row: {
          at: number | null
          at_direto: number | null
          at_mgm: number | null
          at_parceiro_contrato: number | null
          at_parceiro_social: number | null
          comercial_id: string
          created_at: string | null
          data_registo: string
          data_validacao: string | null
          energia: number | null
          energia_direto: number | null
          energia_mgm: number | null
          energia_parceiro_contrato: number | null
          energia_parceiro_social: number | null
          estado: string | null
          gas: number | null
          gas_direto: number | null
          gas_mgm: number | null
          gas_parceiro_contrato: number | null
          gas_parceiro_social: number | null
          id: string
          modulos_solares: number | null
          observacoes: string | null
          origem: string | null
          origem_contacto_mgm_id: string | null
          pessoas_atendidas: number | null
          solares: number | null
          solares_direto: number | null
          solares_mgm: number | null
          solares_parceiro_contrato: number | null
          solares_parceiro_social: number | null
          updated_at: string | null
          validado_por: string | null
        }
        Insert: {
          at?: number | null
          at_direto?: number | null
          at_mgm?: number | null
          at_parceiro_contrato?: number | null
          at_parceiro_social?: number | null
          comercial_id: string
          created_at?: string | null
          data_registo?: string
          data_validacao?: string | null
          energia?: number | null
          energia_direto?: number | null
          energia_mgm?: number | null
          energia_parceiro_contrato?: number | null
          energia_parceiro_social?: number | null
          estado?: string | null
          gas?: number | null
          gas_direto?: number | null
          gas_mgm?: number | null
          gas_parceiro_contrato?: number | null
          gas_parceiro_social?: number | null
          id?: string
          modulos_solares?: number | null
          observacoes?: string | null
          origem?: string | null
          origem_contacto_mgm_id?: string | null
          pessoas_atendidas?: number | null
          solares?: number | null
          solares_direto?: number | null
          solares_mgm?: number | null
          solares_parceiro_contrato?: number | null
          solares_parceiro_social?: number | null
          updated_at?: string | null
          validado_por?: string | null
        }
        Update: {
          at?: number | null
          at_direto?: number | null
          at_mgm?: number | null
          at_parceiro_contrato?: number | null
          at_parceiro_social?: number | null
          comercial_id?: string
          created_at?: string | null
          data_registo?: string
          data_validacao?: string | null
          energia?: number | null
          energia_direto?: number | null
          energia_mgm?: number | null
          energia_parceiro_contrato?: number | null
          energia_parceiro_social?: number | null
          estado?: string | null
          gas?: number | null
          gas_direto?: number | null
          gas_mgm?: number | null
          gas_parceiro_contrato?: number | null
          gas_parceiro_social?: number | null
          id?: string
          modulos_solares?: number | null
          observacoes?: string | null
          origem?: string | null
          origem_contacto_mgm_id?: string | null
          pessoas_atendidas?: number | null
          solares?: number | null
          solares_direto?: number | null
          solares_mgm?: number | null
          solares_parceiro_contrato?: number | null
          solares_parceiro_social?: number | null
          updated_at?: string | null
          validado_por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contratos_diarios_origem_contacto_mgm_id_fkey"
            columns: ["origem_contacto_mgm_id"]
            isOneToOne: false
            referencedRelation: "rede_mgm"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_production: {
        Row: {
          b2b_deals: number
          b2b_meetings: number
          b2b_proposals: number
          b2c_at: number
          b2c_contracts: number
          b2c_solar_contracts: number
          b2c_solar_modules: number
          created_at: string | null
          day: string
          id: string
          people_served: number
          updated_at: string | null
          user_id: string
        }
        Insert: {
          b2b_deals?: number
          b2b_meetings?: number
          b2b_proposals?: number
          b2c_at?: number
          b2c_contracts?: number
          b2c_solar_contracts?: number
          b2c_solar_modules?: number
          created_at?: string | null
          day: string
          id?: string
          people_served?: number
          updated_at?: string | null
          user_id: string
        }
        Update: {
          b2b_deals?: number
          b2b_meetings?: number
          b2b_proposals?: number
          b2c_at?: number
          b2c_contracts?: number
          b2c_solar_contracts?: number
          b2c_solar_modules?: number
          created_at?: string | null
          day?: string
          id?: string
          people_served?: number
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_production_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "daily_production_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais_global"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "daily_production_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      direction_alert_configs: {
        Row: {
          ativo: boolean | null
          comparacao: string
          created_at: string | null
          created_by: string | null
          id: string
          nome: string
          notificar_email: boolean | null
          notificar_inapp: boolean | null
          parametro: string
          tipo: string
          updated_at: string | null
          valor_limite: number
        }
        Insert: {
          ativo?: boolean | null
          comparacao: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          nome: string
          notificar_email?: boolean | null
          notificar_inapp?: boolean | null
          parametro: string
          tipo: string
          updated_at?: string | null
          valor_limite: number
        }
        Update: {
          ativo?: boolean | null
          comparacao?: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          nome?: string
          notificar_email?: boolean | null
          notificar_inapp?: boolean | null
          parametro?: string
          tipo?: string
          updated_at?: string | null
          valor_limite?: number
        }
        Relationships: [
          {
            foreignKeyName: "direction_alert_configs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      gamification_history: {
        Row: {
          changed_at: string | null
          changed_by: string | null
          created_at: string | null
          field: string
          id: string
          new_value: string | null
          old_value: string | null
        }
        Insert: {
          changed_at?: string | null
          changed_by?: string | null
          created_at?: string | null
          field: string
          id?: string
          new_value?: string | null
          old_value?: string | null
        }
        Update: {
          changed_at?: string | null
          changed_by?: string | null
          created_at?: string | null
          field?: string
          id?: string
          new_value?: string | null
          old_value?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gamification_history_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      gamification_levels: {
        Row: {
          color: string | null
          created_at: string | null
          id: string
          level_name: string
          level_order: number
          max_points: number | null
          min_points: number
          updated_at: string | null
        }
        Insert: {
          color?: string | null
          created_at?: string | null
          id?: string
          level_name: string
          level_order: number
          max_points?: number | null
          min_points: number
          updated_at?: string | null
        }
        Update: {
          color?: string | null
          created_at?: string | null
          id?: string
          level_name?: string
          level_order?: number
          max_points?: number | null
          min_points?: number
          updated_at?: string | null
        }
        Relationships: []
      }
      gamification_log: {
        Row: {
          activity_id: string | null
          activity_type: string | null
          created_at: string | null
          id: string
          metadata: Json | null
          points: number
          reason: string
          user_id: string
        }
        Insert: {
          activity_id?: string | null
          activity_type?: string | null
          created_at?: string | null
          id?: string
          metadata?: Json | null
          points: number
          reason: string
          user_id: string
        }
        Update: {
          activity_id?: string | null
          activity_type?: string | null
          created_at?: string | null
          id?: string
          metadata?: Json | null
          points?: number
          reason?: string
          user_id?: string
        }
        Relationships: []
      }
      gamification_parameters: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string
          parameter_key: string
          parameter_value: Json
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          parameter_key: string
          parameter_value: Json
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          parameter_key?: string
          parameter_value?: Json
          updated_at?: string | null
        }
        Relationships: []
      }
      ia_sugestoes_b2b: {
        Row: {
          created_at: string
          data_acao: string | null
          data_criacao: string
          expires_at: string | null
          id: string
          id_kam: string
          id_negocio: string | null
          metadata: Json | null
          negocio_tipo: string | null
          prioridade: string
          status: string
          sugestao_dados: Json | null
          sugestao_texto: string
          tipo: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          data_acao?: string | null
          data_criacao?: string
          expires_at?: string | null
          id?: string
          id_kam: string
          id_negocio?: string | null
          metadata?: Json | null
          negocio_tipo?: string | null
          prioridade?: string
          status?: string
          sugestao_dados?: Json | null
          sugestao_texto: string
          tipo: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          data_acao?: string | null
          data_criacao?: string
          expires_at?: string | null
          id?: string
          id_kam?: string
          id_negocio?: string | null
          metadata?: Json | null
          negocio_tipo?: string | null
          prioridade?: string
          status?: string
          sugestao_dados?: Json | null
          sugestao_texto?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ia_sugestoes_b2b_id_kam_fkey"
            columns: ["id_kam"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "ia_sugestoes_b2b_id_kam_fkey"
            columns: ["id_kam"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais_global"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "ia_sugestoes_b2b_id_kam_fkey"
            columns: ["id_kam"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      lojas: {
        Row: {
          contacto: string | null
          created_at: string
          estado: string
          id: string
          localizacao: string
          meta_mensal: number | null
          nome: string
          producao_atual: number | null
          updated_at: string
        }
        Insert: {
          contacto?: string | null
          created_at?: string
          estado?: string
          id?: string
          localizacao: string
          meta_mensal?: number | null
          nome: string
          producao_atual?: number | null
          updated_at?: string
        }
        Update: {
          contacto?: string | null
          created_at?: string
          estado?: string
          id?: string
          localizacao?: string
          meta_mensal?: number | null
          nome?: string
          producao_atual?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      lojas_colaboradores: {
        Row: {
          colaborador_id: string
          created_at: string
          data_fim: string | null
          data_inicio: string
          id: string
          loja_id: string
          role: string
        }
        Insert: {
          colaborador_id: string
          created_at?: string
          data_fim?: string | null
          data_inicio?: string
          id?: string
          loja_id: string
          role: string
        }
        Update: {
          colaborador_id?: string
          created_at?: string
          data_fim?: string | null
          data_inicio?: string
          id?: string
          loja_id?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "lojas_colaboradores_colaborador_id_fkey"
            columns: ["colaborador_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lojas_colaboradores_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "lojas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lojas_colaboradores_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais_global"
            referencedColumns: ["loja_id"]
          },
          {
            foreignKeyName: "lojas_colaboradores_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "mgm_stats_by_store"
            referencedColumns: ["loja_id"]
          },
        ]
      }
      mgm_parametros: {
        Row: {
          ativo: boolean
          contactos_convertidos_por_peca: number
          created_at: string
          created_by: string | null
          dias_inatividade_reativacao: number
          id: string
          num_contactos_expansao: number
          prazo_contacto_inicial_horas: number
          prazo_expansao_rede_horas: number
          prazo_follow_up_perda_horas: number
          prazo_reativacao_horas: number
          tarefas_concluidas_por_progresso: number
          updated_at: string
        }
        Insert: {
          ativo?: boolean
          contactos_convertidos_por_peca?: number
          created_at?: string
          created_by?: string | null
          dias_inatividade_reativacao?: number
          id?: string
          num_contactos_expansao?: number
          prazo_contacto_inicial_horas?: number
          prazo_expansao_rede_horas?: number
          prazo_follow_up_perda_horas?: number
          prazo_reativacao_horas?: number
          tarefas_concluidas_por_progresso?: number
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          contactos_convertidos_por_peca?: number
          created_at?: string
          created_by?: string | null
          dias_inatividade_reativacao?: number
          id?: string
          num_contactos_expansao?: number
          prazo_contacto_inicial_horas?: number
          prazo_expansao_rede_horas?: number
          prazo_follow_up_perda_horas?: number
          prazo_reativacao_horas?: number
          tarefas_concluidas_por_progresso?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "mgm_parametros_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "mgm_parametros_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais_global"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "mgm_parametros_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      mission_events: {
        Row: {
          assignment_id: string
          created_at: string | null
          created_by: string | null
          event_type: string
          id: string
          payload: Json
        }
        Insert: {
          assignment_id: string
          created_at?: string | null
          created_by?: string | null
          event_type: string
          id?: string
          payload: Json
        }
        Update: {
          assignment_id?: string
          created_at?: string | null
          created_by?: string | null
          event_type?: string
          id?: string
          payload?: Json
        }
        Relationships: [
          {
            foreignKeyName: "mission_events_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "mission_events_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais_global"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "mission_events_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      mission_history: {
        Row: {
          completed_at: string
          created_at: string
          id: string
          mission_id: string
          mission_title: string
          mission_type: string
          reward_eur: number
          reward_points: number
          segment: string
          user_id: string
        }
        Insert: {
          completed_at?: string
          created_at?: string
          id?: string
          mission_id: string
          mission_title: string
          mission_type: string
          reward_eur: number
          reward_points: number
          segment: string
          user_id: string
        }
        Update: {
          completed_at?: string
          created_at?: string
          id?: string
          mission_id?: string
          mission_title?: string
          mission_type?: string
          reward_eur?: number
          reward_points?: number
          segment?: string
          user_id?: string
        }
        Relationships: []
      }
      missions: {
        Row: {
          ativo: boolean | null
          created_at: string | null
          descricao: string
          id: string
          objetivo: number
          pontos: number | null
          progresso: number | null
          recompensa: string
          role_especifico: string | null
          tipo: string
          titulo: string
          updated_at: string | null
        }
        Insert: {
          ativo?: boolean | null
          created_at?: string | null
          descricao: string
          id?: string
          objetivo: number
          pontos?: number | null
          progresso?: number | null
          recompensa: string
          role_especifico?: string | null
          tipo: string
          titulo: string
          updated_at?: string | null
        }
        Update: {
          ativo?: boolean | null
          created_at?: string | null
          descricao?: string
          id?: string
          objetivo?: number
          pontos?: number | null
          progresso?: number | null
          recompensa?: string
          role_especifico?: string | null
          tipo?: string
          titulo?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      missoes: {
        Row: {
          created_at: string
          data_limite: string | null
          descricao: string | null
          estado: string
          id: string
          loja_id: string | null
          pontos: number | null
          prioridade: string
          tipo: string
          titulo: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          data_limite?: string | null
          descricao?: string | null
          estado?: string
          id?: string
          loja_id?: string | null
          pontos?: number | null
          prioridade?: string
          tipo?: string
          titulo: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          data_limite?: string | null
          descricao?: string | null
          estado?: string
          id?: string
          loja_id?: string | null
          pontos?: number | null
          prioridade?: string
          tipo?: string
          titulo?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "missoes_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "lojas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "missoes_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais_global"
            referencedColumns: ["loja_id"]
          },
          {
            foreignKeyName: "missoes_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "mgm_stats_by_store"
            referencedColumns: ["loja_id"]
          },
        ]
      }
      missoes_estrategicas: {
        Row: {
          ativa: boolean | null
          ativo: boolean | null
          created_at: string | null
          created_by: string | null
          data_fim: string | null
          data_inicio: string | null
          descricao: string | null
          fake: boolean | null
          id: string
          loja_id: string | null
          meta_tipo: string
          meta_valor: number
          metrica: string
          publico_alvo: string
          recompensa_descricao: string | null
          recompensa_tipo: string
          recompensa_valor: number | null
          target_roles: Json | null
          tipo: string
          titulo: string
          updated_at: string | null
        }
        Insert: {
          ativa?: boolean | null
          ativo?: boolean | null
          created_at?: string | null
          created_by?: string | null
          data_fim?: string | null
          data_inicio?: string | null
          descricao?: string | null
          fake?: boolean | null
          id?: string
          loja_id?: string | null
          meta_tipo: string
          meta_valor: number
          metrica?: string
          publico_alvo?: string
          recompensa_descricao?: string | null
          recompensa_tipo: string
          recompensa_valor?: number | null
          target_roles?: Json | null
          tipo?: string
          titulo: string
          updated_at?: string | null
        }
        Update: {
          ativa?: boolean | null
          ativo?: boolean | null
          created_at?: string | null
          created_by?: string | null
          data_fim?: string | null
          data_inicio?: string | null
          descricao?: string | null
          fake?: boolean | null
          id?: string
          loja_id?: string | null
          meta_tipo?: string
          meta_valor?: number
          metrica?: string
          publico_alvo?: string
          recompensa_descricao?: string | null
          recompensa_tipo?: string
          recompensa_valor?: number | null
          target_roles?: Json | null
          tipo?: string
          titulo?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "missoes_estrategicas_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "lojas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "missoes_estrategicas_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais_global"
            referencedColumns: ["loja_id"]
          },
          {
            foreignKeyName: "missoes_estrategicas_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "mgm_stats_by_store"
            referencedColumns: ["loja_id"]
          },
        ]
      }
      missoes_progresso: {
        Row: {
          concluida: boolean | null
          created_at: string | null
          data_conclusao: string | null
          id: string
          missao_id: string | null
          progresso_atual: number | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          concluida?: boolean | null
          created_at?: string | null
          data_conclusao?: string | null
          id?: string
          missao_id?: string | null
          progresso_atual?: number | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          concluida?: boolean | null
          created_at?: string | null
          data_conclusao?: string | null
          id?: string
          missao_id?: string | null
          progresso_atual?: number | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "missoes_progresso_missao_id_fkey"
            columns: ["missao_id"]
            isOneToOne: false
            referencedRelation: "missoes_estrategicas"
            referencedColumns: ["id"]
          },
        ]
      }
      missoes_visiveis: {
        Row: {
          atribuida_em: string | null
          id: string
          missao_id: string | null
          user_id: string | null
        }
        Insert: {
          atribuida_em?: string | null
          id?: string
          missao_id?: string | null
          user_id?: string | null
        }
        Update: {
          atribuida_em?: string | null
          id?: string
          missao_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "missoes_visiveis_missao_id_fkey"
            columns: ["missao_id"]
            isOneToOne: false
            referencedRelation: "missoes_estrategicas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "missoes_visiveis_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "missoes_visiveis_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais_global"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "missoes_visiveis_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      modelo_partilha_config: {
        Row: {
          created_at: string | null
          criterios_extras: Json | null
          id: string
          percentagem_base: number | null
          percentagem_maxima: number | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          criterios_extras?: Json | null
          id?: string
          percentagem_base?: number | null
          percentagem_maxima?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          criterios_extras?: Json | null
          id?: string
          percentagem_base?: number | null
          percentagem_maxima?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      modelo_partilha_usuarios: {
        Row: {
          ativo: boolean | null
          created_at: string | null
          extras_acumulados: Json | null
          id: string
          percentagem_atual: number | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          ativo?: boolean | null
          created_at?: string | null
          extras_acumulados?: Json | null
          id?: string
          percentagem_atual?: number | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          ativo?: boolean | null
          created_at?: string | null
          extras_acumulados?: Json | null
          id?: string
          percentagem_atual?: number | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      notifications: {
        Row: {
          channel: string
          created_at: string | null
          id: string
          message: string
          meta: Json | null
          scope: string
          title: string | null
          user_id: string | null
        }
        Insert: {
          channel: string
          created_at?: string | null
          id?: string
          message: string
          meta?: Json | null
          scope: string
          title?: string | null
          user_id?: string | null
        }
        Update: {
          channel?: string
          created_at?: string | null
          id?: string
          message?: string
          meta?: Json | null
          scope?: string
          title?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais_global"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      origem_contratos: {
        Row: {
          contacto_mgm_id: string | null
          contrato_diario_id: string
          created_at: string | null
          detalhes: string | null
          id: string
          tipo_origem: string
        }
        Insert: {
          contacto_mgm_id?: string | null
          contrato_diario_id: string
          created_at?: string | null
          detalhes?: string | null
          id?: string
          tipo_origem: string
        }
        Update: {
          contacto_mgm_id?: string | null
          contrato_diario_id?: string
          created_at?: string | null
          detalhes?: string | null
          id?: string
          tipo_origem?: string
        }
        Relationships: [
          {
            foreignKeyName: "origem_contratos_contacto_mgm_id_fkey"
            columns: ["contacto_mgm_id"]
            isOneToOne: false
            referencedRelation: "rede_mgm"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "origem_contratos_contrato_diario_id_fkey"
            columns: ["contrato_diario_id"]
            isOneToOne: false
            referencedRelation: "contratos_diarios"
            referencedColumns: ["id"]
          },
        ]
      }
      parametros_b2b: {
        Row: {
          ativo: boolean
          created_at: string
          escalao1: number
          escalao2: number
          escalao3: number
          id: string
          partilha_parceiro: number
          pontos_puzzle_por_contrato: number
          t_base: number
        }
        Insert: {
          ativo?: boolean
          created_at?: string
          escalao1: number
          escalao2: number
          escalao3: number
          id?: string
          partilha_parceiro: number
          pontos_puzzle_por_contrato: number
          t_base: number
        }
        Update: {
          ativo?: boolean
          created_at?: string
          escalao1?: number
          escalao2?: number
          escalao3?: number
          id?: string
          partilha_parceiro?: number
          pontos_puzzle_por_contrato?: number
          t_base?: number
        }
        Relationships: []
      }
      parametros_direcao: {
        Row: {
          alterado_por: string | null
          data_alteracao: string | null
          id: string
          nome_parametro: string
          valor: number
        }
        Insert: {
          alterado_por?: string | null
          data_alteracao?: string | null
          id?: string
          nome_parametro: string
          valor: number
        }
        Update: {
          alterado_por?: string | null
          data_alteracao?: string | null
          id?: string
          nome_parametro?: string
          valor?: number
        }
        Relationships: []
      }
      parametros_historico: {
        Row: {
          alterado_por: string | null
          data_alteracao: string | null
          id: string
          nome_parametro: string
          parametro_id: string | null
          valor_antigo: number | null
          valor_novo: number
        }
        Insert: {
          alterado_por?: string | null
          data_alteracao?: string | null
          id?: string
          nome_parametro: string
          parametro_id?: string | null
          valor_antigo?: number | null
          valor_novo: number
        }
        Update: {
          alterado_por?: string | null
          data_alteracao?: string | null
          id?: string
          nome_parametro?: string
          parametro_id?: string | null
          valor_antigo?: number | null
          valor_novo?: number
        }
        Relationships: [
          {
            foreignKeyName: "parametros_historico_parametro_id_fkey"
            columns: ["parametro_id"]
            isOneToOne: false
            referencedRelation: "parametros_direcao"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          clube_premium: boolean
          created_at: string
          email: string
          estado: string | null
          id: string
          nome: string | null
          notifications_enabled: boolean | null
          role: string
          store_id: string | null
          telegram_chat_id: string | null
          telegram_username: string | null
          ultimo_login: string | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          clube_premium?: boolean
          created_at?: string
          email: string
          estado?: string | null
          id?: string
          nome?: string | null
          notifications_enabled?: boolean | null
          role: string
          store_id?: string | null
          telegram_chat_id?: string | null
          telegram_username?: string | null
          ultimo_login?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          clube_premium?: boolean
          created_at?: string
          email?: string
          estado?: string | null
          id?: string
          nome?: string | null
          notifications_enabled?: boolean | null
          role?: string
          store_id?: string | null
          telegram_chat_id?: string | null
          telegram_username?: string | null
          ultimo_login?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "lojas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais_global"
            referencedColumns: ["loja_id"]
          },
          {
            foreignKeyName: "profiles_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "mgm_stats_by_store"
            referencedColumns: ["loja_id"]
          },
        ]
      }
      puzzle: {
        Row: {
          ativo: boolean | null
          created_at: string | null
          id: string
          imagem_final: string | null
          nome: string
          periodo_fim: string
          periodo_inicio: string
          total_pecas: number
          updated_at: string | null
        }
        Insert: {
          ativo?: boolean | null
          created_at?: string | null
          id?: string
          imagem_final?: string | null
          nome: string
          periodo_fim: string
          periodo_inicio: string
          total_pecas: number
          updated_at?: string | null
        }
        Update: {
          ativo?: boolean | null
          created_at?: string | null
          id?: string
          imagem_final?: string | null
          nome?: string
          periodo_fim?: string
          periodo_inicio?: string
          total_pecas?: number
          updated_at?: string | null
        }
        Relationships: []
      }
      puzzle_progress: {
        Row: {
          created_at: string | null
          id: string
          pecas_desbloqueadas: number | null
          puzzle_id: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          pecas_desbloqueadas?: number | null
          puzzle_id: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          pecas_desbloqueadas?: number | null
          puzzle_id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "puzzle_progress_puzzle_id_fkey"
            columns: ["puzzle_id"]
            isOneToOne: false
            referencedRelation: "puzzle"
            referencedColumns: ["id"]
          },
        ]
      }
      puzzles: {
        Row: {
          ativo: boolean
          created_at: string | null
          created_by: string | null
          id: string
          imagem_final_url: string | null
          nome: string
          num_pecas: number
          pecas_especiais: Json | null
          periodo_fim: string
          periodo_inicio: string
          updated_at: string | null
        }
        Insert: {
          ativo?: boolean
          created_at?: string | null
          created_by?: string | null
          id?: string
          imagem_final_url?: string | null
          nome: string
          num_pecas?: number
          pecas_especiais?: Json | null
          periodo_fim: string
          periodo_inicio: string
          updated_at?: string | null
        }
        Update: {
          ativo?: boolean
          created_at?: string | null
          created_by?: string | null
          id?: string
          imagem_final_url?: string | null
          nome?: string
          num_pecas?: number
          pecas_especiais?: Json | null
          periodo_fim?: string
          periodo_inicio?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      rede_mgm: {
        Row: {
          comercial_id: string
          contrato_gerado_id: string | null
          created_at: string | null
          data_contacto: string | null
          data_conversao: string | null
          data_validacao: string | null
          email: string | null
          estado: string | null
          id: string
          motivo_perda: string | null
          motivo_rejeicao: string | null
          nivel_hierarquia: number | null
          nome: string
          observacoes: string | null
          origem: string
          origem_comercial_id: string | null
          pai_contacto_id: string | null
          role_origin: Database["public"]["Enums"]["mgm_role_origin"]
          telefone: string
          updated_at: string | null
          validacao_estado: string | null
          validado_por: string | null
        }
        Insert: {
          comercial_id: string
          contrato_gerado_id?: string | null
          created_at?: string | null
          data_contacto?: string | null
          data_conversao?: string | null
          data_validacao?: string | null
          email?: string | null
          estado?: string | null
          id?: string
          motivo_perda?: string | null
          motivo_rejeicao?: string | null
          nivel_hierarquia?: number | null
          nome: string
          observacoes?: string | null
          origem?: string
          origem_comercial_id?: string | null
          pai_contacto_id?: string | null
          role_origin?: Database["public"]["Enums"]["mgm_role_origin"]
          telefone: string
          updated_at?: string | null
          validacao_estado?: string | null
          validado_por?: string | null
        }
        Update: {
          comercial_id?: string
          contrato_gerado_id?: string | null
          created_at?: string | null
          data_contacto?: string | null
          data_conversao?: string | null
          data_validacao?: string | null
          email?: string | null
          estado?: string | null
          id?: string
          motivo_perda?: string | null
          motivo_rejeicao?: string | null
          nivel_hierarquia?: number | null
          nome?: string
          observacoes?: string | null
          origem?: string
          origem_comercial_id?: string | null
          pai_contacto_id?: string | null
          role_origin?: Database["public"]["Enums"]["mgm_role_origin"]
          telefone?: string
          updated_at?: string | null
          validacao_estado?: string | null
          validado_por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rede_mgm_pai_contacto_id_fkey"
            columns: ["pai_contacto_id"]
            isOneToOne: false
            referencedRelation: "rede_mgm"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rede_mgm_validado_por_fkey"
            columns: ["validado_por"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "rede_mgm_validado_por_fkey"
            columns: ["validado_por"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais_global"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "rede_mgm_validado_por_fkey"
            columns: ["validado_por"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      rede_mgm_contacts: {
        Row: {
          created_at: string
          data_criacao: string
          email: string | null
          estado: Database["public"]["Enums"]["contact_estado"]
          id: string
          nivel: number
          nome: string
          observacoes: string | null
          parent_contact_id: string | null
          telefone: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          data_criacao?: string
          email?: string | null
          estado?: Database["public"]["Enums"]["contact_estado"]
          id?: string
          nivel?: number
          nome: string
          observacoes?: string | null
          parent_contact_id?: string | null
          telefone: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          data_criacao?: string
          email?: string | null
          estado?: Database["public"]["Enums"]["contact_estado"]
          id?: string
          nivel?: number
          nome?: string
          observacoes?: string | null
          parent_contact_id?: string | null
          telefone?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rede_mgm_contacts_parent_contact_id_fkey"
            columns: ["parent_contact_id"]
            isOneToOne: false
            referencedRelation: "rede_mgm_ativos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rede_mgm_contacts_parent_contact_id_fkey"
            columns: ["parent_contact_id"]
            isOneToOne: false
            referencedRelation: "rede_mgm_contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rede_mgm_contacts_parent_contact_id_fkey"
            columns: ["parent_contact_id"]
            isOneToOne: false
            referencedRelation: "rede_mgm_pendentes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rede_mgm_contacts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      registos_diarios: {
        Row: {
          aprovado_por: string | null
          contacto_mgm_id: string | null
          contratos_energia: number
          contratos_gas: number
          contratos_solares: number
          created_at: string
          data_aprovacao: string | null
          data_registo: string
          estado: string | null
          id: string
          loja_nome: string | null
          num_at: number
          num_modulos_solares: number
          observacoes: string | null
          origem: string | null
          origem_direto: number
          origem_mgm: number
          origem_parceiro_contrato: number
          origem_parceiro_social: number
          pessoas_atendidas: number
          referenciador_id: string | null
          status: string
          substituicao_ativa: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          aprovado_por?: string | null
          contacto_mgm_id?: string | null
          contratos_energia?: number
          contratos_gas?: number
          contratos_solares?: number
          created_at?: string
          data_aprovacao?: string | null
          data_registo?: string
          estado?: string | null
          id?: string
          loja_nome?: string | null
          num_at?: number
          num_modulos_solares?: number
          observacoes?: string | null
          origem?: string | null
          origem_direto?: number
          origem_mgm?: number
          origem_parceiro_contrato?: number
          origem_parceiro_social?: number
          pessoas_atendidas?: number
          referenciador_id?: string | null
          status?: string
          substituicao_ativa?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          aprovado_por?: string | null
          contacto_mgm_id?: string | null
          contratos_energia?: number
          contratos_gas?: number
          contratos_solares?: number
          created_at?: string
          data_aprovacao?: string | null
          data_registo?: string
          estado?: string | null
          id?: string
          loja_nome?: string | null
          num_at?: number
          num_modulos_solares?: number
          observacoes?: string | null
          origem?: string | null
          origem_direto?: number
          origem_mgm?: number
          origem_parceiro_contrato?: number
          origem_parceiro_social?: number
          pessoas_atendidas?: number
          referenciador_id?: string | null
          status?: string
          substituicao_ativa?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "registos_diarios_contacto_mgm_id_fkey"
            columns: ["contacto_mgm_id"]
            isOneToOne: false
            referencedRelation: "rede_mgm"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registos_diarios_referenciador_id_fkey"
            columns: ["referenciador_id"]
            isOneToOne: false
            referencedRelation: "rede_mgm"
            referencedColumns: ["id"]
          },
        ]
      }
      registos_historico: {
        Row: {
          created_at: string | null
          dados_json: Json
          data_registo: string | null
          entidade_id: string | null
          id: string
          role: string
          tipo_registo: string
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          dados_json: Json
          data_registo?: string | null
          entidade_id?: string | null
          id?: string
          role: string
          tipo_registo: string
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          dados_json?: Json
          data_registo?: string | null
          entidade_id?: string | null
          id?: string
          role?: string
          tipo_registo?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "registos_historico_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      regras_alertas: {
        Row: {
          ativo: boolean | null
          atualizado_em: string | null
          condicao: string
          criado_em: string | null
          criado_por: string | null
          descricao: string | null
          funcao_metrica: string
          id: string
          nivel_visibilidade: string
          parametros: Json | null
          periodo: string | null
          prioridade: string
          tipo: string
          titulo: string
          valor: number
        }
        Insert: {
          ativo?: boolean | null
          atualizado_em?: string | null
          condicao: string
          criado_em?: string | null
          criado_por?: string | null
          descricao?: string | null
          funcao_metrica: string
          id?: string
          nivel_visibilidade: string
          parametros?: Json | null
          periodo?: string | null
          prioridade?: string
          tipo: string
          titulo: string
          valor: number
        }
        Update: {
          ativo?: boolean | null
          atualizado_em?: string | null
          condicao?: string
          criado_em?: string | null
          criado_por?: string | null
          descricao?: string | null
          funcao_metrica?: string
          id?: string
          nivel_visibilidade?: string
          parametros?: Json | null
          periodo?: string | null
          prioridade?: string
          tipo?: string
          titulo?: string
          valor?: number
        }
        Relationships: []
      }
      relatorios_mensais: {
        Row: {
          created_at: string | null
          file_url_excel: string | null
          file_url_pdf: string | null
          generated_by: string | null
          id: string
          loja_id: string | null
          metadata: Json | null
          periodo: string
          recipients: Json | null
          sent_at: string | null
          tipo: string
        }
        Insert: {
          created_at?: string | null
          file_url_excel?: string | null
          file_url_pdf?: string | null
          generated_by?: string | null
          id?: string
          loja_id?: string | null
          metadata?: Json | null
          periodo: string
          recipients?: Json | null
          sent_at?: string | null
          tipo: string
        }
        Update: {
          created_at?: string | null
          file_url_excel?: string | null
          file_url_pdf?: string | null
          generated_by?: string | null
          id?: string
          loja_id?: string | null
          metadata?: Json | null
          periodo?: string
          recipients?: Json | null
          sent_at?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "relatorios_mensais_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "lojas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "relatorios_mensais_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais_global"
            referencedColumns: ["loja_id"]
          },
          {
            foreignKeyName: "relatorios_mensais_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "mgm_stats_by_store"
            referencedColumns: ["loja_id"]
          },
        ]
      }
      share_model_kam: {
        Row: {
          base_percentage: number
          created_at: string
          id: string
          margin_tier1_eur: number
          margin_tier1_max: number
          margin_tier2_eur: number
          max_percentage: number
          threshold_start: number
        }
        Insert: {
          base_percentage?: number
          created_at?: string
          id?: string
          margin_tier1_eur?: number
          margin_tier1_max?: number
          margin_tier2_eur?: number
          max_percentage?: number
          threshold_start?: number
        }
        Update: {
          base_percentage?: number
          created_at?: string
          id?: string
          margin_tier1_eur?: number
          margin_tier1_max?: number
          margin_tier2_eur?: number
          max_percentage?: number
          threshold_start?: number
        }
        Relationships: []
      }
      share_settings: {
        Row: {
          base_percent: number
          id: boolean
          margin_rate_1_eur: number
          margin_rate_2_eur: number
          margin_threshold_1: number
          margin_threshold_2: number
          max_percent: number
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          base_percent?: number
          id?: boolean
          margin_rate_1_eur?: number
          margin_rate_2_eur?: number
          margin_threshold_1?: number
          margin_threshold_2?: number
          max_percent?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          base_percent?: number
          id?: boolean
          margin_rate_1_eur?: number
          margin_rate_2_eur?: number
          margin_threshold_1?: number
          margin_threshold_2?: number
          max_percent?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      substituicoes: {
        Row: {
          ativo: boolean | null
          created_at: string | null
          id: string
          id_ausencia: string
          id_substituto: string
          updated_at: string | null
        }
        Insert: {
          ativo?: boolean | null
          created_at?: string | null
          id?: string
          id_ausencia: string
          id_substituto: string
          updated_at?: string | null
        }
        Update: {
          ativo?: boolean | null
          created_at?: string | null
          id?: string
          id_ausencia?: string
          id_substituto?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "substituicoes_id_ausencia_fkey"
            columns: ["id_ausencia"]
            isOneToOne: false
            referencedRelation: "ausencias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "substituicoes_id_substituto_fkey"
            columns: ["id_substituto"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tarefas_comerciais: {
        Row: {
          comercial_id: string
          completed_at: string | null
          contacto_mgm_id: string | null
          created_at: string | null
          descricao: string | null
          estado: string | null
          id: string
          prazo: string
          tipo: string
          titulo: string
        }
        Insert: {
          comercial_id: string
          completed_at?: string | null
          contacto_mgm_id?: string | null
          created_at?: string | null
          descricao?: string | null
          estado?: string | null
          id?: string
          prazo: string
          tipo: string
          titulo: string
        }
        Update: {
          comercial_id?: string
          completed_at?: string | null
          contacto_mgm_id?: string | null
          created_at?: string | null
          descricao?: string | null
          estado?: string | null
          id?: string
          prazo?: string
          tipo?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "tarefas_comerciais_contacto_mgm_id_fkey"
            columns: ["contacto_mgm_id"]
            isOneToOne: false
            referencedRelation: "rede_mgm"
            referencedColumns: ["id"]
          },
        ]
      }
      transferencias_mgm: {
        Row: {
          comercial_destino: string
          comercial_origem: string
          contactos_transferidos: number | null
          created_at: string
          id: string
          metadata: Json | null
          motivo: string | null
          tarefas_transferidas: number | null
          tipo: string
          transferido_por: string
        }
        Insert: {
          comercial_destino: string
          comercial_origem: string
          contactos_transferidos?: number | null
          created_at?: string
          id?: string
          metadata?: Json | null
          motivo?: string | null
          tarefas_transferidas?: number | null
          tipo: string
          transferido_por: string
        }
        Update: {
          comercial_destino?: string
          comercial_origem?: string
          contactos_transferidos?: number | null
          created_at?: string
          id?: string
          metadata?: Json | null
          motivo?: string | null
          tarefas_transferidas?: number | null
          tipo?: string
          transferido_por?: string
        }
        Relationships: []
      }
      user_gamification_stats: {
        Row: {
          activities_completed: number | null
          best_streak: number | null
          current_rank: number | null
          current_streak: number | null
          id: string
          last_activity_completed: string | null
          puzzle_pieces_unlocked: number | null
          total_points: number | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          activities_completed?: number | null
          best_streak?: number | null
          current_rank?: number | null
          current_streak?: number | null
          id?: string
          last_activity_completed?: string | null
          puzzle_pieces_unlocked?: number | null
          total_points?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          activities_completed?: number | null
          best_streak?: number | null
          current_rank?: number | null
          current_streak?: number | null
          id?: string
          last_activity_completed?: string | null
          puzzle_pieces_unlocked?: number | null
          total_points?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_share_status: {
        Row: {
          extra_percent: number
          notes: string | null
          unlocked: boolean
          unlocked_at: string | null
          unlocked_by: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          extra_percent?: number
          notes?: string | null
          unlocked?: boolean
          unlocked_at?: string | null
          unlocked_by?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          extra_percent?: number
          notes?: string | null
          unlocked?: boolean
          unlocked_at?: string | null
          unlocked_by?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      b2c_task_analytics: {
        Row: {
          comercial_id: string | null
          tarefas_concluidas: number | null
          tarefas_falhadas: number | null
          tarefas_pendentes: number | null
          tarefas_vencidas: number | null
          taxa_conclusao: number | null
        }
        Relationships: [
          {
            foreignKeyName: "b2c_tasks_comercial_id_fkey"
            columns: ["comercial_id"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "b2c_tasks_comercial_id_fkey"
            columns: ["comercial_id"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais_global"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "b2c_tasks_comercial_id_fkey"
            columns: ["comercial_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      mgm_evolucao_temporal: {
        Row: {
          comerciais_ativos: number | null
          convertidos: number | null
          loja_id: string | null
          mes: string | null
          novos_contactos: number | null
          semana: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lojas_colaboradores_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "lojas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lojas_colaboradores_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais_global"
            referencedColumns: ["loja_id"]
          },
          {
            foreignKeyName: "lojas_colaboradores_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "mgm_stats_by_store"
            referencedColumns: ["loja_id"]
          },
        ]
      }
      mgm_ranking_comerciais: {
        Row: {
          contactos_mes_atual: number | null
          convertidos: number | null
          loja_id: string | null
          nome: string | null
          ramificacoes: number | null
          tarefas_concluidas: number | null
          taxa_conversao: number | null
          total_contactos: number | null
          ultimo_contacto_adicionado: string | null
          user_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lojas_colaboradores_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "lojas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lojas_colaboradores_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "mgm_ranking_comerciais_global"
            referencedColumns: ["loja_id"]
          },
          {
            foreignKeyName: "lojas_colaboradores_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "mgm_stats_by_store"
            referencedColumns: ["loja_id"]
          },
        ]
      }
      mgm_ranking_comerciais_global: {
        Row: {
          contactos_mes_atual: number | null
          convertidos: number | null
          loja_id: string | null
          loja_nome: string | null
          nome: string | null
          ramificacoes: number | null
          tarefas_concluidas: number | null
          taxa_conversao: number | null
          total_contactos: number | null
          ultimo_contacto_adicionado: string | null
          user_id: string | null
        }
        Relationships: []
      }
      mgm_stats_by_store: {
        Row: {
          conversoes_ultimos_30_dias: number | null
          convertidos: number | null
          em_contacto: number | null
          loja_id: string | null
          loja_nome: string | null
          nao_contactados: number | null
          novos_ultimos_7_dias: number | null
          pendentes_validacao: number | null
          perdidos: number | null
          redes_inativas: number | null
          rejeitados: number | null
          tarefas_expiradas: number | null
          tarefas_pendentes: number | null
          taxa_conversao: number | null
          total_contactos: number | null
        }
        Relationships: []
      }
      mgm_stats_by_user: {
        Row: {
          comercial_id: string | null
          convertidos: number | null
          em_contacto: number | null
          nao_contactados: number | null
          origem_contrato: number | null
          origem_direto: number | null
          origem_mgm: number | null
          origem_social: number | null
          perdidos: number | null
          raizes: number | null
          tarefas_concluidas: number | null
          tarefas_expiradas: number | null
          tarefas_pendentes: number | null
          taxa_conversao: number | null
          total_contactos: number | null
          ultimo_contacto_adicionado: string | null
        }
        Relationships: []
      }
      mgm_stats_global: {
        Row: {
          convertidos_global: number | null
          dias_medio_conversao: number | null
          lojas_ativas: number | null
          novos_ultimos_30_dias: number | null
          origem_contrato: number | null
          origem_direto: number | null
          origem_mgm: number | null
          origem_social: number | null
          pendentes_validacao_global: number | null
          redes_mortas: number | null
          taxa_conversao_global: number | null
          total_contactos_global: number | null
        }
        Relationships: []
      }
      panorama_estrategico: {
        Row: {
          contratos_anterior: number | null
          contratos_total: number | null
          crescimento_percent: number | null
          mes_atual: string | null
        }
        Relationships: []
      }
      producao_mensal: {
        Row: {
          at_total: number | null
          classificacao: string | null
          contratos_total: number | null
          loja_nome: string | null
          mes: string | null
          origem_contrato: number | null
          origem_direto: number | null
          origem_mgm: number | null
          origem_social: number | null
          user_id: string | null
        }
        Relationships: []
      }
      ranking_mensal: {
        Row: {
          classificacao: string | null
          contratos_total: number | null
          loja_nome: string | null
          mes: string | null
          rank_global: number | null
          rank_loja: number | null
          user_id: string | null
        }
        Relationships: []
      }
      rede_mgm_ativos: {
        Row: {
          created_at: string | null
          data_criacao: string | null
          email: string | null
          estado: Database["public"]["Enums"]["contact_estado"] | null
          id: string | null
          nivel: number | null
          nome: string | null
          observacoes: string | null
          parent_contact_id: string | null
          telefone: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          data_criacao?: string | null
          email?: string | null
          estado?: Database["public"]["Enums"]["contact_estado"] | null
          id?: string | null
          nivel?: number | null
          nome?: string | null
          observacoes?: string | null
          parent_contact_id?: string | null
          telefone?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          data_criacao?: string | null
          email?: string | null
          estado?: Database["public"]["Enums"]["contact_estado"] | null
          id?: string | null
          nivel?: number | null
          nome?: string | null
          observacoes?: string | null
          parent_contact_id?: string | null
          telefone?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rede_mgm_contacts_parent_contact_id_fkey"
            columns: ["parent_contact_id"]
            isOneToOne: false
            referencedRelation: "rede_mgm_ativos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rede_mgm_contacts_parent_contact_id_fkey"
            columns: ["parent_contact_id"]
            isOneToOne: false
            referencedRelation: "rede_mgm_contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rede_mgm_contacts_parent_contact_id_fkey"
            columns: ["parent_contact_id"]
            isOneToOne: false
            referencedRelation: "rede_mgm_pendentes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rede_mgm_contacts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      rede_mgm_pendentes: {
        Row: {
          created_at: string | null
          data_criacao: string | null
          email: string | null
          estado: Database["public"]["Enums"]["contact_estado"] | null
          id: string | null
          nivel: number | null
          nome: string | null
          observacoes: string | null
          parent_contact_id: string | null
          telefone: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          data_criacao?: string | null
          email?: string | null
          estado?: Database["public"]["Enums"]["contact_estado"] | null
          id?: string | null
          nivel?: number | null
          nome?: string | null
          observacoes?: string | null
          parent_contact_id?: string | null
          telefone?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          data_criacao?: string | null
          email?: string | null
          estado?: Database["public"]["Enums"]["contact_estado"] | null
          id?: string | null
          nivel?: number | null
          nome?: string | null
          observacoes?: string | null
          parent_contact_id?: string | null
          telefone?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rede_mgm_contacts_parent_contact_id_fkey"
            columns: ["parent_contact_id"]
            isOneToOne: false
            referencedRelation: "rede_mgm_ativos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rede_mgm_contacts_parent_contact_id_fkey"
            columns: ["parent_contact_id"]
            isOneToOne: false
            referencedRelation: "rede_mgm_contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rede_mgm_contacts_parent_contact_id_fkey"
            columns: ["parent_contact_id"]
            isOneToOne: false
            referencedRelation: "rede_mgm_pendentes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rede_mgm_contacts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      rede_mgm_stats: {
        Row: {
          comercial_id: string | null
          convertidos: number | null
          em_contacto: number | null
          nao_contactados: number | null
          origem_contrato: number | null
          origem_mgm: number | null
          origem_social: number | null
          raizes: number | null
          sem_interesse: number | null
          total_contactos: number | null
          ultimo_contacto_adicionado: string | null
        }
        Relationships: []
      }
      view_registos_comercial: {
        Row: {
          comercial_id: string | null
          comercial_nome: string | null
          dias_registados: number | null
          media_diaria: number | null
          mes: string | null
          origem_direto: number | null
          origem_mgm: number | null
          origem_parceiro_contrato: number | null
          origem_parceiro_social: number | null
          total_at: number | null
          total_contratos: number | null
          total_energia: number | null
          total_gas: number | null
          total_solares: number | null
        }
        Relationships: []
      }
      view_registos_coord: {
        Row: {
          loja_nome: string | null
          media_diaria_loja: number | null
          mes: string | null
          registos_aprovados: number | null
          registos_pendentes: number | null
          registos_rejeitados: number | null
          total_contratos: number | null
          total_registos: number | null
        }
        Relationships: []
      }
      view_registos_direcao: {
        Row: {
          comerciais_ativos: number | null
          crescimento_percentual: number | null
          media_diaria_global: number | null
          mes: string | null
          mes_anterior: number | null
          total_at: number | null
          total_contratos: number | null
          total_energia: number | null
          total_gas: number | null
          total_solares: number | null
        }
        Relationships: []
      }
      view_registos_kam: {
        Row: {
          contratos_mgm: number | null
          contratos_proprios: number | null
          contratos_substituicao: number | null
          dias_registados: number | null
          kam_id: string | null
          kam_nome: string | null
          media_diaria: number | null
          mes: string | null
          total_contratos: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      alertas_gerados_count_ativos: {
        Args: { p_user: string }
        Returns: number
      }
      alertas_gerados_detalhes_por_titulo: {
        Args: { p_loja: string; p_titulo: string }
        Returns: {
          criado_em: string | null
          estado: string | null
          id: string
          loja_id: string | null
          mensagem: string | null
          nivel_visibilidade: string
          prioridade: string
          regra_id: string | null
          resolvido_em: string | null
          resolvido_por: string | null
          tipo: string
          titulo: string
          utilizador_destino: string | null
        }[]
      }
      alertas_gerados_lista_agregada_loja: {
        Args: { p_loja: string }
        Returns: {
          exemplo: string
          prioridade: string
          titulo: string
          total: number
        }[]
      }
      alertas_gerados_lista_user: {
        Args: { p_tipo?: string; p_user: string }
        Returns: {
          criado_em: string | null
          estado: string | null
          id: string
          loja_id: string | null
          mensagem: string | null
          nivel_visibilidade: string
          prioridade: string
          regra_id: string | null
          resolvido_em: string | null
          resolvido_por: string | null
          tipo: string
          titulo: string
          utilizador_destino: string | null
        }[]
      }
      alertas_gerados_resolver_por_titulo: {
        Args: { p_loja: string; p_resolvido_por: string; p_titulo: string }
        Returns: number
      }
      alertas_gerados_resumo_coordenacao: {
        Args: { p_loja: string }
        Returns: {
          alertas_equipa: number
          colaboradores_alerta: number
          tarefas_vencidas: number
        }[]
      }
      alertas_gerados_resumo_user: {
        Args: { p_user: string }
        Returns: {
          a_vencer: number
          pendentes: number
          vencidas: number
        }[]
      }
      alerts_globais: {
        Args: Record<PropertyKey, never>
        Returns: {
          alta: number
          ativos: number
          escalados: number
          resolvidos: number
        }[]
      }
      alerts_lista_agregada_loja: {
        Args: { p_loja: string }
        Returns: {
          exemplo: string
          id: string
          prioridade: Database["public"]["Enums"]["alert_prioridade"]
          titulo: string
          total: number
        }[]
      }
      alerts_lista_user: {
        Args:
          | {
              p_tipo: Database["public"]["Enums"]["alert_tipo"]
              p_user: string
            }
          | { p_tipo: string; p_user: string }
        Returns: {
          assigned_team_id: string | null
          assigned_user_id: string | null
          created_at: string | null
          created_by: string | null
          descricao: string | null
          due_at: string | null
          entidade: string | null
          entidade_id: string | null
          estado: Database["public"]["Enums"]["alert_estado"] | null
          id: string
          link_deep: string | null
          loja_id: string | null
          nivel: Database["public"]["Enums"]["alert_nivel"]
          origem_regra_id: string | null
          prioridade: Database["public"]["Enums"]["alert_prioridade"] | null
          read_at: string | null
          tipo: Database["public"]["Enums"]["alert_tipo"]
          titulo: string
          updated_at: string | null
        }[]
      }
      alerts_resumo_loja: {
        Args: { p_loja: string }
        Returns: {
          altas: number
          criticos: number
          medias: number
          total: number
        }[]
      }
      alerts_resumo_user: {
        Args: { p_user: string }
        Returns: {
          para_hoje: number
          pendentes: number
          total: number
          vencidas: number
        }[]
      }
      alerts_unread_count: {
        Args: { p_user: string }
        Returns: number
      }
      app_role: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      atribuir_substituicao: {
        Args: { p_ausencia_id: string; p_substituto_id: string }
        Returns: Json
      }
      atualizar_progresso_campanha: {
        Args: { p_campanha_id: string; p_progresso: number; p_user_id: string }
        Returns: undefined
      }
      atualizar_progresso_missao: {
        Args: { p_missao_id: string; p_progresso: number; p_user_id: string }
        Returns: undefined
      }
      b2b_atividade_add: {
        Args: {
          descricao_input: string
          id_kam_input: string
          id_parceiro_input: string
          tipo_input: string
        }
        Returns: Json
      }
      b2b_contrato_create: {
        Args: {
          cma_kwh_input: number
          duracao_meses_input: number
          id_comercial_original_input?: string
          id_kam_input: string
          id_kam_substituto_input?: string
          id_parceiro_input?: string
          is_substituicao_input?: boolean
          margem_k_input: number
          origem_input: string
        }
        Returns: Json
      }
      b2b_parceiro_reassign: {
        Args: { p_motivo: string; p_novo_kam: string; p_parceiro: string }
        Returns: undefined
      }
      b2b_parceiro_reassign_enhanced: {
        Args: { p_motivo: string; p_novo_kam: string; p_parceiro: string }
        Returns: Json
      }
      b2b_pct_comissao_para: {
        Args: { data_ref: string; kam: string }
        Returns: number
      }
      b2b_pct_partilha_parceiro: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      b2b_pontos_por_contrato: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      b2b_simulacao: {
        Args: { fim: string; inicio: string; kam: string }
        Returns: {
          c_base: number
          cma_kwh: number
          comissao_total_eur: number
          consumo_mensal_kwh: number
          contrato_id: string
          data: string
          duracao_meses: number
          k_margem: number
          nome_empresa: string
          origem: Database["public"]["Enums"]["b2b_contrato_origem"]
          p_base: number
          parceiro: string
          t_aplicado: number
          tipo_contrato: string
        }[]
      }
      b2b_simular: {
        Args: {
          cma_kwh_input: number
          duracao_meses_input: number
          margem_k_input: number
        }
        Returns: Json
      }
      b2b_t_por_cma: {
        Args: { cma_kwh_in: number }
        Returns: number
      }
      b2b_t_versao_ativa: {
        Args: Record<PropertyKey, never>
        Returns: {
          ativo: boolean
          created_at: string
          created_by: string
          id: string
          versao: string
        }
      }
      b2b_transfer_direct_deals: {
        Args: { p_de_kam: string; p_motivo?: string; p_para_kam: string }
        Returns: Json
      }
      b2b_transfer_portfolio: {
        Args: { p_de_kam: string; p_motivo?: string; p_para_kam: string }
        Returns: string
      }
      b2b_transfer_portfolio_enhanced: {
        Args: { p_de_kam: string; p_motivo?: string; p_para_kam: string }
        Returns: Json
      }
      calc_comercial_commission_cumulative: {
        Args: { p_num_contracts: number }
        Returns: number
      }
      calc_commission_tiered: {
        Args: { p_contracts: number; p_min_gate?: number }
        Returns: number
      }
      calc_current_commission: {
        Args: { p_month: number; p_user: string; p_year: number }
        Returns: number
      }
      calc_kam_commission: {
        Args: { p_month: number; p_user: string; p_year: number }
        Returns: number
      }
      calc_kam_commission_cumulative: {
        Args: { p_num_contracts: number }
        Returns: number
      }
      calc_kam_commission_v2: {
        Args: { p_month: number; p_user: string; p_year: number }
        Returns: {
          contracts: number
          rate_eur: number
          tier_name: string
          total_eur: number
        }[]
      }
      calc_kam_share_payout: {
        Args: { p_month: number; p_user: string; p_year: number }
        Returns: number
      }
      calc_kam_share_v2: {
        Args: { p_month: number; p_user: string; p_year: number }
        Returns: {
          contracts: number
          eligible: boolean
          margin_eur: number
          payout_eur: number
          share_pct: number
        }[]
      }
      calc_share_margin: {
        Args: { p_contracts: number }
        Returns: number
      }
      calc_share_payout: {
        Args: { p_contracts: number; p_user_id: string }
        Returns: number
      }
      calcular_clube_premium_bruto: {
        Args: { contratos: number }
        Returns: number
      }
      calcular_clube_premium_liquido: {
        Args: { contratos: number; extras?: boolean }
        Returns: number
      }
      calcular_comissao_comercial: {
        Args: { contratos: number }
        Returns: number
      }
      calcular_comissao_kam: {
        Args: { contratos: number }
        Returns: number
      }
      calcular_rankings_comerciais: {
        Args: Record<PropertyKey, never>
        Returns: {
          loja_nome: string
          media_diaria: number
          nome: string
          ranking_global: number
          ranking_loja: number
          role: string
          total_contratos: number
          total_energia: number
          total_gas: number
          total_solares: number
          user_id: string
        }[]
      }
      calculate_activity_points: {
        Args: { activity_type_param: string }
        Returns: number
      }
      calculate_kam_performance: {
        Args: { p_kam_id: string; p_month?: string }
        Returns: undefined
      }
      campanha_leaderboard: {
        Args: { p_campanha_id: string }
        Returns: {
          concluida: boolean
          posicao: number
          progresso: number
          user_id: string
          user_name: string
        }[]
      }
      campanhas_ativas: {
        Args: { p_user_id: string }
        Returns: {
          concluida: boolean
          criterio_vitoria: string
          data_fim: string
          data_inicio: string
          descricao: string
          id: string
          meta_valor: number
          progresso: number
          tipo: string
          titulo: string
        }[]
      }
      check_email_pre_approved: {
        Args: { email_to_check: string }
        Returns: Json
      }
      check_partner_exists: {
        Args: { contacto_email: string; nome_empresa: string }
        Returns: boolean
      }
      create_b2b_alert: {
        Args: {
          p_id_kam: string
          p_id_negocio?: string
          p_mensagem: string
          p_metadata?: Json
          p_negocio_tipo?: string
          p_severidade?: string
          p_sugestao: string
          p_tipo: string
        }
        Returns: string
      }
      create_b2b_simulation: {
        Args: {
          p_consumo_mensal_kwh: number
          p_duracao_meses: number
          p_valores_k: number[]
        }
        Returns: Json
      }
      create_kam_substitution: {
        Args: {
          data_fim_param?: string
          data_inicio_param: string
          kam_destino_id?: string
          kam_origem_id: string
          motivo_param: string
          tipo_param: string
        }
        Returns: string
      }
      create_mgm_task: {
        Args: {
          p_contacto_id: string
          p_descricao: string
          p_prazo_horas: number
          p_tipo: string
        }
        Returns: string
      }
      create_reactivation_tasks: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      create_transfer_notification: {
        Args: {
          source_kam_id: string
          target_kam_id: string
          total_contracts?: number
          total_partners?: number
          transfer_type?: string
        }
        Returns: string
      }
      current_role: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["role_type"]
      }
      current_role_app: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      delete_loja: {
        Args: { loja_id: string }
        Returns: undefined
      }
      effective_share_percent: {
        Args: { p_user_id: string }
        Returns: number
      }
      finalize_kam_substitution: {
        Args: { substitution_id_param: string }
        Returns: Json
      }
      fn_calcular_previsao_mensal: {
        Args: { p_user_id: string }
        Returns: {
          dias_registados: number
          dias_restantes: number
          media_diaria: number
          previsao_contratos: number
          ritmo: string
        }[]
      }
      fn_ranking: {
        Args: { p_nivel?: string; p_user_id: string }
        Returns: {
          percentil: number
          posicao: number
          total_posicoes: number
        }[]
      }
      fn_threshold_feedback: {
        Args: { p_user_id: string }
        Returns: {
          contratos_atuais: number
          mensagem: string
          percentual_102: number
          percentual_63: number
          status_threshold: string
        }[]
      }
      generate_followup_from_simulation: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      get_activity_stats_by_kam: {
        Args: Record<PropertyKey, never>
        Returns: {
          completion_rate: number
          due_soon_activities: number
          kam_id: string
          kam_name: string
          overdue_activities: number
          pending_activities: number
          total_activities: number
        }[]
      }
      get_activity_transfer_stats: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_followup_stats: {
        Args: { p_end_date?: string; p_start_date?: string }
        Returns: {
          completed_followups: number
          completion_rate: number
          overdue_followups: number
          pending_followups: number
          pos_venda_activities: number
          recuperacao_activities: number
          total_auto_activities: number
        }[]
      }
      get_kam_followup_performance: {
        Args: Record<PropertyKey, never>
        Returns: {
          completed_activities: number
          completion_rate: number
          kam_id: string
          kam_name: string
          overdue_activities: number
          total_auto_activities: number
        }[]
      }
      get_simulation_followup_stats: {
        Args: { kam_id_param?: string }
        Returns: Json
      }
      get_user_puzzle_status: {
        Args: { p_user_id: string }
        Returns: Json
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      initialize_user_puzzle_month: {
        Args: { p_user_id: string }
        Returns: undefined
      }
      is_direcao: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_workday: {
        Args: { d: string }
        Returns: boolean
      }
      log_user_access: {
        Args: { user_device?: string; user_ip?: string }
        Returns: undefined
      }
      mark_expired_mgm_tasks: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      mark_notification_action: {
        Args: { action_type: string; notification_id: string }
        Returns: boolean
      }
      metr_alertas_ativos_loja: {
        Args: { p_loja: string }
        Returns: number
      }
      metr_consumo_b2b_kwh: {
        Args: { p_data: string; p_kam: string }
        Returns: number
      }
      metr_contratos_b2c_mes: {
        Args: { p_data: string; p_loja: string }
        Returns: number
      }
      metr_leads_mgm_mes: {
        Args: { p_comercial: string; p_data: string }
        Returns: number
      }
      metr_producao_b2c_percent_meta: {
        Args: { p_data: string; p_loja: string }
        Returns: number
      }
      metr_reunioes_b2b_mes: {
        Args: { p_data: string; p_kam: string }
        Returns: number
      }
      metr_tarefas_vencidas: {
        Args: { p_user: string }
        Returns: number
      }
      metr_tarefas_vencidas_kam: {
        Args: { p_periodo: string; p_user: string }
        Returns: number
      }
      metr_taxa_conversao_mgm: {
        Args: { p_comercial: string; p_data: string }
        Returns: number
      }
      missao_leaderboard: {
        Args: { p_missao_id: string }
        Returns: {
          concluida: boolean
          posicao: number
          progresso: number
          user_id: string
          user_name: string
        }[]
      }
      missoes_ativas: {
        Args: { p_user_id: string }
        Returns: {
          concluida: boolean
          descricao: string
          id: string
          meta_tipo: string
          meta_valor: number
          progresso: number
          recompensa_tipo: string
          recompensa_valor: number
          tipo: string
          titulo: string
        }[]
      }
      motor_exec_alertas: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      pause_b2b_activities: {
        Args: { kam_id_param: string; motivo_param?: string }
        Returns: Json
      }
      prever_producao_mensal: {
        Args: { p_user_id?: string }
        Returns: {
          contratos_realizados: number
          dias_trabalhados: number
          dias_uteis_restantes: number
          loja_nome: string
          media_diaria: number
          mensagem_motivacional: string
          nome: string
          previsao_fim_mes: number
          user_id: string
        }[]
      }
      previsao_mensal: {
        Args: { p_user: string; refdate?: string }
        Returns: {
          classificacao: string
          contratos_ate_hoje: number
          dias_uteis_mes: number
          dias_uteis_passados: number
          previsao_fim_mes: number
        }[]
      }
      process_activity_due_notifications: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      process_b2b_alerts: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      process_b2b_alerts_enhanced: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      process_intelligent_suggestions: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      recuperar_realtime: {
        Args: { tabela: string }
        Returns: string
      }
      refresh_missoes_campanhas: {
        Args: { p_user_id: string }
        Returns: {
          concluida: boolean
          data_fim: string
          data_inicio: string
          descricao: string
          id: string
          meta_valor: number
          progresso: number
          tipo: string
          titulo: string
        }[]
      }
      refresh_progresso: {
        Args: { p_user_id: string }
        Returns: {
          comissao_atual: number
          conquistas_mes: number
          contratos_mes: number
          premium_valor: number
        }[]
      }
      resolve_b2b_alert: {
        Args: {
          p_alert_id: string
          p_resolucao_notas?: string
          p_status: string
        }
        Returns: boolean
      }
      resume_b2b_activities: {
        Args: { kam_id_param: string }
        Returns: Json
      }
      run_alert_rules: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      send_activity_notification: {
        Args: {
          activity_id_param: string
          notification_type_param: string
          priority_param?: string
        }
        Returns: string
      }
      share_potential_35: {
        Args: { p_contracts: number }
        Returns: number
      }
      substituicao_ativar: {
        Args: {
          data_fim_input: string
          data_inicio_input: string
          id_comercial_input: string
          id_kam_input: string
          motivo_input: string
        }
        Returns: Json
      }
      substituicao_encerrar: {
        Args: { id_substituicao_input: string }
        Returns: Json
      }
      transfer_activities: {
        Args: {
          p_activity_ids?: string[]
          p_kam_destino: string
          p_kam_origem: string
          p_motivo?: string
        }
        Returns: Json
      }
      transfer_critical_activities: {
        Args: {
          days_threshold?: number
          kam_destino_param: string
          kam_origem_param: string
        }
        Returns: Json
      }
      transfer_mgm_network_enhanced: {
        Args: {
          p_comercial_destino: string
          p_comercial_origem: string
          p_contactos_ids?: string[]
          p_motivo?: string
          p_tipo?: string
        }
        Returns: Json
      }
      transfer_mgm_subtree: {
        Args: { new_owner_user_id: string; root_contact_id: string }
        Returns: Json
      }
      unlock_puzzle_piece: {
        Args:
          | { p_piece_number: number; p_reason: string; p_user_id: string }
          | { p_source: string; p_source_id?: string; p_user_id: string }
        Returns: string
      }
      update_user_gamification_stats: {
        Args: { points_to_add: number; user_id_param: string }
        Returns: undefined
      }
      validar_contacto_mgm: {
        Args: {
          p_contacto_id: string
          p_estado: string
          p_motivo_rejeicao?: string
        }
        Returns: Json
      }
      validate_b2b_transfer_permissions: {
        Args: { new_owner_id: string; record_id: string; table_name: string }
        Returns: boolean
      }
      workdays_in_range: {
        Args: { fim: string; inicio: string }
        Returns: number
      }
    }
    Enums: {
      alert_estado:
        | "pendente"
        | "em_progresso"
        | "vencido"
        | "concluido"
        | "ignorado"
      alert_nivel: "comercial" | "coordenacao" | "direcao"
      alert_prioridade: "baixa" | "media" | "alta" | "critica"
      alert_tipo: "notificacao" | "tarefa" | "alerta"
      app_role: "comercial" | "kam" | "coordenacao" | "direcao"
      assignment_status:
        | "assigned"
        | "in_progress"
        | "submitted"
        | "approved"
        | "rejected"
        | "expired"
      ausencia_status: "ativa" | "encerrada"
      b2b_alert_type: "expira_hoje" | "atrasada" | "a_vencer"
      b2b_atividade_tipo:
        | "call"
        | "meeting"
        | "email"
        | "nota"
        | "proposta"
        | "assinatura"
        | "status_change"
      b2b_contrato_origem: "parceiro" | "direto"
      b2b_parceiro_estado: "novo" | "negociacao" | "fechado"
      b2b_validacao_estado: "pendente" | "aprovado" | "rejeitado"
      contact_estado: "ativo" | "contactado" | "convertido" | "inativo"
      mgm_role_origin: "comercial" | "kam"
      mission_type: "daily" | "weekly" | "monthly" | "one_time"
      piece_source: "mission" | "campaign" | "commission"
      role_type: "comercial" | "kam" | "coordenacao" | "direcao"
      segment_type: "B2C" | "B2B" | "Both"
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
      alert_estado: [
        "pendente",
        "em_progresso",
        "vencido",
        "concluido",
        "ignorado",
      ],
      alert_nivel: ["comercial", "coordenacao", "direcao"],
      alert_prioridade: ["baixa", "media", "alta", "critica"],
      alert_tipo: ["notificacao", "tarefa", "alerta"],
      app_role: ["comercial", "kam", "coordenacao", "direcao"],
      assignment_status: [
        "assigned",
        "in_progress",
        "submitted",
        "approved",
        "rejected",
        "expired",
      ],
      ausencia_status: ["ativa", "encerrada"],
      b2b_alert_type: ["expira_hoje", "atrasada", "a_vencer"],
      b2b_atividade_tipo: [
        "call",
        "meeting",
        "email",
        "nota",
        "proposta",
        "assinatura",
        "status_change",
      ],
      b2b_contrato_origem: ["parceiro", "direto"],
      b2b_parceiro_estado: ["novo", "negociacao", "fechado"],
      b2b_validacao_estado: ["pendente", "aprovado", "rejeitado"],
      contact_estado: ["ativo", "contactado", "convertido", "inativo"],
      mgm_role_origin: ["comercial", "kam"],
      mission_type: ["daily", "weekly", "monthly", "one_time"],
      piece_source: ["mission", "campaign", "commission"],
      role_type: ["comercial", "kam", "coordenacao", "direcao"],
      segment_type: ["B2C", "B2B", "Both"],
    },
  },
} as const
