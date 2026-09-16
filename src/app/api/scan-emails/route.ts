// 에프텀 — AI 이메일 스캔 (내 데이터 자산 분석)
// Gmail을 읽어 구독·과금 중인 디지털 자산을 AI가 5개 카테고리로 분류한다.
// 로직은 기존 MVP(94e0771)에서 검증된 것을 그대로 가져오되,
// 결과를 digital_assets 테이블에 저장하도록 확장했다.

import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'
import { createClient } from '@/lib/supabase/server'
import { aiRateLimiter } from '@/lib/ratelimit'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

const GMAIL = 'https://gmail.googleapis.com/gmail/v1/users/me'
const MAX_PER_DOMAIN = 10

export type AssetCategory = '통신' | '유료구독' | '클라우드' | 'SNS' | '기타'

const SCAN_PROMPT = (emailTexts: string, userIntent?: string) => `
당신은 사용자의 디지털 자산 정리를 돕는 AI입니다.
이메일을 분석해서 **진짜로 중요한 디지털 자산**만 추출하세요.

${userIntent ? `[사용자 요청 — 최우선 적용]
"${userIntent}"
→ 이 요청에 맞는 카테고리/조건만 추출하세요.` : ''}

【추출 대상 — 5개 카테고리 전부를 빠짐없이 훑으세요】
이 서비스의 목적은 "돈 나가는 것 찾기"가 아니라 **"이 사람 앞으로 살아있는 계정 전부 찾기"** 입니다.
유료가 아니어도 계정이 존재하면 반드시 포함하세요.

1. 통신 — 매월 요금이 청구되는 통신/인터넷 서비스 (SKT, KT, LG U+, 알뜰폰, 인터넷 등)
2. 유료구독 — 정기 결제되는 유료 구독 서비스
   ★ 현실적인 정기 결제액(영수증/결제안내)이 명시된 것만 이 카테고리에 넣으세요.
3. 클라우드 — 데이터·파일이 저장된 클라우드 서비스 (유료/무료 모두)
4. SNS — 계정이 살아있는 소셜/커뮤니티 서비스
   ★ **로그인 알림·보안 알림·가입 환영 메일이 왔다는 것 자체가 "계정이 살아있다"는 증거입니다.**
     결제가 없어도 반드시 추출하세요. (Instagram, Facebook, X, 카카오, 네이버, 틱톡, 링크드인 등)
5. 기타 — 가입은 되어 있으나 매월 발생하는 요금이 없는 무료 계정
   ★ **무료라서 사소해 보여도 버리지 마세요.** 이 카테고리를 비워두면 안 됩니다.

【해지된 서비스 — 빼지 말고 표시하세요】
"구독 취소 / 해지 완료 / 환불" 메일이 있으면 **그 서비스도 배열에 포함하되 is_active: false** 로 표시하세요.
해지 사실을 아는 것 자체가 사용자에게 필요한 정보입니다. 절대 배열에서 빼지 마세요.

【제외 — 이것만 빼세요】
- 쇼핑몰 1회성 구매, 배달, 인앱 1회 결제 (정기결제가 아닌 단건)
- 스팸/광고/프로모션 메일
- 금융(은행/증권/보험) — 별도 관리 필요

【규칙】
★ category는 반드시 "통신","유료구독","클라우드","SNS","기타" 중 하나.
★ 결제액 증거를 못 찾았으면 "유료구독"으로 분류하지 말고, 성격에 맞게 "SNS"/"클라우드"/"기타"로 넣으세요.
   — 분류가 애매하다고 **버리는 것이 아니라** "기타"에 넣는 것이 맞습니다.
★ 할루시네이션 금지: 위 예시(SKT, Netflix 등)를 실제 데이터인 것처럼 지어내지 마세요.
   반드시 아래 [이메일 내용] 원문에서 실제로 발견된 사실만 추출하고, 없으면 빈 배열 [] 을 반환하세요.

[출력 — JSON 배열만, 마크다운 블록 없이]
[
  {
    "service": "서비스 이름",
    "account_id": "발견된 이메일/아이디 (없으면 빈 문자열)",
    "cost": "월 결제금액 (예: 14,900원) 또는 증거 없으면 '무료'",
    "is_paid": true,
    "is_active": true,
    "renew_date": "다음 갱신일 또는 최근 메일 날짜 (없으면 '기록 없음')",
    "category": "통신 | 유료구독 | 클라우드 | SNS | 기타",
    "notes": "특이사항 (없으면 빈 문자열)"
  }
]

이메일 내용:
${emailTexts}
`

async function gmailGet(token: string, path: string) {
  const res = await fetch(`${GMAIL}${path}`, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) throw new Error(`Gmail API ${path} → ${res.status}: ${await res.text()}`)
  return res.json()
}

