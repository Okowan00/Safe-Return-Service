# 안심 귀갓길 안내 서비스

늦은 밤 집으로 돌아갈 때, 가까운 파출소가 어디에 있는지, 이 시간에 주변에 사람이 얼마나 다니는지 한 화면에서 확인할 수 있다면 어떨까요?

서울시 안심귀갓길, 경찰시설, 생활안전지도, 유동인구 데이터를 모아 **지도에서 주변 시설을 찾고 행정동별 통행 패턴을 비교할 수 있는 웹 서비스**를 만들었습니다. 사용자가 직접 귀갓길을 판단할 수 있도록 위치와 시간대별 정보를 제공합니다.

| 프로젝트 | 내용 |
| --- | --- |
| 개발 기간 | 2025년 2학기 · 클라우드웹서비스 |
| 팀 구성 | Frontend 2명 · Backend 2명 |
| 담당 역할 | Backend |
| 주요 기술 | Node.js · Express · MySQL · AWS Lambda · API Gateway · RDS · EC2 · AWS SAM |

## 지도에서 확인할 수 있는 정보

| 기준 위치 | 안심귀갓길 | 경찰시설 |
| :---: | :---: | :---: |
| ![기준 위치 핀](ec2/static/img/img1.png) | ![안심귀갓길 지점](ec2/static/img/img2.png) | ![주변 경찰시설](ec2/static/img/img3.png) |

- **주변 탐색** — 현재 위치를 기준으로 주변 정보를 불러옵니다. 지도를 이동하면 새 중심 좌표로 다시 조회합니다.
- **시설 구분** — 안심귀갓길 지점은 삼각형으로, 경찰시설은 파란 원으로 표시합니다. 생활안전지도 정보도 함께 확인할 수 있습니다.
- **유동인구 분석** — 행정동을 검색하면 관측 기록을 시간대와 요일별로 집계합니다. 휴대폰에서는 결과 창을 지도 아래에 배치해 지도를 가리지 않도록 했습니다.
- **챗봇** — 별도의 대화 화면에서 Gemini API를 통해 질문을 주고받습니다.

## 로컬에서 AWS로 옮기며 달라진 점

첫 버전에서는 로컬 Express 서버가 외부 공공데이터를 가공하고 결과를 JSON 파일로 캐싱했습니다. 지도에서 주변 지점을 찾을 때는 좌표가, 유동인구를 비교할 때는 행정동과 관측 시각이 필요했습니다. AWS로 옮기면서 이 두 조회 방식에 맞게 테이블을 나누고, 웹 화면 제공과 데이터 처리를 분리했습니다.

```mermaid
flowchart TD
    B["브라우저"] -->|화면 요청| W["EC2 · Nginx · Express"]
    B -->|지도 및 통계 요청| A["API Gateway"]
    A --> Q["조회·분석 Lambda"]
    Q -->|범위 조회와 집계| DB[("RDS · MySQL")]
    E["EventBridge 일정"] --> I["수집·갱신 Lambda"]
    P["공공데이터 API 4종"] -->|응답| I
    I -->|파싱 · 좌표 변환 · 일괄 저장| DB
    A --> C["챗봇 Lambda"]
    C --> G["Gemini API"]
```

| 구분 | 로컬 버전 | AWS 버전 |
| --- | --- | --- |
| 화면 제공 | Express 정적 파일 제공 | EC2에서 Nginx와 Express 사용 |
| API 처리 | Express 라우터와 서비스 모듈 | API Gateway에서 기능별 Lambda 호출 |
| 데이터 관리 | JSON 파일 캐싱 | RDS MySQL 테이블 5개에 저장 |
| 데이터 갱신 | 파일 단위 관리 | 예약 실행으로 외부 데이터 수집 및 일괄 저장 |

[수집 함수](lambda/functions/initializeData/index.js)는 네 가지 데이터 수집 작업을 병렬로 시작하고, 각 작업의 성공 여부를 따로 기록합니다. 예를 들어 경찰시설 좌표는 코드에서 EPSG:3857을 EPSG:4326으로 변환한 뒤 저장합니다. 공통 DB 연결과 배치 저장 로직은 [Lambda Layer](lambda/layers/nodejs/db.js)에서 관리합니다.

## 반경 5km 안의 지점은 어떻게 찾을까?

예를 들어 아래 요청은 위도 37.4804, 경도 126.9765를 기준으로 안심귀갓길을 조회합니다. 이 프로젝트의 요청 규약은 **x가 위도, y가 경도**입니다.

```http
GET /api/getSafeTrails?x=37.4804&y=126.9765
```

