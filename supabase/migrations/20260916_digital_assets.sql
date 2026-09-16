-- 에프텀 — 내 데이터 자산 (AI 이메일 스캔 결과 저장)
-- Gmail을 AI로 분석해 구독·과금 중인 디지털 자산을 찾아 보관한다.
-- 고인의 유산 정리(사후)뿐 아니라 본인 자산 관리(생전)까지 다루기 위한 테이블.

create table if not exists public.digital_assets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,

  service text not null,              -- 서비스명 (예: Netflix)
  account_id text,                    -- 발견된 이메일/아이디
  cost text,                          -- 월 결제금액 문자열 (예: "14,900원" / "무료")
  is_paid boolean not null default false,
  is_active boolean not null default true,
  renew_date text,                    -- 갱신일/최근 메일 날짜 (원문 그대로, 파싱 실패 대비 text)
  category text not null check (category in ('통신','유료구독','클라우드','SNS','기타')),
  notes text,

  source text not null default 'gmail_scan',
  created_at timestamptz not null default now(),

  -- 재스캔 시 같은 서비스가 중복 저장되지 않도록
  unique (user_id, service, category)
);

create index if not exists digital_assets_user_id_idx on public.digital_assets (user_id);
create index if not exists digital_assets_category_idx on public.digital_assets (category);

alter table public.digital_assets enable row level security;

create policy "digital_assets_select_own" on public.digital_assets
  for select using (auth.uid() = user_id);
create policy "digital_assets_insert_own" on public.digital_assets
  for insert with check (auth.uid() = user_id);
create policy "digital_assets_update_own" on public.digital_assets
  for update using (auth.uid() = user_id);
create policy "digital_assets_delete_own" on public.digital_assets
  for delete using (auth.uid() = user_id);

-- Gmail 연동 상태 (스캔 시 access token 갱신에 사용)
alter table public.profiles add column if not exists gmail_connected boolean not null default false;
alter table public.profiles add column if not exists gmail_refresh_token text;
