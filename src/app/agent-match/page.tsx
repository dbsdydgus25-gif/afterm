'use client'

// 에프텀 행정사 매칭 — 요청 접수
// 디지털 유산 관련 국내 법 부재로 회사가 직접 대행할 수 없는 영역은
// 법적 권한을 가진 행정사에게 연결한다. 에프텀 직접 대행(/apply)과 병행 운영.

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Screen, Body, Dock, PrimaryBtn, BackBtn, StepLabel, Question } from '../apply/_components'

type Category = 'inheritance' | 'pension' | 'insurance' | 'telecom' | 'digital' | 'etc'

const CATEGORIES: { key: Category; label: string; desc: string }[] = [
  { key: 'inheritance', label: '상속 재산 조회·정리', desc: '금융·부동산·자동차 상속 절차' },
  { key: 'pension', label: '유족연금·유족급여', desc: '국민연금·공무원연금 청구' },
  { key: 'insurance', label: '사망보험금 청구', desc: '생명보험·상해보험 청구 서류' },
  { key: 'telecom', label: '통신·구독 해지', desc: '고인 명의 통신·유료 구독 정리' },
  { key: 'digital', label: '디지털 계정·유산', desc: 'SNS·메신저·클라우드 계정 정리' },
  { key: 'etc', label: '기타', desc: '위에 해당하지 않는 행정 업무' },
]

const BUDGETS = ['10만원 이하', '10~30만원', '30~50만원', '50만원 이상', '상담 후 결정']

type Step = 'category' | 'region' | 'detail' | 'done'