1. **후보 조회** — 기준점에서 남북·동서로 약 5km에 해당하는 사각형을 계산합니다. MySQL에서 경도와 위도에 각각 범위 조건을 적용하고 근사 거리순으로 최대 100개를 가져옵니다.
2. **거리 계산** — 사각형 모서리에 있는 지점은 원형 반경 밖에 있을 수 있습니다. Lambda에서 Haversine 공식으로 각 후보까지의 구면 거리를 계산합니다.
3. **결과 반환** — 거리를 미터 단위로 반올림하고 5,000m를 넘는 지점을 제외합니다. 남은 지점을 가까운 순으로 정렬해 개수와 목록을 반환합니다.

[조회 코드](lambda/functions/getSafeTrails/index.js) · [공통 거리 계산](lambda/layers/nodejs/utils.js) · [DB 구조와 ERD](DATABASE.md) · [테이블 정의](sql/schema.sql)

## API와 구현 위치

| 메서드 | 경로 | 기능 |
| --- | --- | --- |
| GET | [`/api/getSafeTrails`](lambda/functions/getSafeTrails/index.js) | 주변 안심귀갓길 조회 |
| GET | [`/api/getSafePlaces`](lambda/functions/getSafePlaces/index.js) | 주변 경찰시설 조회 |
| GET | [`/api/getCrimeArea`](lambda/functions/getCrimeArea/index.js) | 생활안전지도 정보 조회 |
| GET | [`/api/getPedestrianData`](lambda/functions/getPedestrianData/index.js) | 유동인구 기록 조회 |
| GET | [`/api/analyzePedestrianData`](lambda/functions/analyzePedestrianData/index.js) | 행정동별 유동인구 집계 |
| POST | [`/api/gemini`](lambda/functions/geminiChat/index.js) | 챗봇 요청 처리 |
| GET | [`/api/validateApiData`](lambda/functions/validateApiData/index.js) | 외부 데이터 응답 검증 |
| POST | [`/api/initializeData`](lambda/functions/initializeData/index.js) | 관리용 데이터 초기화 및 갱신 |

## 실행과 설정

이 저장소에는 팀 프로젝트의 AWS 버전 소스가 들어 있습니다. 기존 서비스의 인증 정보와 배포 주소는 예시 값으로 교체했습니다. 아래 내용은 공개본 기준이며 하위 폴더의 배포 기록은 개발 당시 환경을 설명합니다.

### 화면 확인

Node.js와 npm을 설치한 뒤 저장소 루트에서 실행합니다.

```bash
cd ec2
npm install
npm start
```

기본 주소는 `http://localhost:3000`입니다. 위 명령은 화면을 제공하는 서버만 실행합니다. 지도에는 [index.html](ec2/static/index.html)의 `YOUR_GOOGLE_MAPS_API_KEY`에 해당하는 브라우저용 키가 필요하며, 조회와 챗봇은 [config.js](ec2/static/js/config.js)에 별도로 구성한 API 주소를 연결해야 합니다. 실제 설정값은 로컬에서만 사용하세요.

### 백엔드 확인

- [template.yaml](template.yaml)에 함수, 공통 레이어, API 경로, 예약 실행 설정이 정의되어 있습니다. AWS SAM CLI로 저장소 루트에서 `sam build`를 실행합니다.
- [env.example.json](env.example.json)을 `env.json`으로 복사하고 필요한 값만 로컬에 입력합니다. 위치 조회에는 연결 가능한 테스트 MySQL과 [스키마](sql/schema.sql), 테스트 레코드가 필요합니다.
- Docker가 실행 중이라면 아래 명령으로 안심귀갓길 조회 함수를 호출할 수 있습니다.

```bash
sam local invoke GetSafeTrailsFunction -e events/test-get-safe-trails.json --env-vars env.json
```

**배포 전 주의** — 초기화 함수는 기존 테이블의 행을 삭제한 뒤 다시 적재합니다. 템플릿에는 주간 예약 실행이 활성화되어 있습니다. 실제 배포 전 테스트 DB를 분리하고, 관리용 API의 접근 권한과 외부 API의 암호화 통신 지원 여부를 확인하세요. 템플릿은 수업 당시 런타임을 기준으로 작성했습니다.

## 한계와 개선 방향

- **촘촘한 도심의 조회 누락** — 정밀 거리 계산 전에 100개로 후보를 제한합니다. 지점이 많은 지역에서는 실제로 더 가까운 시설이 누락될 수 있습니다. 같은 좌표에서 제한을 해제한 결과와 상위 10개 지점이 일치하는지 비교할 수 있습니다.
- **갱신 중 데이터 공백** — 기존 행을 지운 뒤 새로 저장하는 과정에서 오류가 나면 조회 결과가 비어 있을 수 있습니다. 별도 테이블에 먼저 적재한 후 건수와 좌표 범위를 검증하고 교체하는 방식을 검토할 수 있습니다.

---

`resources/`에는 개발 당시 참조한 공공데이터가 들어 있습니다. 연락처와 기기 식별값은 비웠고, 유동인구와 시설물 CSV는 일부만 수록했습니다. 현재 수집 함수는 이 파일 대신 외부 API에서 데이터를 읽습니다.

