> 수업 당시 작성한 참고 문서입니다. 공개본 설정은 루트 README.md를 먼저 확인하세요.

# Lambda 엔드포인트 업데이트 가이드

## SAM Deploy 후 엔드포인트 설정

### 1. Lambda Function URL 확인

SAM deploy 완료 후 출력되는 Function URL들을 복사합니다:

```bash
sam deploy --guided

# 출력 예시:
# Outputs:
# GetSafeTrailsUrl: https://function.example.org
# GetSafePlacesUrl: https://function.example.org
# GetCrimeAreaUrl: https://function.example.org
# AnalyzePedestrianDataUrl: https://function.example.org
# GeminiChatUrl: https://function.example.org
```

### 2. config.js 업데이트 방법

#### 방법 A: 개별 Function URL 설정 (권장)

`ec2/static/js/config.js` 파일을 열고 각 엔드포인트를 직접 수정:

```javascript
const API_CONFIG = {
  ENDPOINTS: {
    getSafeTrails: 'https://function.example.org',
    getSafePlaces: 'https://function.example.org',
    getCrimeArea: 'https://function.example.org',
    analyzePedestrianData: 'https://function.example.org',
    geminiChat: 'https://function.example.org'
  }
};
```

#### 방법 B: API Gateway 사용 시 일괄 업데이트

API Gateway를 사용하는 경우, 브라우저 콘솔에서:

```javascript
// API Gateway 베이스 URL로 일괄 변경
API_CONFIG.updateBaseUrl('https://api.example.org/Prod');
```

또는 config.js에서:

```javascript
// 페이지 로드 시 자동 업데이트
document.addEventListener('DOMContentLoaded', function() {
  API_CONFIG.updateBaseUrl('https://api.example.org/Prod');
});
```

### 3. EC2에 업데이트된 파일 배포

```bash
# Windows에서 EC2로 업로드
scp -i your-key.pem ec2/static/js/config.js ec2-user@<EC2-IP>:/home/ec2-user/front/static/js/

# EC2에서 실행
ssh -i your-key.pem ec2-user@<EC2-IP>
sudo cp -f /home/ec2-user/front/static/js/config.js /opt/safe-return-frontend/static/js/
sudo systemctl restart safe-return-frontend
```

### 4. 동작 확인

브라우저에서 `https://www.example.org` 접속 후:

1. 개발자 도구 콘솔 열기 (F12)
2. Network 탭에서 API 요청 확인
3. Lambda Function URL로 요청이 가는지 확인

```javascript
// 콘솔에서 현재 설정 확인
console.log(API_CONFIG.ENDPOINTS);
```

## 엔드포인트별 기능

| 함수명 | 엔드포인트 | 설명 |
|--------|-----------|------|
| GetSafeTrails | `/api/getSafeTrails` | 안심귀갓길 조회 (x, y 좌표) |
| GetSafePlaces | `/api/getSafePlaces` | 안전시설 조회 (x, y 좌표) |
| GetCrimeArea | `/api/getCrimeArea` | 범죄 위험지역 조회 (x, y 좌표) |
| AnalyzePedestrianData | `/api/analyzePedestrianData` | 유동인구 분석 (district) |
| GeminiChat | `/api/gemini-chat` | AI 챗봇 (POST: message) |

## 트러블슈팅

### CORS 에러 발생 시

Lambda Function URL 설정에서 CORS 허용:

```yaml
# template.yaml
GetSafeTrailsFunction:
  Properties:
    FunctionUrlConfig:
      AuthType: NONE
      Cors:
        AllowOrigins:
          - "https://www.example.org"
        AllowMethods:
          - GET
          - POST
        AllowHeaders:
          - "*"
```

### 로컬 테스트

로컬에서 테스트 시 localhost 유지:

```javascript
// 개발 환경 감지
const isDevelopment = window.location.hostname === 'localhost';

if (isDevelopment) {
  // 로컬 개발용
  API_CONFIG.ENDPOINTS.getSafeTrails = 'http://localhost:3000/api/getSafeTrails';
  // ... 나머지도 localhost로
}
```

## 참고사항

- `index.js`는 자동으로 `API_ENDPOINTS`를 사용하도록 수정됨
- `API_ENDPOINTS`가 없으면 자동으로 `API_BASE_URL` fallback
- 하위 호환성 유지: 기존 코드는 수정 없이 동작
