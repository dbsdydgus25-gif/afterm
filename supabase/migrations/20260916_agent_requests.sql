-- 에프텀 행정사 매칭 — 요청 접수 테이블
-- 배경: 디지털 유산 관련 국내 법 부재로 제3자(회사)의 직접 대행에 한계가 있어,
--       법적 권한을 가진 행정사와 고객을 연결하는 구좌를 별도로 둔다.
--       기존 case_services(에프텀 직접 대행)와 병행 운영한다.

create table if not exists public.agent_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  -- 이미 진행 중인 케이스에서 넘어온 경우 연결 (없으면 단독 접수)
  case_id uuid references public.cases (id) on delete set null,

  category text not null check (category in (
    'inheritance',   -- 상속 재산 조회·정리
    'pension',       -- 유족연금·유족급여 청구
    'insurance',     -- 사망보험금 청구
    'telecom',       -- 통신·구독 해지
    'digital',       -- 디지털 계정·유산 정리
    'etc'            -- 기타
  )),
  region text not null,                 -- 희망 지역 (행정사 배정 기준)
  description text,                     -- 상황 설명
  budget text,                          -- 희망 예산대 (선택)
  contact text,                         -- 연락처 (매칭 확정 시에만 행정사에게 공개)

  status text not null default 'pending' check (status in (
    'pending',   -- 접수됨, 행정사 배정 대기
    'matched',   -- 행정사 배정 완료
    'done',      -- 처리 완료
    'cancelled'  -- 취소
  )),
  assigned_agent_name text,             -- 배정된 행정사 (운영자가 입력)
  assigned_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists agent_requests_user_id_idx on public.agent_requests (user_id);
create index if not exists agent_requests_status_idx on public.agent_requests (status);

alter table public.agent_requests enable row level security;

-- 본인 요청만 조회·생성·수정 가능
create policy "agent_requests_select_own" on public.agent_requests
  for select using (auth.uid() = user_id);
create policy "agent_requests_insert_own" on public.agent_requests
  for insert with check (auth.uid() = user_id);
create policy "agent_requests_update_own" on public.agent_requests
  for update using (auth.uid() = user_id);
