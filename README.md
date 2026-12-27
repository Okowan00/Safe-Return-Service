# 안심 귀갓길 안내 서비스 (Safe Return Service)

> 공공데이터와 AWS를 활용한 위치 기반 안심 귀갓길 안내 서비스

**[▶ 서비스 시연 영상 바로가기 (1분 17초)](https://youtu.be/EsB8x_Gq4mQ)**

<br>

## 01. 프로젝트 소개

늦은 밤 집으로 돌아갈 때 가장 빠른 길이 항상 가장 걷고 싶은 길은 아닙니다.

가까운 곳에 경찰시설이 있는지, 주변에 안심귀갓길이 조성되어 있는지, 해당 시간대에 얼마나 많은 사람이 다니는지 등의 정보도 귀갓길을 선택하는 중요한 기준이 될 수 있습니다.

이러한 정보들을 한눈에 확인할 수 있도록 여러 기관에서 제공하는 공공데이터를 수집하고 가공하여 지도 위에 시각화하는 웹 서비스를 개발했습니다.

| 구분 | 내용 |
| --- | --- |
| 개발 기간 | 2025년 2학기 |
| 프로젝트 | 클라우드웹서비스 팀 프로젝트 |
| 개발 인원 | 4명 (Frontend 2명 / Backend 2명) |
| 담당 역할 | Backend |
| 개발 환경 | Local → AWS |

※ 본 프로젝트는 개발 당시 AWS 환경에서 배포 및 시연을 완료했습니다. 현재 공개 저장소에서는 보안을 위해 인증 정보 및 배포 주소를 예시 값으로 대체했습니다. 실제 동작 과정은 상단 시연 영상에서 확인하실 수 있습니다.

<br>

## 02. 주요 기능

| 위치 기반 지도 탐색 | 안심귀갓길 조회 | 경찰시설 조회 |
| :---: | :---: | :---: |
| ![위치 기반 지도](ec2/static/img/img1.png) | ![안심귀갓길](ec2/static/img/img2.png) | ![경찰시설](ec2/static/img/img3.png) |

### 위치 기반 지도 서비스

- 사용자 현재 위치 기반 지도 표시
- 지도 중심 좌표 변경에 따른 주변 데이터 갱신
- 반경 5km 이내의 안심귀갓길 및 안전시설 조회
- 시설 유형에 따른 마커 구분 및 시각화

### 유동인구 분석

- 행정동별 유동인구 데이터 조회
- 시간대별·요일별 평균 방문자 수 분석
- 동일 자치구 내 행정동별 유동인구 비교

### AI 챗봇

- Gemini API 기반 대화형 서비스 제공
- 사용자 질문에 대한 자연어 응답 생성

### 반응형 웹 서비스

- PC 및 모바일 환경 지원
- 화면 크기에 따른 지도 및 정보창 레이아웃 변경

<br>

## 03. 기술 스택

| 구분 | 기술 |
| --- | --- |
| Frontend | HTML, CSS, JavaScript |
| Backend | Node.js, Express |
| Database | Amazon RDS, MySQL |
| Cloud | AWS EC2, Lambda, API Gateway, EventBridge |
| Infrastructure | AWS SAM, Nginx |
| Map | Google Maps JavaScript API, Proj4js |
| AI | Google Gemini API |
| Collaboration | Git, GitHub |

<br>

## 04. 시스템 아키텍처

### 초기 개발 환경

초기에는 로컬 환경에서 Node.js와 Express를 기반으로 서버를 구축하고, 외부 공공데이터 API를 통해 수집한 데이터를 JSON 파일로 저장하여 활용했습니다.

```mermaid
flowchart TD
    A["Client"] --> B["Express Server"]
    B --> C["Public Data API"]
    B --> D[("JSON Files")]
```

### AWS 기반 클라우드 환경

이후 AWS 환경으로 이전하면서 웹 페이지 제공, API 요청 처리, 데이터 수집 및 저장을 각각 분리했습니다.

```mermaid
flowchart TD
    A["Client"] -->|Web Request| B["Amazon EC2"]
    B --> C["Nginx / Express"]

    A -->|API Request| D["API Gateway"]
    D --> E["AWS Lambda"]
    E --> F[("Amazon RDS / MySQL")]
    E --> G["Gemini API"]

    H["Amazon EventBridge"] -->|Scheduled Execution| I["Data Collection Lambda"]
    J["Public Data API"] --> I
    I -->|Batch Insert| F
```

### 아키텍처 변경 사항

| 구분 | 초기 환경 | 최종 환경 |
| --- | --- | --- |
| 웹 서버 | Local Express | EC2 + Nginx + Express |
| API 처리 | Express Router | API Gateway + Lambda |
| 데이터 저장 | JSON Files | RDS MySQL |
| 데이터 갱신 | 파일 기반 관리 | EventBridge 예약 실행 |
| 공통 모듈 | 서버 내부 모듈 | Lambda Layer |
| 인프라 관리 | 로컬 환경 설정 | AWS SAM |

현재 저장소에는 AWS 환경으로 이전한 최종 버전의 소스코드가 포함되어 있습니다.

<br>

## 05. 데이터 수집 및 처리

### 활용 데이터

| 데이터 | 활용 목적 |
| --- | --- |
| 서울시 안심귀갓길 데이터 | 안심귀갓길 위치 및 시설 정보 제공 |
| 경찰시설 데이터 | 경찰서, 지구대, 파출소 위치 제공 |
| 생활안전지도 데이터 | 주변 안전 관련 정보 제공 |
| 서울시 유동인구 데이터 | 지역 및 시간대별 유동인구 분석 |

### 데이터 처리 과정

```mermaid
flowchart LR
    A["공공데이터 수집"] --> B["JSON / XML 파싱"]
    B --> C["데이터 정제 및 좌표 변환"]
    C --> D["Batch Insert"]
    D --> E[("RDS MySQL")]
```

- EventBridge를 활용한 정기적인 데이터 수집
- `Promise.allSettled()`를 활용한 외부 API 병렬 요청 및 개별 결과 관리
- JSON 및 XML 형식의 공공데이터 파싱
- Proj4js를 활용한 좌표계 변환
- Batch Insert를 활용한 데이터 일괄 저장

**관련 코드**

- [데이터 수집 및 초기화](lambda/functions/initializeData/index.js)
- [공공데이터 API 검증](lambda/functions/validateApiData/index.js)
- [데이터베이스 공통 모듈](lambda/layers/nodejs/db.js)

<br>

## 06. 데이터베이스 설계

공간 데이터는 위치를 기준으로 조회하고, 유동인구 데이터는 행정동과 관측 시각을 기준으로 분석한다는 특징을 고려하여 테이블을 구성했습니다.

### 테이블 구성

| Table | Description |
| --- | --- |
| `safety_trails` | 안심귀갓길 위치 및 관리기관 정보 |
| `police_facilities` | 경찰시설 위치 및 시설 유형 |
| `crime_areas` | 범죄주의구간 및 생활안전 정보 |
| `districts` | 행정동 정보 |
| `pedestrian_records` | 시간대별 유동인구 관측 기록 |

### ERD

```mermaid
erDiagram
    districts ||--o{ pedestrian_records : has

    districts {
        INT id PK
        VARCHAR district_name UK
    }

    pedestrian_records {
        BIGINT id PK
        INT district_id FK
        DATETIME sensing_time
        INT visitor_count
    }

    safety_trails {
        VARCHAR id PK
        VARCHAR name
        DOUBLE lon
        DOUBLE lat
    }

    police_facilities {
        INT id PK
        VARCHAR facility_type
        DOUBLE lon
        DOUBLE lat
    }

    crime_areas {
        INT id PK
        VARCHAR type
        DOUBLE lon
        DOUBLE lat
    }
```

※ 주요 컬럼을 중심으로 간략화한 ERD입니다.

### 인덱스 설계

| Index | Columns | 목적 |
| --- | --- | --- |
| `idx_location` | lon, lat | 좌표 기반 범위 조회 |
| `idx_district_time` | district_id, sensing_time | 행정동별 기간 조회 |
| `idx_sensing_time` | sensing_time | 시간 기반 데이터 조회 |
| `idx_facility_type` | facility_type | 시설 유형별 조회 |

**관련 코드**

- [Database Schema](sql/schema.sql)
- [Database 설계 상세 문서](DATABASE.md)

<br>

## 07. 공간 데이터 조회 방식

### Bounding Box와 Haversine을 활용한 반경 검색

사용자 주변의 시설을 조회할 때 모든 데이터에 대해 거리 계산을 수행하면 데이터가 증가할수록 연산 부담이 커질 수 있습니다.

이를 고려하여 데이터베이스에서 후보 데이터를 먼저 선별한 뒤, Lambda에서 실제 구면 거리를 계산하는 2단계 필터링 방식을 적용했습니다.

```mermaid
flowchart TD
    A["사용자 위치 입력"] --> B["Bounding Box 계산"]
    B --> C["MySQL 위도·경도 범위 조회"]
    C --> D["최대 100개 후보 데이터 추출"]
    D --> E["Haversine 거리 계산"]
    E --> F["반경 5km 이내 필터링"]
    F --> G["거리순 정렬 및 반환"]
```

### 1단계. Bounding Box

사용자의 위치와 검색 반경을 기준으로 위도와 경도의 조회 범위를 계산합니다.

```javascript
const radius = 5000;

const deltaLat = radius / 111000;
const deltaLon =
    radius / (111000 * Math.cos(lat * Math.PI / 180));
```

계산된 좌표 범위를 활용하여 MySQL에서 후보 데이터를 조회합니다.

```sql
SELECT
    id,
    name,
    lon,
    lat,
    facility_admin,
    position
FROM safety_trails
WHERE
    lon BETWEEN ? AND ?
    AND lat BETWEEN ? AND ?
ORDER BY
    SQRT(POW(lon - ?, 2) + POW(lat - ?, 2))
LIMIT 100;
```

### 2단계. Haversine Distance

Bounding Box는 사각형 영역을 기준으로 데이터를 조회하기 때문에 실제 검색 반경을 벗어난 지점이 포함될 수 있습니다.

따라서 Haversine 공식을 활용하여 지구의 곡률을 반영한 두 좌표 사이의 거리를 계산하고, 최종적으로 반경 5km 이내의 데이터만 반환합니다.

```javascript
const result = trails
    .map(trail => {
        const distance = calculateDistance(
            lon, lat, trail.lon, trail.lat
        );

        return {
            ...trail,
            distance: Math.round(distance)
        };
    })
    .filter(trail => trail.distance <= radius)
    .sort((a, b) => a.distance - b.distance);
```

**관련 코드**

- [안심귀갓길 조회](lambda/functions/getSafeTrails/index.js)
- [경찰시설 조회](lambda/functions/getSafePlaces/index.js)
- [생활안전정보 조회](lambda/functions/getCrimeArea/index.js)
- [거리 계산 및 공통 유틸리티](lambda/layers/nodejs/utils.js)

<br>

## 08. API 명세

<details>
<summary><strong>API 목록 펼쳐보기</strong></summary>

<br>

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/getSafeTrails` | 안심귀갓길 조회 |
| GET | `/api/getSafePlaces` | 경찰시설 조회 |
| GET | `/api/getCrimeArea` | 생활안전정보 조회 |
| GET | `/api/getPedestrianData` | 유동인구 데이터 조회 |
| GET | `/api/analyzePedestrianData` | 유동인구 통계 분석 |
| POST | `/api/gemini` | AI 챗봇 |
| GET | `/api/validateApiData` | 외부 API 데이터 검증 |
| POST | `/api/initializeData` | 데이터 초기화 및 갱신 |

### Request Example

```http
GET /api/getSafeTrails?x=37.4804&y=126.9765
```

| Parameter | Type | Description |
| --- | --- | --- |
| x | Number | 위도 (Latitude) |
| y | Number | 경도 (Longitude) |

</details>

<br>

## 09. 프로젝트 구조

```text
Safe-Return-Service/
├── ec2/
│   ├── static/
│   │   ├── css/
│   │   ├── img/
│   │   ├── js/
│   │   └── index.html
│   ├── server.js
│   └── nginx.conf
│
├── lambda/
│   ├── functions/
│   │   ├── getSafeTrails/
│   │   ├── getSafePlaces/
│   │   ├── getCrimeArea/
│   │   ├── getPedestrianData/
│   │   ├── analyzePedestrianData/
│   │   ├── geminiChat/
│   │   ├── initializeData/
│   │   └── validateApiData/
│   └── layers/
│       └── nodejs/
│           ├── db.js
│           ├── response.js
│           └── utils.js
│
├── resources/
├── events/
├── sql/
│   └── schema.sql
├── template.yaml
├── env.example.json
├── DATABASE.md
└── README.md
```

<br>

## 10. 실행 방법

<details>
<summary><strong>실행 환경 및 설정 방법 펼쳐보기</strong></summary>

### 필수 환경

- Node.js
- npm
- MySQL
- AWS SAM CLI
- Docker (Lambda 로컬 테스트 시)

### Frontend

```bash
cd ec2
npm install
npm start
```

기본 실행 주소는 `http://localhost:3000`입니다.

해당 명령은 정적 웹 서버를 실행하며, 지도와 백엔드 기능을 사용하려면 별도의 API 설정이 필요합니다.

### Backend

`env.example.json`을 참고하여 `env.json`을 생성하고 필요한 환경변수를 설정합니다.

```bash
sam build
```

Lambda 로컬 호출 예시

```bash
sam local invoke GetSafeTrailsFunction \
  -e events/test-get-safe-trails.json \
  --env-vars env.json
```

### 외부 서비스 설정

- Google Maps JavaScript API
- Google Gemini API
- 서울 열린데이터광장 API
- 생활안전지도 API
- 안전Dream API
- AWS RDS 및 네트워크 환경

### 참고사항

- 공개 저장소에는 실제 인증 정보가 포함되어 있지 않습니다.
- API 엔드포인트는 예시 주소로 대체되어 있습니다.
- 일부 공공데이터는 샘플 형태로 제공됩니다.
- 데이터 초기화 함수는 기존 데이터를 삭제하고 다시 적재하므로 별도의 테스트 데이터베이스 사용을 권장합니다.

</details>

<br>

## 11. 한계 및 개선 방향

### 공간 데이터 조회 정확도 개선

현재는 Bounding Box를 통해 조회한 후보 데이터를 최대 100개로 제한한 뒤 정밀 거리 계산을 수행합니다.

시설이 밀집된 지역에서는 실제로 더 가까운 지점이 후보 데이터에서 제외될 가능성이 있습니다. 향후 공간 인덱스 및 MySQL의 공간 연산 함수를 활용한 조회 방식과 비교하여 정확도와 성능을 개선할 수 있습니다.

### 데이터 갱신 안정성 개선

현재 데이터 갱신 과정에서는 기존 데이터를 삭제한 뒤 새로운 데이터를 적재합니다.

데이터 수집 및 저장 과정에서 오류가 발생할 경우 일시적인 데이터 공백이 발생할 수 있으므로, 임시 테이블에 데이터를 먼저 적재하고 검증 후 교체하는 방식을 고려할 수 있습니다.

### API 응답 성능 개선

동일하거나 인접한 위치에서 반복적으로 발생하는 조회 요청에 대해 좌표 기반 캐싱을 적용하고, 적용 전후의 응답 시간과 데이터베이스 부하를 비교해 볼 수 있습니다.
