export default function Home() {
  return (
    <div style={{
      minHeight: '100dvh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#F8F9FB',
      padding: '24px',
      textAlign: 'center',
      fontFamily: "'Pretendard Variable', Pretendard, -apple-system, sans-serif",
    }}>
      <div style={{ fontSize: 56, marginBottom: 20 }}>🌿</div>
      <h1 style={{
        fontSize: 24, fontWeight: 800, color: '#111',
        marginBottom: 12, letterSpacing: '-0.02em',
      }}>
        서비스가 일시 중단되었습니다
      </h1>
      <p style={{
        fontSize: 15, color: '#6B7280', lineHeight: 1.7,
        maxWidth: 320, marginBottom: 32,
      }}>
        이용해 주셔서 감사합니다.<br />
        현재 서비스 점검 및 개선 작업으로 인해<br />
        일시적으로 서비스를 중단하고 있습니다.<br /><br />
        불편을 드려 대단히 죄송합니다.
      </p>
      <div style={{
        background: '#fff', borderRadius: 14,
        border: '1px solid #E5E7EB',
        padding: '16px 24px',
        fontSize: 13, color: '#9CA3AF',
        lineHeight: 1.6,
      }}>
        문의사항: <a href="mailto:afterm001@gmail.com" style={{ color: '#1B2B4B', fontWeight: 700, textDecoration: 'none' }}>afterm001@gmail.com</a>
      </div>
    </div>
  )
}
