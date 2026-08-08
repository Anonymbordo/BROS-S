-- =============================================================================
-- Brosis — veritabanı şeması
--
-- Uygulama:  supabase db push   (ya da SQL Editor'a yapıştır)
--
-- Güvenlik modeli: her şey ebeveyn hesabına (auth.users) bağlıdır. Çocuğun
-- ayrı bir Supabase kullanıcısı YOKTUR — çocuk arayüzü, ebeveynin oturumu
-- içinde çalışan bir moddur. Bu yüzden tüm RLS politikaları zinciri
-- auth.uid() -> parents.id -> children.parent_id üzerinden kurar.
-- =============================================================================

create type age_group      as enum ('age_6_9', 'age_10_13');
create type companion_kind as enum ('abi', 'abla');
create type message_role   as enum ('child', 'companion');
create type alert_severity as enum ('low', 'medium', 'high');
create type alert_source   as enum ('rules', 'model');

-- -----------------------------------------------------------------------------
-- parents — auth.users'ın uygulamaya ait uzantısı
-- -----------------------------------------------------------------------------
create table parents (
  id         uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  full_name  text,
  created_at timestamptz not null default now()
);

-- Kayıt olan her kullanıcı için parents satırını otomatik aç. İstemcinin
-- ayrıca bir insert yapmasına gerek kalmasın diye trigger ile yapıyoruz.
create function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.parents (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- -----------------------------------------------------------------------------
-- children
-- -----------------------------------------------------------------------------
create table children (
  id             uuid primary key default gen_random_uuid(),
  parent_id      uuid not null references parents (id) on delete cascade,
  name           text not null check (char_length(trim(name)) between 1 and 40),
  age            int  not null check (age between 6 and 13),
  age_group      age_group not null,
  interests      text[] not null default '{}',
  companion_kind companion_kind not null default 'abi',
  created_at     timestamptz not null default now()
);

create index children_parent_id_idx on children (parent_id);

-- -----------------------------------------------------------------------------
-- messages — sohbet geçmişi
-- -----------------------------------------------------------------------------
create table messages (
  id            uuid primary key default gen_random_uuid(),
  child_id      uuid not null references children (id) on delete cascade,
  role          message_role not null,
  content       text not null,
  -- Model yanıtı moderasyondan geçmediği için güvenli metinle değiştirildiyse
  -- true. Ebeveyn panelinde bu mesajlar işaretli gösterilir.
  was_moderated boolean not null default false,
  created_at    timestamptz not null default now()
);

-- Sohbet ekranı hep "bu çocuğun son N mesajı" diye sorar.
create index messages_child_created_idx on messages (child_id, created_at desc);

-- -----------------------------------------------------------------------------
-- safety_alerts — ebeveyne bildirilecek olaylar
-- -----------------------------------------------------------------------------
create table safety_alerts (
  id              uuid primary key default gen_random_uuid(),
  child_id        uuid not null references children (id) on delete cascade,
  message_id      uuid references messages (id) on delete set null,
  severity        alert_severity not null,
  category        text not null,
  source          alert_source not null,
  -- Ebeveyn tüm sohbeti değil, yalnızca tetikleyen kısa alıntıyı görür.
  excerpt         text not null,
  acknowledged_at timestamptz,
  created_at      timestamptz not null default now()
);

create index safety_alerts_child_created_idx on safety_alerts (child_id, created_at desc);
create index safety_alerts_unacked_idx on safety_alerts (child_id) where acknowledged_at is null;

-- -----------------------------------------------------------------------------
-- conversation_summaries — ebeveyn paneline dönük periyodik özetler
-- -----------------------------------------------------------------------------
create table conversation_summaries (
  id            uuid primary key default gen_random_uuid(),
  child_id      uuid not null references children (id) on delete cascade,
  summary       text not null,
  message_count int not null,
  period_start  timestamptz not null,
  period_end    timestamptz not null,
  created_at    timestamptz not null default now()
);

create index conversation_summaries_child_idx
  on conversation_summaries (child_id, period_end desc);

-- =============================================================================
-- Row Level Security
--
-- Yazma işlemlerinin çoğunu Edge Function service_role anahtarıyla yapar ve
-- service_role RLS'i baypas eder. Aşağıdaki politikalar istemcinin anon
-- anahtarla ne görebileceğini tanımlar.
-- =============================================================================

alter table parents                enable row level security;
alter table children               enable row level security;
alter table messages               enable row level security;
alter table safety_alerts          enable row level security;
alter table conversation_summaries enable row level security;

-- parents: kendi satırı
create policy parents_select_own on parents
  for select using (auth.uid() = id);

create policy parents_update_own on parents
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- children: ebeveyn kendi çocuklarını yönetir
create policy children_select_own on children
  for select using (auth.uid() = parent_id);

create policy children_insert_own on children
  for insert with check (auth.uid() = parent_id);

create policy children_update_own on children
  for update using (auth.uid() = parent_id) with check (auth.uid() = parent_id);

create policy children_delete_own on children
  for delete using (auth.uid() = parent_id);

-- messages: yalnızca okuma. Yazmayı Edge Function yapar; böylece istemci
-- moderasyon katmanını atlayıp doğrudan mesaj uyduramaz.
create policy messages_select_own on messages
  for select using (
    exists (
      select 1 from children
      where children.id = messages.child_id
        and children.parent_id = auth.uid()
    )
  );

-- safety_alerts: okuma + "gördüm" işaretleme
create policy safety_alerts_select_own on safety_alerts
  for select using (
    exists (
      select 1 from children
      where children.id = safety_alerts.child_id
        and children.parent_id = auth.uid()
    )
  );

create policy safety_alerts_ack_own on safety_alerts
  for update using (
    exists (
      select 1 from children
      where children.id = safety_alerts.child_id
        and children.parent_id = auth.uid()
    )
  ) with check (
    exists (
      select 1 from children
      where children.id = safety_alerts.child_id
        and children.parent_id = auth.uid()
    )
  );

-- conversation_summaries: yalnızca okuma
create policy conversation_summaries_select_own on conversation_summaries
  for select using (
    exists (
      select 1 from children
      where children.id = conversation_summaries.child_id
        and children.parent_id = auth.uid()
    )
  );
