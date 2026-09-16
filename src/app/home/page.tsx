export const revalidate = 30  // 30초 캐시

// 홈 대시보드 — 서버 컴포넌트
// 여러 케이스(고인)를 조회해 CaseCarousel에 전달
import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import Image from 'next/image'
import NotificationBell from './NotificationBell'
import ChatOpenButton from './ChatOpenButton'
import CaseCarousel from './CaseCarousel'

const GUIDES = [
  { tag: '안심상속', title: '안심상속 원스톱 서비스', desc: '금융·부동산·세금 정보를 한 번에 조회하는 방법', color: '#EBF3FF', accent: '#2563EB', icon: '🏛️', href: '/guide/safe-inheritance' },
  { tag: '연금',    title: '유족연금 신청 방법',     desc: '국민연금·공무원연금 유족급여 청구 절차',        color: '#F0FDF4', accent: '#15803D', icon: '💰', href: '/guide/survivor-pension' },
  { tag: '금융',    title: '은행 계좌 사망 신고',    desc: '계좌 동결·해지·상속 이전 처리 안내',           color: '#FFF7ED', accent: '#C2410C', icon: '🏦', href: '/guide/bank-notification' },
  { tag: '통신',    title: '휴대폰·인터넷 해지',     desc: '사망자 명의 이동통신·인터넷 해지 방법',         color: '#F5F3FF', accent: '#7C3AED', icon: '📱', href: '/guide/mobile-cancellation' },
  { tag: '보험',    title: '생명보험 사망 보험금',   desc: '사망 보험금 청구 서류와 처리 기간 안내',         color: '#FFF1F2', accent: '#BE123C', icon: '📄', href: '/guide/life-insurance' },
]