function decodeBase64(data: string): string {
  try {
    return Buffer.from(data.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf-8')
  } catch {
    return ''
  }
}

// text/plain 우선, 없으면 html 태그 제거해서 사용
function extractBody(payload: any): string {
  if (!payload) return ''
  if (payload.body?.data) return decodeBase64(payload.body.data).slice(0, 800)
  if (payload.parts) {
    const plain = payload.parts.find((p: any) => p.mimeType === 'text/plain')
    if (plain?.body?.data) return decodeBase64(plain.body.data).slice(0, 800)
    const html = payload.parts.find((p: any) => p.mimeType === 'text/html')
    if (html?.body?.data) {
      return decodeBase64(html.body.data).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 600)
    }
  }
  return ''
}

// 의도에 따라 검색 쿼리를 바꾼다. 마지막에 해지 확인 쿼리를 항상 덧붙인다.
function buildQueries(userIntent?: string): string[] {
  const it = (userIntent || '').toLowerCase()
  let queries: string[]

  if (it.includes('클라우드') || it.includes('데이터')) {
    queries = [
      `newer_than:12m (cloud OR 드라이브 OR drive OR 아이클라우드 OR icloud OR 원드라이브 OR "google one" OR "구글 원") -("1회성" OR "일시불")`,
      `newer_than:12m ("가입을 환영합니다" OR "welcome to") (cloud OR 드라이브 OR drive OR icloud OR 원드라이브)`,
    ]
  } else if (it.includes('ott') || it.includes('넷플릭스') || it.includes('스트리밍')) {
    queries = [
      `newer_than:12m (netflix OR 넷플릭스 OR 디즈니 OR 티빙 OR tving OR 왓챠 OR 쿠팡플레이 OR wavve OR 웨이브 OR "youtube premium" OR "유튜브 프리미엄") -("1회성" OR "일시불")`,
    ]
  } else if (it.includes('sns') || it.includes('소셜')) {
    queries = [
      `newer_than:12m (instagram OR twitter OR tiktok OR linkedin OR facebook OR threads OR 인스타 OR 트위터 OR 틱톡) (가입 OR welcome OR 로그인 OR 알림 OR 인증)`,
      `newer_than:12m ("가입을 환영합니다" OR "welcome to" OR "계정 생성" OR "새로운 로그인") -label:promotions -("뉴스레터" OR "광고")`,
    ]
  } else if (it.includes('음악')) {
    queries = [`newer_than:12m (spotify OR flo OR melon OR 멜론 OR 바이브 OR 지니뮤직 OR "apple music" OR "youtube music")`]
  } else if (it.includes('게임')) {
    queries = [`newer_than:12m (steam OR "xbox game pass" OR nintendo OR playstation OR "EA play" OR 넥슨 OR 엔씨소프트)`]
  } else {
    // 기본 — 정기결제 + 영수증 + 가입환영
    queries = [
      `newer_than:12m ("정기 결제" OR 구독 OR subscription OR recurring) -("1회성" OR 단건)`,
      `newer_than:12m (receipt OR 영수증 OR invoice OR "payment successful" OR 결제 OR "결제 완료") (월간 OR monthly OR renew OR 갱신) -("주문이 완료" OR "배송이 시작" OR "배달")`,
      `newer_than:12m ("가입을 환영합니다" OR "welcome to") -label:promotions -("뉴스레터" OR "소식지" OR "광고")`,
    ]
  }

  // 해지 여부 판단용 — 항상 포함
  queries.push(`newer_than:12m ("구독 취소" OR 해지 OR 환불 OR cancelled OR refunded OR "subscription canceled" OR "이용권 해지") -label:promotions`)
  return queries
}

async function scanGmail(token: string, userIntent?: string) {
  const seenIds = new Set<string>()
  const domainCount = new Map<string, number>()
  const bodies: string[] = []
  let inboxCount = 0
  let lastError = ''

  const extractDomain = (from: string) => {
    const m = from.match(/@([\w.-]+)/)
    return m ? m[1].toLowerCase() : from.toLowerCase().slice(0, 20)
  }

  const getMeta = async (id: string) => {
    try {
      const data = await gmailGet(token, `/messages/${id}?format=full`)
      const hs: { name: string; value: string }[] = data.payload?.headers ?? []
      const pick = (n: string) => hs.find(h => h.name === n)?.value ?? ''
      const from = pick('From')
      return {
        text: `제목: ${pick('Subject')}\n발신자: ${from}\n날짜: ${pick('Date')}\n본문요약: ${data.snippet ?? ''}\n본문: ${extractBody(data.payload)}`,
        domain: extractDomain(from),
      }
    } catch {
      return null
    }
  }

  for (const q of buildQueries(userIntent)) {
    try {
      const data = await gmailGet(token, `/messages?maxResults=40&q=${encodeURIComponent(q)}`)
      const msgs: { id: string }[] = data.messages ?? []
      inboxCount += msgs.length

      const results = await Promise.all(
        msgs.slice(0, 25).filter(m => !seenIds.has(m.id)).map(m => {
          seenIds.add(m.id)
          return getMeta(m.id)
        })
      )

      for (const r of results) {
        if (!r) continue
        // 같은 서비스 메일이 대량으로 쌓이는 것을 막는다
        const cnt = domainCount.get(r.domain) ?? 0
        if (cnt >= MAX_PER_DOMAIN) continue
        domainCount.set(r.domain, cnt + 1)
        bodies.push(r.text)
      }
    } catch (e) {
      lastError = String(e)
    }
  }

  return { emailTexts: bodies.join('\n---\n'), inboxCount, error: lastError || undefined }
}

