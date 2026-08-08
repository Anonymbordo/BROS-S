import { supabase } from '@/lib/supabase/client';
import { ageGroupFor, type ChildProfile, type CompanionKind } from '@/types';

interface ChildRow {
  id: string;
  parent_id: string;
  name: string;
  age: number;
  age_group: 'age_6_9' | 'age_10_13';
  interests: string[];
  companion_kind: CompanionKind;
  created_at: string;
}

function toProfile(row: ChildRow): ChildProfile {
  return {
    id: row.id,
    parentId: row.parent_id,
    name: row.name,
    age: row.age,
    ageGroup: row.age_group,
    interests: row.interests,
    companionKind: row.companion_kind,
    createdAt: row.created_at,
  };
}

const SELECT = 'id, parent_id, name, age, age_group, interests, companion_kind, created_at';

export async function listChildren(parentId: string): Promise<ChildProfile[]> {
  const { data, error } = await supabase
    .from('children')
    .select(SELECT)
    .eq('parent_id', parentId)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return (data ?? []).map((row) => toProfile(row as ChildRow));
}

export async function createChild(params: {
  parentId: string;
  name: string;
  age: number;
  interests: string[];
  companionKind: CompanionKind;
}): Promise<ChildProfile> {
  const { data, error } = await supabase
    .from('children')
    .insert({
      parent_id: params.parentId,
      name: params.name.trim(),
      age: params.age,
      // age_group her zaman yaştan türetilir; ikisi elle ayrı ayrı set edilirse
      // tutarsızlaşır.
      age_group: ageGroupFor(params.age),
      interests: params.interests,
      companion_kind: params.companionKind,
    })
    .select(SELECT)
    .single();

  if (error) throw error;
  return toProfile(data as ChildRow);
}

/** Virgülle ayrılmış serbest metni ilgi alanı dizisine çevirir. */
export function parseInterests(raw: string): string[] {
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
    .slice(0, 10);
}