export default async function HomePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const isGuest = !user
  const userName = user?.user_metadata?.full_name?.split(' ')[0]
    || user?.user_metadata?.name?.split(' ')[0]
    || user?.email?.split('@')[0]
    || '고객'

  // 로그인한 경우에만 케이스 조회
  let activeCases: {id: string; deceased_name: string; status: string; created_at: string; case_services: {id: string; status: string; service_name: string}[]}[] = []
  if (user) {
    const { data: cases } = await supabase
      .from('cases')
      .select('id, deceased_name, status, created_at, case_services(id, status, service_name)')
      .eq('user_id', user.id)
      .not('status', 'in', '("draft","completed","cancelled")')
      .order('created_at', { ascending: false })
    activeCases = cases || []
  }

  return (
    <div style={{ fontFamily: "'Pretendard Variable', Pretendard, sans-serif" }}>
      {/* ── 헤더 블루 영역 ── */}
      <div style={{ background: '#2563EB', padding: '20px 0 24px', position: 'relative', overflow: 'hidden' }}>
        {/* 배경 원 장식 */}
        <div style={{ position: 'absolute', top: -40, right: -40, width: 160, height: 160, borderRadius: '50%', background: 'rgba(255,255,255,0.05)' }} />
        <div style={{ position: 'absolute', bottom: -20, left: -20, width: 100, height: 100, borderRadius: '50%', background: 'rgba(255,255,255,0.04)' }} />

        {/* 상단 로고 + 아이콘 */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, padding: '0 20px', position: 'relative' }}>
          <Image
            src="/logo-blue.png" alt="AFTERM" width={90} height={26}
            style={{ objectFit: 'contain', objectPosition: 'left', filter: 'brightness(0) invert(1)' }}
          />
          <div style={{ display: 'flex', gap: 12 }}>
            <NotificationBell />
            <Link href="/home/myinfo" style={{
              background: 'rgba(255,255,255,0.12)', border: 'none', borderRadius: '50%',
              width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none',
            }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="8" r="4" stroke="#fff" strokeWidth="2" />
                <path d="M4 20c0-3.314 3.582-6 8-6s8 2.686 8 6" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </Link>
          </div>
        </div>

        {/* 인사말 */}
        <div style={{ padding: '0 20px', marginBottom: 16, position: 'relative' }}>
          <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: 14, margin: '0 0 4px' }}>안녕하세요 👋</p>
          <h1 style={{ color: '#fff', fontSize: 22, fontWeight: 800, margin: 0, letterSpacing: '-0.02em' }}>
            {userName}님의 행정 현황
          </h1>
        </div>

        {/* 케이스 캐러셀 (클라이언트 컴포넌트) */}
        <CaseCarousel cases={activeCases} isGuest={isGuest} />
      </div>

      {/* ── 서비스 준비 가이드 ── */}
      <div style={{ padding: '24px 20px 0' }}>
        <h2 style={{ fontSize: 16, fontWeight: 800, color: '#111827', margin: '0 0 4px', letterSpacing: '-0.01em' }}>
          서비스 신청 전 준비하세요
        </h2>
        <p style={{ fontSize: 13, color: '#9CA3AF', margin: '0 0 12px' }}>서류 발급 및 계정 정보 확인 방법</p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {[
            { icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="17" x2="13" y2="17"/></svg>, label: '사망진단서 발급', sub: '병원 원무과 발급 안내', href: '/guide/death-certificate' },
            { icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>, label: '가족관계증명서', sub: '정부24 온라인 무료 발급', href: '/guide/family-register' },
            { icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1877F2" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>, label: '페이스북 계정 찾기', sub: '프로필 URL 확인 방법', href: '/guide/facebook' },
            { icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#E1306C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>, label: '인스타그램 아이디', sub: '프로필에서 @아이디 확인', href: '/guide/instagram' },
            { icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4l11.733 16H20L8.267 4z"/><path d="M4 20l6.768-6.768M15.232 8.768L20 4"/></svg>, label: 'X 아이디 확인', sub: '프로필에서 @username 확인', href: '/guide/twitter' },
            { icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" stroke="none"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" stroke="none"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" stroke="none"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" stroke="none"/></svg>, label: '구글 계정 확인', sub: '고인의 Gmail 주소 확인', href: '/guide/google' },
          ].map(item => (
            <Link key={item.label} href={item.href} style={{ textDecoration: 'none' }}>
              <div style={{
                background: '#F9FAFB', borderRadius: 12, padding: '14px 12px',
                border: '1px solid #F3F4F6', display: 'flex', flexDirection: 'column', gap: 8, minHeight: 80,
              }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: '#fff', border: '1px solid #F3F4F6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{item.icon}</div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#111827', letterSpacing: '-0.01em', marginBottom: 2 }}>{item.label}</div>
                  <div style={{ fontSize: 11, color: '#9CA3AF', lineHeight: 1.4 }}>{item.sub}</div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* ── 행정 가이드 ── */}
      <div style={{ padding: '24px 20px 0' }}>
        <h2 style={{ fontSize: 16, fontWeight: 800, color: '#111827', margin: '0 0 12px', letterSpacing: '-0.01em' }}>
          {userName}님을 위한 행정 가이드
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {GUIDES.map(g => (
            <Link key={g.tag} href={g.href} style={{ textDecoration: 'none' }}>
              <div style={{
                background: '#fff', borderRadius: 14, padding: '14px 16px',
                display: 'flex', gap: 12, alignItems: 'center',
                boxShadow: '0 1px 4px rgba(0,0,0,0.05)', cursor: 'pointer',
                border: '1px solid #F0F0F0',
              }}>
                <div style={{
                  width: 44, height: 44, borderRadius: 12, background: g.color,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0,
                }}>{g.icon}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ fontSize: 10, fontWeight: 700, color: g.accent, background: g.color, padding: '2px 7px', borderRadius: 100 }}>{g.tag}</span>
                  <p style={{ fontSize: 14, fontWeight: 700, color: '#111827', margin: '4px 0 2px' }}>{g.title}</p>
                  <p style={{ fontSize: 12, color: '#9CA3AF', margin: 0, lineHeight: 1.4 }}>{g.desc}</p>
                </div>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#D1D5DB" strokeWidth="2"><path d="M9 18l6-6-6-6" /></svg>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* ── 이런 것도 도와드려요 (신규 배너) ── */}
      <div style={{ padding: '32px 20px 24px' }}>
        <h2 style={{ fontSize: 16, fontWeight: 800, color: '#111827', margin: '0 0 12px', letterSpacing: '-0.01em' }}>
          이런 것도 도와드려요
        </h2>
        {/* 내 데이터 자산 — 생전 관리 쪽 진입점 (사후 유산 정리와 짝) */}
        <Link href="/my-assets" style={{ textDecoration: 'none' }}>
          <div style={{
            background: '#fff', borderRadius: 16, padding: '20px 18px', marginBottom: 12,
            border: '1px solid #F0F0F0', boxShadow: '0 1px 6px rgba(0,0,0,0.04)',
            display: 'flex', alignItems: 'center', gap: 14, cursor: 'pointer',
          }}>
            <div style={{
              width: 44, height: 44, borderRadius: 12, background: '#EBF3FF',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0,
            }}>🔍</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontSize: 15, fontWeight: 800, color: '#111827', margin: '0 0 3px', letterSpacing: '-0.01em' }}>
                내 데이터 자산 찾기
              </p>
              <p style={{ fontSize: 12, color: '#9CA3AF', margin: 0, lineHeight: 1.45 }}>
                메일함을 AI가 읽어 지금 새는 구독료를 찾아드려요
              </p>
            </div>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#D1D5DB" strokeWidth="2"><path d="M9 18l6-6-6-6" /></svg>
          </div>
        </Link>

        {/* 행정사 매칭 — 법적 권한이 필요해 에프텀이 직접 대행할 수 없는 업무를 연결 */}
        <Link href="/agent-match" style={{ textDecoration: 'none' }}>
          <div style={{
            background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
            borderRadius: 16, padding: '20px 18px', marginBottom: 12,
            display: 'flex', alignItems: 'center', gap: 14, cursor: 'pointer',
            boxShadow: '0 2px 10px rgba(37,99,235,0.18)',
          }}>
            <div style={{
              width: 44, height: 44, borderRadius: 12, background: 'rgba(255,255,255,0.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0,
            }}>📋</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontSize: 15, fontWeight: 800, color: '#fff', margin: '0 0 3px', letterSpacing: '-0.01em' }}>
                행정사에게 맡기기
              </p>
              <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.75)', margin: 0, lineHeight: 1.45 }}>
                상속·유족연금처럼 권한이 필요한 일은 행정사를 연결해드려요
              </p>
            </div>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="2"><path d="M9 18l6-6-6-6" /></svg>
          </div>
        </Link>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {/* 왼쪽: 전문가와 상담하기 */}
          <ChatOpenButton />
          {/* 오른쪽: 에프텀 소개 */}
          <Link href="/about" style={{ textDecoration: 'none' }}>
            <div style={{
              background: '#fff', borderRadius: 16, padding: '20px 16px',
              border: '1px solid #F0F0F0', boxShadow: '0 1px 6px rgba(0,0,0,0.04)',
              cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 12, minHeight: 100, justifyContent: 'flex-end',
            }}>
              <div>
                <p style={{ fontSize: 14, fontWeight: 800, color: '#111827', margin: '0 0 4px', letterSpacing: '-0.01em' }}>에프텀 소개</p>
                <p style={{ fontSize: 12, color: '#9CA3AF', margin: 0 }}>서비스 알아보기</p>
              </div>
            </div>
          </Link>
        </div>
      </div>

      <div style={{ height: 20 }} />
    </div>
  )
}