export async function POST(req: NextRequest) {
  try {
    // 요금 폭탄 방지 — IP당 시간 10회
    const ip = req.headers.get('x-forwarded-for') ?? '127.0.0.1'
    const { success } = await aiRateLimiter.limit(ip)
    if (!success) {
      return NextResponse.json({ error: '분석 한도(시간당 10회)를 초과했어요. 잠시 후 다시 시도해주세요.' }, { status: 429 })
    }

    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await req.json().catch(() => ({}))
    let providerToken: string | undefined = body?.providerToken
    const userIntent: string | undefined = body?.userIntent

    // 클라이언트 토큰이 없으면 저장된 refresh token으로 갱신 시도
    if (!providerToken) {
      const { data: profile } = await supabase
        .from('profiles').select('gmail_refresh_token').eq('id', user.id).single()
      const refreshToken = profile?.gmail_refresh_token
      const clientId = process.env.GOOGLE_CLIENT_ID
      const clientSecret = process.env.GOOGLE_CLIENT_SECRET

      if (refreshToken && clientId && clientSecret) {
        try {
          const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
              client_id: clientId, client_secret: clientSecret,
              refresh_token: refreshToken, grant_type: 'refresh_token',
            }),
          })
          if (tokenRes.ok) providerToken = (await tokenRes.json()).access_token
        } catch { /* 갱신 실패 시 아래 재연동 안내로 넘어간다 */ }
      }
    }

    if (!providerToken) {
      return NextResponse.json({ requires_auth: true, message: 'Gmail 연동이 필요해요.' }, { status: 400 })
    }

    const scan = await scanGmail(providerToken, userIntent)

    // 권한 부족·만료면 연동 상태를 초기화해 클라이언트와 어긋나지 않게 한다
    if (scan.error && /insufficient authentication scopes|invalid_grant|403|401/.test(scan.error)) {
      await supabase.from('profiles')
        .update({ gmail_connected: false, gmail_refresh_token: null }).eq('id', user.id)
      return NextResponse.json({
        requires_auth: true,
        message: 'Gmail 연동 권한이 부족하거나 만료됐어요. 다시 연동해주세요.',
      }, { status: 400 })
    }

    if (!scan.emailTexts || scan.inboxCount === 0) {
      return NextResponse.json({ items: [], message: '분석할 만한 구독·결제 메일을 찾지 못했어요.' })
    }

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: SCAN_PROMPT(scan.emailTexts, userIntent) }],
      temperature: 0.1,
    })

    const raw = completion.choices[0]?.message?.content ?? '[]'
    const cleaned = raw.replace(/```json|```/g, '').trim()

    let items: any[]
    try {
      items = JSON.parse(cleaned)
      if (!Array.isArray(items)) items = []
    } catch {
      return NextResponse.json({ error: 'AI 분석 결과 형식이 올바르지 않아요.' }, { status: 500 })
    }

    const VALID: AssetCategory[] = ['통신', '유료구독', '클라우드', 'SNS', '기타']
    const rows = items
      .filter(it => it?.service && VALID.includes(it.category))
      .map(it => ({
        user_id: user.id,
        service: String(it.service).slice(0, 100),
        account_id: it.account_id || null,
        cost: it.cost || null,
        is_paid: !!it.is_paid,
        is_active: it.is_active !== false,
        renew_date: it.renew_date || null,
        category: it.category as AssetCategory,
        notes: it.notes || null,
      }))

    if (rows.length > 0) {
      // 재스캔 시 같은 서비스는 갱신 (unique(user_id, service, category))
      await supabase.from('digital_assets')
        .upsert(rows, { onConflict: 'user_id,service,category' })
    }

    return NextResponse.json({ items: rows, scanned: scan.inboxCount })
  } catch (e: any) {
    console.error('[scan-emails]', e)
    return NextResponse.json({ error: e?.message || '서버 오류가 발생했어요.' }, { status: 500 })
  }
}
