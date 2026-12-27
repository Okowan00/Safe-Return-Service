# 데이터베이스와 위치 기반 조회

[프로젝트 소개로 돌아가기](./README.md)

## 1. 데이터 구조

지도에 표시할 지점은 원천 데이터별로 세 테이블에 나눠 저장합니다. 유동인구는 한 행정동에서 여러 시각에 관측되므로 행정동과 관측 기록을 일대다 관계로 연결합니다. 아래 그림에는 조회에 쓰이는 주요 열만 표시했습니다.

```mermaid
erDiagram
    districts ||--o{ pedestrian_records : has
    districts {
        int id PK
        varchar district_name UK
    }
    pedestrian_records {
        bigint id PK
        int district_id FK
        datetime sensing_time
        int visitor_count
    }
    safety_trails {
        varchar id PK
        double lon
        double lat
    }
    police_facilities {
        int id PK
        double lon
        double lat
    }
    crime_areas {
        int id PK
        double lon
        double lat
    }
```

| 테이블 | 데이터 | 주요 인덱스와 조회 목적 |
| --- | --- | --- |
| `safety_trails` | 안심귀갓길 지점 | `(lon, lat)` 경도·위도 범위 검색 |
| `police_facilities` | 경찰시설 | `(lon, lat)` 주변 시설 검색 |
| `crime_areas` | 범죄주의구간 및 안전 정보 | `(lon, lat)` 주변 지점 검색 |
| `districts` | 행정동 | `district_name` 이름 중복 방지 |
| `pedestrian_records` | 시각별 방문자 수 | `(district_id, sensing_time)` 특정 행정동의 기간별 기록 조회 |

## 2. 안심귀갓길 조회

`GET /api/getSafeTrails` 요청이 들어오면 다음 순서로 처리합니다.

1. 사용자 위치에서 남북·동서로 5km에 해당하는 위도와 경도 범위를 계산합니다. 경도 1도가 나타내는 거리는 위도에 따라 달라지므로 위도의 코사인 값을 반영합니다.
2. MySQL에서 경도와 위도가 이 범위에 들어오는 지점을 조회합니다. 좌표 차이로 계산한 근사 거리순으로 최대 100개를 가져옵니다.
3. Lambda에서 각 후보까지의 구면 거리를 Haversine 공식으로 계산합니다. 미터 단위로 반올림한 거리가 5,000 이하인 지점만 남기고 가까운 순으로 정렬합니다.

### 왜 두 번 걸러낼까?

사용자 위치에서 동쪽으로 4km, 북쪽으로 4km 떨어진 지점은 사각 영역 안에 있습니다. 하지만 평면으로 근사해도 직선거리는 약 5.66km입니다. 사각 영역만 사용하면 이 지점도 포함되므로 두 번째 거리 계산이 필요합니다.

## 3. 현재 한계와 검증 계획

후보가 밀집한 지역에서는 정밀 거리 계산 전에 적용한 100개 제한 때문에 반경 안의 지점이 누락될 수 있습니다. 경도와 위도의 도 단위 차이로 구한 순위도 실제 거리 순위와 다를 수 있습니다.

이를 검증하려면 동일한 좌표에서 후보 수 제한을 적용한 결과와 제한 없이 구면 거리를 계산한 결과를 비교합니다. 특히 후보가 100개를 넘는 지역에서 누락된 지점 수와 가장 가까운 10개 지점의 순위 차이를 확인합니다. 조회 비용은 MySQL 실행 계획과 응답 시간을 함께 측정해 비교할 수 있습니다. 이 검증은 향후 개선 과제입니다.

