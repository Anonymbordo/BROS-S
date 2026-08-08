import { supabase } from '@/lib/supabase/client';
import type { AlertSeverity, ConversationSummary, SafetyAlert } from '@/types';

interface AlertRow {
  id: string;
  child_id: string;
  message_id: string | null;
  severity: AlertSeverity;
  category: string;
  source: 'rules' | 'model';
  excerpt: string;
  acknowledged_at: string | null;
  created_at: string;
}

interface SummaryRow {
  id: string;
  child_id: string;
  summary: string;
  message_count: number;
  period_start: string;
  period_end: string;
  created_at: string;
}

export async function listAlerts(childIds: string[]): Promise<SafetyAlert[]> {
  if (childIds.length === 0) return [];

  const { data, error } = await supabase
    .from('safety_alerts')
    .select(
      'id, child_id, message_id, severity, category, source, excerpt, acknowledged_at, created_at',
    )
    .in('child_id', childIds)
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) throw error;

  return (data ?? []).map((row) => {
    const alert = row as AlertRow;
    return {
      id: alert.id,
      childId: alert.child_id,
      messageId: alert.message_id,
      severity: alert.severity,
      category: alert.category,
      source: alert.source,
      excerpt: alert.excerpt,
      acknowledgedAt: alert.acknowledged_at,
      createdAt: alert.created_at,
    };
  });
}

export async function acknowledgeAlert(alertId: string): Promise<void> {
  const { error } = await supabase
    .from('safety_alerts')
    .update({ acknowledged_at: new Date().toISOString() })
    .eq('id', alertId);

  if (error) throw error;
}

export async function listSummaries(childId: string): Promise<ConversationSummary[]> {
  const { data, error } = await supabase
    .from('conversation_summaries')
    .select('id, child_id, summary, message_count, period_start, period_end, created_at')
    .eq('child_id', childId)
    .order('period_end', { ascending: false })
    .limit(30);

  if (error) throw error;

  return (data ?? []).map((row) => {
    const summary = row as SummaryRow;
    return {
      id: summary.id,
      childId: summary.child_id,
      summary: summary.summary,
      messageCount: summary.message_count,
      periodStart: summary.period_start,
      periodEnd: summary.period_end,
      createdAt: summary.created_at,
    };
  });
}
