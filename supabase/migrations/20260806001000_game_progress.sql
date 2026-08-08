-- =============================================================================
-- Oyun ilerlemesi
--
-- Her çocuk için tek satır. Karakterin hangi mekanda olduğunu ve toplanan
-- yıldızları tutar; mekanların hangi yıldız sayısında açıldığı koda gömülü
-- (bkz. supabase/functions/_shared/game/places.ts) çünkü mekan listesi bir
-- veri değil, ürün kararı.
-- =============================================================================

create table child_progress (
  child_id      uuid primary key references children (id) on delete cascade,
  current_place text not null default 'home',
  stars         int  not null default 0 check (stars >= 0),
  -- Son yıldızdan bu yana geçen tur sayısı. Modelin arka arkaya yıldız
  -- dağıtmasını engelleyen bekleme sayacı; ödül anlamını yitirmesin diye.
  turns_since_star int not null default 0 check (turns_since_star >= 0),
  updated_at    timestamptz not null default now()
);

alter table child_progress enable row level security;

-- Ebeveyn yalnızca kendi çocuğunun ilerlemesini görür. Yazma işini Edge
-- Function service_role ile yapıyor; istemci yıldız sayısını değiştiremez.
create policy child_progress_select_own on child_progress
  for select using (
    exists (
      select 1 from children
      where children.id = child_progress.child_id
        and children.parent_id = auth.uid()
    )
  );

-- Çocuk profili açılır açılmaz ilerleme satırı da açılsın; Edge Function'ın
-- her turda "var mı yok mu" diye bakmasına gerek kalmasın.
create function handle_new_child()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.child_progress (child_id) values (new.id);
  return new;
end;
$$;

create trigger on_child_created
  after insert on children
  for each row execute function handle_new_child();

-- Bu migration'dan önce oluşturulmuş profiller için geriye dönük satır aç.
insert into child_progress (child_id)
select id from children
on conflict (child_id) do nothing;
