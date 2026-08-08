/**
 * Veritabanı şemasının TypeScript karşılığı. supabase/migrations/ altındaki
 * şema ile elle senkron tutulur. Şema değişince şu komutla yeniden üretilebilir:
 *
 *   npx supabase gen types typescript --project-id <ref> > src/lib/supabase/types.ts
 *
 * supabase-js jenerikleri her tabloda `Row`/`Insert`/`Update`/`Relationships`
 * anahtarlarının hepsini bekler; biri eksik olursa sorgu tipleri sessizce
 * `never`'a düşer ve `.select()` sonucu kullanılamaz hale gelir.
 */

export type AgeGroupRow = 'age_6_9' | 'age_10_13';
export type CompanionKindRow = 'abi' | 'abla';
export type MessageRoleRow = 'child' | 'companion';
export type AlertSeverityRow = 'low' | 'medium' | 'high';
export type AlertSourceRow = 'rules' | 'model';

export interface Database {
  public: {
    Tables: {
      parents: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          created_at?: string;
        };
        Update: {
          email?: string;
          full_name?: string | null;
        };
        Relationships: [];
      };

      children: {
        Row: {
          id: string;
          parent_id: string;
          name: string;
          age: number;
          age_group: AgeGroupRow;
          interests: string[];
          companion_kind: CompanionKindRow;
          created_at: string;
        };
        Insert: {
          id?: string;
          parent_id: string;
          name: string;
          age: number;
          age_group: AgeGroupRow;
          interests?: string[];
          companion_kind?: CompanionKindRow;
          created_at?: string;
        };
        Update: {
          name?: string;
          age?: number;
          age_group?: AgeGroupRow;
          interests?: string[];
          companion_kind?: CompanionKindRow;
        };
        Relationships: [];
      };

      messages: {
        Row: {
          id: string;
          child_id: string;
          role: MessageRoleRow;
          content: string;
          was_moderated: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          child_id: string;
          role: MessageRoleRow;
          content: string;
          was_moderated?: boolean;
          created_at?: string;
        };
        // Mesajlar değiştirilemez — sohbet geçmişi append-only.
        Update: Record<string, never>;
        Relationships: [];
      };

      safety_alerts: {
        Row: {
          id: string;
          child_id: string;
          message_id: string | null;
          severity: AlertSeverityRow;
          category: string;
          source: AlertSourceRow;
          excerpt: string;
          acknowledged_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          child_id: string;
          message_id?: string | null;
          severity: AlertSeverityRow;
          category: string;
          source: AlertSourceRow;
          excerpt: string;
          acknowledged_at?: string | null;
          created_at?: string;
        };
        // Ebeveynin değiştirebildiği tek alan "gördüm" işareti.
        Update: {
          acknowledged_at?: string | null;
        };
        Relationships: [];
      };

      child_progress: {
        Row: {
          child_id: string;
          current_place: string;
          stars: number;
          turns_since_star: number;
          updated_at: string;
        };
        Insert: {
          child_id: string;
          current_place?: string;
          stars?: number;
          turns_since_star?: number;
          updated_at?: string;
        };
        // İstemci ilerlemeyi değiştiremez; yalnızca Edge Function yazar.
        Update: Record<string, never>;
        Relationships: [];
      };

      conversation_summaries: {
        Row: {
          id: string;
          child_id: string;
          summary: string;
          message_count: number;
          period_start: string;
          period_end: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          child_id: string;
          summary: string;
          message_count: number;
          period_start: string;
          period_end: string;
          created_at?: string;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      age_group: AgeGroupRow;
      companion_kind: CompanionKindRow;
      message_role: MessageRoleRow;
      alert_severity: AlertSeverityRow;
      alert_source: AlertSourceRow;
    };
    CompositeTypes: Record<string, never>;
  };
}