export default function AgentMatchPage() {
  const router = useRouter()
  const supabase = createClient()

  const [checking, setChecking] = useState(true)
  const [step, setStep] = useState<Step>('category')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const [category, setCategory] = useState<Category | null>(null)
  const [region, setRegion] = useState('')
  const [description, setDescription] = useState('')
  const [budget, setBudget] = useState('')
  const [contact, setContact] = useState('')

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) { router.replace('/login?next=/agent-match'); return }
      setChecking(false)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const goBack = useCallback(() => {
    setError('')
    if (step === 'category') { router.back(); return }
    if (step === 'region') { setStep('category'); return }
    if (step === 'detail') { setStep('region'); return }
  }, [step, router])

  const submit = useCallback(async () => {
    if (!category || !region.trim()) return
    setSaving(true)
    setError('')
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setSaving(false); router.replace('/login?next=/agent-match'); return }

    const { error: insertErr } = await supabase.from('agent_requests').insert({
      user_id: user.id,
      category,
      region: region.trim(),
      description: description.trim() || null,
      budget: budget || null,
      contact: contact.trim() || null,
    })
    setSaving(false)
    if (insertErr) { setError('접수 중 오류가 발생했어요. 잠시 후 다시 시도해주세요.'); return }
    setStep('done')
  }, [category, region, description, budget, contact, router, supabase])

  if (checking) return null

  /* ── 완료 ── */
  if (step === 'done') {
    return (
      <Screen>
        <Body>
          <div style={{ textAlign: 'center', paddingTop: 60 }}>
            <div style={{
              width: 88, height: 88, borderRadius: 28, background: '#EBF3FF',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 24px', fontSize: 40,
            }}>📋</div>
            <h2 style={{ fontSize: 24, fontWeight: 800, color: '#111827', letterSpacing: '-0.03em', margin: '0 0 12px' }}>
              행정사 매칭을 접수했어요
            </h2>
            <p style={{ fontSize: 14, color: '#6B7280', lineHeight: 1.7, margin: 0 }}>
              담당자가 요청 내용을 검토한 뒤<br />
              지역·분야에 맞는 행정사를 연결해드립니다.<br />
              연결이 확정되면 알림으로 안내드릴게요.
            </p>
            <div style={{
              marginTop: 28, padding: 16, borderRadius: 14,
              background: '#F9FAFB', border: '1px solid #F0F0F0',
              fontSize: 12, color: '#9CA3AF', lineHeight: 1.7, textAlign: 'left',
            }}>
              행정사 수임료는 행정사와 직접 협의해 결정되며, 에프텀은 연결까지를 담당합니다.
              연락처는 매칭이 확정된 행정사에게만 전달됩니다.
            </div>
          </div>
        </Body>
        <Dock>
          <PrimaryBtn onClick={() => router.push('/home')}>홈으로</PrimaryBtn>
        </Dock>
      </Screen>
    )
  }

  /* ── 1. 분야 ── */
  if (step === 'category') {
    return (
      <Screen>
        <Body>
          <div style={{ marginBottom: 24 }}><BackBtn onClick={goBack} /></div>
          <StepLabel label="행정사 매칭 · 1/3" />
          <Question
            label={'어떤 일을\n도움받고 싶으신가요?'}
            sub="법적 권한이 필요한 행정 업무는 행정사에게 연결해드립니다."
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {CATEGORIES.map(c => {
              const on = category === c.key
              return (
                <button key={c.key} onClick={() => { setCategory(c.key); setStep('region') }} style={{
                  width: '100%', textAlign: 'left', cursor: 'pointer',
                  padding: '18px 20px', borderRadius: 14,
                  border: `1.5px solid ${on ? '#2563EB' : '#E5E9EF'}`,
                  background: on ? '#F5F9FF' : '#fff',
                  fontFamily: 'inherit',
                }}>
                  <div style={{ fontSize: 15, fontWeight: 700, color: '#111827', marginBottom: 4 }}>{c.label}</div>
                  <div style={{ fontSize: 12, color: '#9CA3AF' }}>{c.desc}</div>
                </button>
              )
            })}
          </div>
        </Body>
      </Screen>
    )
  }

  /* ── 2. 지역 ── */
  if (step === 'region') {
    return (
      <Screen>
        <Body>
          <div style={{ marginBottom: 24 }}><BackBtn onClick={goBack} /></div>
          <StepLabel label="행정사 매칭 · 2/3" />
          <Question
            label={'어느 지역이\n편하신가요?'}
            sub="가까운 지역의 행정사를 우선 연결합니다."
          />
          <input
            value={region}
            onChange={e => setRegion(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && region.trim() && setStep('detail')}
            placeholder="예: 경기 평택시"
            autoFocus
            style={inputStyle}
          />
        </Body>
        <Dock>
          <PrimaryBtn onClick={() => setStep('detail')} disabled={!region.trim()}>다음</PrimaryBtn>
        </Dock>
      </Screen>
    )
  }

  /* ── 3. 상세 ── */
  return (
    <Screen>
      <Body>
        <div style={{ marginBottom: 24 }}><BackBtn onClick={goBack} /></div>
        <StepLabel label="행정사 매칭 · 3/3" />
        <Question label={'상황을\n알려주세요'} sub="자세할수록 맞는 행정사를 찾기 쉬워요. 비워두셔도 됩니다." />

        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div>
            <Label>어떤 상황인가요?</Label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              rows={5}
              placeholder="예: 아버지 사망 후 통신사 3곳과 유료 구독 해지가 필요합니다."
              style={{ ...inputStyle, resize: 'none', lineHeight: 1.6 }}
            />
          </div>

          <div>
            <Label>희망 예산 <Optional /></Label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {BUDGETS.map(b => (
                <button key={b} onClick={() => setBudget(budget === b ? '' : b)} style={chipStyle(budget === b)}>{b}</button>
              ))}
            </div>
          </div>

          <div>
            <Label>연락처 <Optional /></Label>
            <input
              value={contact}
              onChange={e => setContact(e.target.value)}
              inputMode="tel"
              placeholder="010-0000-0000"
              style={inputStyle}
            />
            <p style={{ fontSize: 12, color: '#9CA3AF', margin: '8px 0 0', lineHeight: 1.6 }}>
              매칭이 확정된 행정사에게만 전달됩니다.
            </p>
          </div>

          {error && <p style={{ fontSize: 13, color: '#DC2626', fontWeight: 600, margin: 0 }}>{error}</p>}
        </div>
      </Body>
      <Dock>
        <PrimaryBtn onClick={submit} disabled={saving}>
          {saving ? '접수 중...' : '행정사 매칭 요청하기'}
        </PrimaryBtn>
      </Dock>
    </Screen>
  )
}

function Label({ children }: { children: React.ReactNode }) {
  return <div style={{ fontSize: 13, fontWeight: 700, color: '#374151', marginBottom: 8 }}>{children}</div>
}

function Optional() {
  return <span style={{ fontSize: 12, fontWeight: 500, color: '#9CA3AF' }}>선택</span>
}

const inputStyle: React.CSSProperties = {
  width: '100%', boxSizing: 'border-box', padding: '16px 18px', borderRadius: 14,
  border: '1.5px solid #E5E9EF', background: '#fff',
  fontSize: 15, outline: 'none', color: '#111827', fontFamily: 'inherit',
}

function chipStyle(active: boolean): React.CSSProperties {
  return {
    padding: '11px 16px', borderRadius: 999, fontSize: 13, fontWeight: 700, cursor: 'pointer',
    border: `1.5px solid ${active ? '#2563EB' : '#E5E9EF'}`,
    background: active ? '#EBF3FF' : '#fff',
    color: active ? '#2563EB' : '#374151',
    fontFamily: 'inherit',
  }
}
