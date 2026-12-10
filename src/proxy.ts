// 2026-12-10 대표 지시 "에프텀 좀 지금 서비스 중단 되었다고 하고 막아놔야해 그리고 검색해도 안뜨게 해줘 … 문의 전화가 오네"
// 모든 화면을 '서비스 중단' 안내 한 장으로 바꾼다. 같은 날 대표 "에프텀 뭐 검색해도 나오게 해도 되는데 서비스 중단 이렇게 띄워 그냥" → 검색 차단은 빼고(200, noindex 없음) 검색 결과에도 중단 안내가 보이게.
// 운영자용(/admin, /admin-login, /auth)과 /api 는 그대로 둔다 — 남은 데이터 확인·정리용.
// 원래 이 파일은 로그인 세션 확인·관리자 통과용이었다(커밋 186f73b 의 src/proxy.ts) — 일반 화면은 모두 막히므로 관리자 통과만 남김.
// 되돌리기: 186f73b 의 src/proxy.ts 로 되돌려 배포.
import { NextResponse, type NextRequest } from 'next/server'

const OPEN = /^\/(admin|admin-login|auth|api)(\/|$)/

const PAGE = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="에프텀 서비스가 중단되었습니다. 새로운 신청과 상담을 받지 않습니다."><title>에프텀 서비스 중단 안내</title><link rel="canonical" href="https://www.afterm.co.kr/">
<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#F5F6F8;font-family:-apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;color:#1A1B1E}
main{max-width:420px;margin:24px;padding:40px 28px;background:#fff;border-radius:20px;text-align:center}
h1{margin:0 0 16px;font-size:20px;font-weight:600;word-break:keep-all}p{margin:0 0 12px;font-size:15px;line-height:1.6;color:#4A4D55;word-break:keep-all}a{color:#1A1B1E}</style></head>
<body><main><h1>에프텀 서비스가 중단되었습니다</h1>
<p>그동안 에프텀을 이용해 주셔서 감사합니다.<br>현재 모든 서비스 제공이 중단되어 새로운 신청과 상담을 받지 않습니다.</p>
<p>이용 기록·개인정보 관련 문의는<br><a href="mailto:afterm001@gmail.com">afterm001@gmail.com</a> 으로 보내 주세요.</p></main></body></html>`

export function proxy(req: NextRequest) {
  // 대표 "구글은 심지어 vercel 이걸로 떠있더라": 예전 주소(afterm.vercel.app)로 오면 정식 주소로 영구 이동 → 검색도 정식 주소로 합쳐진다
  if (req.headers.get('host') === 'afterm.vercel.app') return NextResponse.redirect(new URL(req.nextUrl.pathname, 'https://www.afterm.co.kr'), 308)
  if (OPEN.test(req.nextUrl.pathname)) {
    return NextResponse.next({ request: { headers: req.headers } })
  }
  return new NextResponse(PAGE, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico|robots.txt).*)'] }
