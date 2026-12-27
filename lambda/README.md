> 수업 당시 작성한 참고 문서입니다. 공개본 설정은 루트 README.md를 먼저 확인하세요.

# Safe Return Service - Lambda 배포

AWS SAM 기반 안심 귀갓길 서비스 Lambda 함수 프로젝트입니다.

## 프로젝트 구조

```
lambda/
├── layers/                    # 공통 레이어
│   └── nodejs/
│       ├── db.js             # RDS MySQL 연결 유틸리티
│       ├── response.js       # HTTP 응답 헬퍼
│       ├── utils.js          # 공통 유틸리티 함수
│       └── package.json      # 공통 의존성
├── functions/                 # Lambda 함수들
│   ├── getSafeTrails/        # 안심귀갓길 조회
│   ├── getSafePlaces/        # 안전시설 조회
│   ├── getCrimeArea/         # 범죄지역 조회
│   ├── getPedestrianData/    # 유동인구 데이터 조회
│   ├── analyzePedestrianData/ # 유동인구 데이터 분석
│   └── geminiChat/           # Gemini AI 챗봇
template.yaml                  # SAM 템플릿
samconfig.toml                # SAM 설정
```

## 필수 준비사항

### 1. AWS 리소스
- **RDS MySQL 인스턴스**: 데이터베이스가 생성되어 있어야 합니다
- **VPC 및 서브넷**: Lambda가 RDS에 접근할 수 있는 Private 서브넷
- **Security Group**: Lambda와 RDS 간 통신을 허용하는 보안 그룹

### 2. API 키
- **Gemini API Key**: Google Gemini API 키

### 3. 데이터베이스 초기화
`sql/schema.sql` 파일을 사용하여 RDS에 테이블을 생성하세요:

```bash
mysql -h <RDS_ENDPOINT> -u <USERNAME> -p < sql/schema.sql
```

### 4. 데이터 마이그레이션
레거시 JSON 데이터를 RDS로 마이그레이션해야 합니다. 
`resources/` 폴더의 JSON 파일들을 RDS 테이블로 임포트하세요.

## 배포 방법

### 1. 의존성 설치

```bash
# 공통 레이어 의존성 설치
cd lambda/layers/nodejs
npm install
cd ../../..

# Gemini 함수 의존성 설치
cd lambda/functions/geminiChat
npm install
cd ../../..
```

### 2. SAM 빌드

```bash
sam build
```

### 3. SAM 배포 (첫 배포)

```bash
sam deploy --guided
```

다음 파라미터를 입력하세요:
- **Stack Name**: `safe-return-service-dev`
- **AWS Region**: 예) `ap-northeast-2`
- **Environment**: `dev`
- **GeminiApiKey**: Gemini API 키
- **RDSHost**: RDS 엔드포인트 (예: `database.example.org`)
- **RDSUser**: RDS 사용자명 (기본값: `admin`)
- **RDSPassword**: RDS 비밀번호
- **RDSDatabase**: 데이터베이스 이름 (기본값: `safe_trail_db`)
- **RDSPort**: RDS 포트 (기본값: `3306`)
- **VpcId**: VPC ID
- **SubnetIds**: 서브넷 ID 목록 (쉼표로 구분)
- **SecurityGroupIds**: 보안 그룹 ID 목록 (쉼표로 구분)

### 4. 이후 배포

```bash
sam deploy --config-env dev
```

## API 엔드포인트

배포 후 출력되는 API Gateway URL을 확인하세요:

```
https://{api-id}.execute-api.{region}.amazonaws.com/dev/
```

### 사용 가능한 엔드포인트

1. **안심귀갓길 조회**
   - `GET /api/getSafeTrails?x={경도}&y={위도}`

2. **안전시설 조회**
   - `GET /api/getSafePlaces?x={경도}&y={위도}`

3. **범죄지역 조회**
   - `GET /api/getCrimeArea?x={경도}&y={위도}`

4. **유동인구 데이터 조회**
   - `GET /api/getPedestrianData?district={행정동명}` (district 생략 시 목록 반환)

5. **유동인구 데이터 분석**
   - `GET /api/analyzePedestrianData?district={행정동명}`

6. **Gemini AI 챗봇**
   - `POST /api/gemini`

## 로컬 테스트

### 1. SAM Local API 시작

```bash
sam local start-api --port 3000
```

### 2. 테스트 이벤트 실행

```bash
sam local invoke GetSafeTrailsFunction -e events/test-get-safe-trails.json
```

## 로그 확인

```bash
# 실시간 로그 확인
sam logs --tail --stack-name safe-return-service-dev

# 특정 함수 로그 확인
sam logs -n GetSafeTrailsFunction --tail
```

## 삭제

```bash
sam delete --stack-name safe-return-service-dev
```

## 주의사항

1. **VPC 설정**: Lambda가 RDS에 접근하려면 올바른 VPC 설정이 필수입니다
2. **보안 그룹**: Lambda와 RDS 간 MySQL 포트(3306)가 열려있어야 합니다
3. **NAT Gateway**: Gemini API 호출을 위해 Lambda는 인터넷 접근이 필요합니다 (NAT Gateway 또는 VPC 엔드포인트)
4. **비용**: NAT Gateway와 Lambda 실행 시간에 따라 비용이 발생합니다

## 트러블슈팅

### RDS 연결 실패
- 보안 그룹 규칙 확인
- Lambda와 RDS가 같은 VPC에 있는지 확인
- RDS 엔드포인트와 포트 확인

### Gemini API 타임아웃
- Lambda 타임아웃 설정 확인 (현재 60초)
- VPC의 인터넷 연결 확인 (NAT Gateway)

### 빌드 실패
- Node.js 버전 확인 (20.x 권장)
- 의존성 설치 확인
