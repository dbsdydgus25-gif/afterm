'use client'

// 에프텀 — 내 데이터 자산
// Gmail을 AI로 분석해 지금 구독·과금 중인 디지털 자산을 찾아 보여준다.
// 고인의 유산 정리(사후)와 짝을 이루는 "생전 관리" 쪽 화면.

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Screen, Body, Dock, PrimaryBtn, BackBtn } from '../apply/_components'

type Category = '통신' | '유료구독' | '클라우드' | 'SNS' | '기타'

type Asset = {
  id?: string
  service: string
  account_id: string | null
  cost: string | null
  is_paid: boolean
  is_active: boolean
  renew_date: string | null
  category: Category
  notes: string | null
}

const CATEGORY_META: Record<Category, { icon: string; tint: string; accent: string }> = {
  통신: { icon: '📱', tint: '#F5F3FF', accent: '#7C3AED' },
  유료구독: { icon: '💳', tint: '#EBF3FF', accent: '#2563EB' },
  클라우드: { icon: '☁️', tint: '#F0FDF4', accent: '#15803D' },
  SNS: { icon: '👤', tint: '#FFF1F2', accent: '#BE123C' },
  기타: { icon: '💡', tint: '#F9FAFB', accent: '#6B7280' },
}

const ORDER: Category[] = ['유료구독', '통신', '클라우드', 'SNS', '기타']

// "14,900원" 같은 문자열에서 숫자만 뽑아 합계를 낸다. 못 뽑으면 0.
function parseCost(cost: string | null): number {
  if (!cost) return 0
  const digits = cost.replace(/[^0-9]/g, '')
  return digits ? parseInt(digits, 10) : 0
}

