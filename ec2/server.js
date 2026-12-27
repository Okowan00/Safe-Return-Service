/**
 * Safe Return Service Frontend Server
 * 
 * Nginx 리버스 프록시 뒤에서 실행
 * Nginx가 HTTPS 처리, 이 서버는 HTTP로 static 파일 제공
 */

const express = require('express');
const path = require('path');
const compression = require('compression');
const helmet = require('helmet');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// 보안 헤더 설정
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: [
        "'self'", 
        "'unsafe-inline'",
        "'unsafe-eval'",  // Google Maps callback을 위해 필요
        "https://dapi.kakao.com",
        "https://cdn.jsdelivr.net",
        "https://unpkg.com",
        "https://cdnjs.cloudflare.com",
        "https://code.jquery.com",
        "https://maps.googleapis.com",
        "https://*.execute-api.us-east-1.amazonaws.com",
        "https://*.execute-api.ap-northeast-2.amazonaws.com"
      ],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://maps.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:", "http:"],
      connectSrc: ["'self'", "https://*.execute-api.us-east-1.amazonaws.com", "https://*.execute-api.ap-northeast-2.amazonaws.com", "https:", "http:"]
    }
  }
}));

// CORS 활성화
app.use(cors({
  origin: [
    'https://www.example.org',
    'http://localhost:3000',
    'http://localhost:8080',
    'http://127.0.0.1:3000',
    'http://127.0.0.1:8080'
  ],
  credentials: true
}));

// Gzip 압축
app.use(compression());

// JSON 파싱
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// X-Forwarded-* 헤더 신뢰 (Nginx 프록시용)
app.set('trust proxy', true);

// 정적 파일 제공
app.use(express.static(path.join(__dirname, 'static'), {
  maxAge: '1d',
  etag: true,
  lastModified: true
}));

// 헬스체크 엔드포인트 (로드밸런서/모니터링용)
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// SPA 라우팅 - 모든 경로를 index.html로
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'static', 'index.html'));
});

// 에러 핸들러
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// 서버 시작
app.listen(PORT, () => {
  console.log(`🚀 Frontend server running on port ${PORT}`);
  console.log(`📁 Serving static files from: ${path.join(__dirname, 'static')}`);
  console.log(`🔒 Expecting Nginx reverse proxy for HTTPS`);
  console.log(`💚 Health check: http://localhost:${PORT}/health`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, closing server...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, closing server...');
  process.exit(0);
});
