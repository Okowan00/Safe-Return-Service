-- ============================================
-- RDS MySQL 테이블 스키마
-- ============================================

-- 데이터베이스 생성 (필요시)
-- CREATE DATABASE IF NOT EXISTS safe_trail_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
-- USE safe_trail_db;

-- ============================================
-- 1. 안심귀갓길 테이블
-- ============================================
CREATE TABLE IF NOT EXISTS safety_trails (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    lon DOUBLE NOT NULL,
    lat DOUBLE NOT NULL,
    facility_admin VARCHAR(200) NULL,
    position VARCHAR(200) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_position (position),
    INDEX idx_location (lon, lat)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- 2. 경찰시설 테이블
-- ============================================
CREATE TABLE IF NOT EXISTS police_facilities (
    id INT AUTO_INCREMENT PRIMARY KEY,
    police VARCHAR(100) NOT NULL,
    facility_type VARCHAR(50) NOT NULL,
    facility_name VARCHAR(200) NOT NULL,
    tel VARCHAR(50) NULL,
    lon DOUBLE NOT NULL,
    lat DOUBLE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_facility_type (facility_type),
    INDEX idx_location (lon, lat)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- 3. 범죄/안전지도 테이블
-- ============================================
CREATE TABLE IF NOT EXISTS crime_areas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    tel VARCHAR(50) NULL,
    type INT NOT NULL,
    lon DOUBLE NOT NULL,
    lat DOUBLE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_type (type),
    INDEX idx_location (lon, lat)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- 4. 행정동 테이블
-- ============================================
CREATE TABLE IF NOT EXISTS districts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    district_name VARCHAR(50) UNIQUE NOT NULL,
    autonomous_district VARCHAR(50) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_district_name (district_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- 5. 유동인구 레코드 테이블
-- ============================================
CREATE TABLE IF NOT EXISTS pedestrian_records (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    district_id INT NOT NULL,
    sensing_time DATETIME NOT NULL,
    region VARCHAR(50) NOT NULL,
    visitor_count INT NOT NULL,
    reg_datetime DATETIME NULL,
    model_name VARCHAR(50) NULL,
    serial_no VARCHAR(50) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (district_id) REFERENCES districts(id) ON DELETE CASCADE,
    INDEX idx_district_time (district_id, sensing_time),
    INDEX idx_sensing_time (sensing_time),
    INDEX idx_region (region)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- 인덱스 최적화
-- ============================================
-- 좌표 범위 검색을 위한 복합 인덱스
-- ALTER TABLE safety_trails ADD SPATIAL INDEX idx_geo (POINT(lon, lat));
-- ALTER TABLE police_facilities ADD SPATIAL INDEX idx_geo (POINT(lon, lat));
-- ALTER TABLE crime_areas ADD SPATIAL INDEX idx_geo (POINT(lon, lat));