export default function MyAssetsPage() {
  const router = useRouter()
  const supabase = createClient()

  const [checking, setChecking] = useState(true)
  const [assets, setAssets] = useState<Asset[]>([])
  const [scanning, setScanning] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.replace('/login?next=/my-assets'); return }
    const { data } = await supabase
      .from('digital_assets').select('*')
      .eq('user_id', user.id).order('is_paid', { ascending: false })
    setAssets((data as Asset[]) || [])
    setChecking(false)
  }, [router, supabase])

  useEffect(() => { load() }, [load])

  // Gmail 읽기 권한을 요청한다. refresh token을 받으려면 offline + consent가 필요.
  const connectGmail = useCallback(async () => {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/my-assets`,
        scopes: 'https://www.googleapis.com/auth/gmail.readonly',
        queryParams: { access_type: 'offline', prompt: 'consent' },
      },
    })
  }, [supabase])

  const scan = useCallback(async () => {
    setScanning(true)
    setError('')
    setNotice('')

    const { data: { session } } = await supabase.auth.getSession()
    const res = await fetch('/api/scan-emails', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ providerToken: session?.provider_token }),
    })
    const json = await res.json().catch(() => ({}))
    setScanning(false)

    if (json?.requires_auth) { await connectGmail(); return }
    if (!res.ok) { setError(json?.error || '분석에 실패했어요.'); return }
    if (!json.items?.length) { setNotice(json.message || '찾은 자산이 없어요.'); return }

    await load()
  }, [supabase, connectGmail, load])

  const monthlyTotal = useMemo(
    () => assets.filter(a => a.is_paid && a.is_active).reduce((s, a) => s + parseCost(a.cost), 0),
    [assets]
  )

  const grouped = useMemo(() => {
    const map = new Map<Category, Asset[]>()
    for (const c of ORDER) {
      const list = assets.filter(a => a.category === c)
      if (list.length) map.set(c, list)
    }
    return map
  }, [assets])

  if (checking) return null

  const empty = assets.length === 0

  return (
    <Screen>
      <Body>
        <div style={{ marginBottom: 24 }}><BackBtn onClick={() => router.back()} /></div>

        <h1 style={{
          fontSize: 26, fontWeight: 800, color: '#111827',
          letterSpacing: '-0.03em', lineHeight: 1.35, margin: '0 0 8px',
        }}>
          내 데이터 자산
        </h1>
        <p style={{ fontSize: 14, color: '#9CA3AF', margin: '0 0 28px', lineHeight: 1.6 }}>
          메일함을 AI가 읽어 지금 구독·결제 중인 서비스를 찾아드려요.
        </p>

        {empty ? (
          <div style={{
            border: '1.5px dashed #E5E9EF', borderRadius: 16,
            padding: '44px 24px', textAlign: 'center',
          }}>
            <div style={{ fontSize: 44, marginBottom: 14 }}>🔍</div>
            <p style={{ fontSize: 15, fontWeight: 700, color: '#374151', margin: '0 0 8px' }}>
              아직 찾은 자산이 없어요
            </p>
            <p style={{ fontSize: 13, color: '#9CA3AF', margin: 0, lineHeight: 1.7 }}>
              Gmail을 연동하면 통신·구독·클라우드·SNS 계정을<br />한 번에 정리해드립니다.
            </p>
          </div>
        ) : (
          <>
            {/* 월 고정지출 요약 */}
            <div style={{
              background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
              borderRadius: 18, padding: '22px 20px', marginBottom: 24,
              boxShadow: '0 2px 12px rgba(37,99,235,0.18)',
            }}>
              <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.72)', margin: '0 0 6px', fontWeight: 600 }}>
                매달 빠져나가는 금액
              </p>
              <p style={{
                fontSize: 30, fontWeight: 800, color: '#fff', margin: 0,
                letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums',
              }}>
                {monthlyTotal.toLocaleString()}원
              </p>
              <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.72)', margin: '8px 0 0' }}>
                총 {assets.length}개 자산 · 유료 {assets.filter(a => a.is_paid && a.is_active).length}개
              </p>
            </div>

            {/* 카테고리별 목록 */}
            {[...grouped.entries()].map(([cat, list]) => {
              const meta = CATEGORY_META[cat]
              return (
                <div key={cat} style={{ marginBottom: 26 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                    <span style={{ fontSize: 16 }}>{meta.icon}</span>
                    <h2 style={{ fontSize: 15, fontWeight: 800, color: '#111827', margin: 0 }}>{cat}</h2>
                    <span style={{ fontSize: 12, color: '#9CA3AF' }}>{list.length}</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {list.map(a => (
                      <div key={`${a.service}-${a.category}`} style={{
                        border: '1px solid #F0F0F0', borderRadius: 14, padding: '14px 16px',
                        background: a.is_active ? '#fff' : '#FAFAFA',
                        display: 'flex', alignItems: 'center', gap: 12,
                        opacity: a.is_active ? 1 : 0.6,
                      }}>
                        <div style={{
                          width: 38, height: 38, borderRadius: 11, background: meta.tint,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 16, flexShrink: 0,
                        }}>{meta.icon}</div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span style={{
                              fontSize: 14, fontWeight: 700, color: '#111827',
                              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                            }}>{a.service}</span>
                            {!a.is_active && (
                              <span style={{
                                fontSize: 10, fontWeight: 700, color: '#6B7280',
                                background: '#F3F4F6', padding: '2px 6px', borderRadius: 6, flexShrink: 0,
                              }}>해지됨</span>
                            )}
                          </div>
                          <div style={{ fontSize: 12, color: '#9CA3AF', marginTop: 3 }}>
                            {a.account_id || '계정 정보 없음'}
                            {a.renew_date && a.renew_date !== '기록 없음' ? ` · ${a.renew_date}` : ''}
                          </div>
                        </div>
                        <div style={{
                          fontSize: 14, fontWeight: 800, flexShrink: 0,
                          color: a.is_paid ? meta.accent : '#D1D5DB',
                          fontVariantNumeric: 'tabular-nums',
                        }}>
                          {a.is_paid ? (a.cost || '-') : '무료'}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </>
        )}

        {error && <p style={{ fontSize: 13, color: '#DC2626', fontWeight: 600, marginTop: 16 }}>{error}</p>}
        {notice && <p style={{ fontSize: 13, color: '#6B7280', marginTop: 16, lineHeight: 1.6 }}>{notice}</p>}

        <div style={{
          marginTop: 28, padding: 16, borderRadius: 14,
          background: '#F9FAFB', border: '1px solid #F0F0F0',
          fontSize: 12, color: '#9CA3AF', lineHeight: 1.7,
        }}>
          메일 내용은 분석에만 사용하고 저장하지 않습니다. 저장되는 것은 찾아낸 서비스명·금액·갱신일뿐입니다.
        </div>
      </Body>

      <Dock>
        <PrimaryBtn onClick={scan} disabled={scanning}>
          {scanning ? 'AI가 메일함을 읽는 중...' : empty ? 'Gmail 연동하고 찾기' : '다시 분석하기'}
        </PrimaryBtn>
      </Dock>
    </Screen>
  )
}
