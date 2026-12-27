const mysql = require('mysql2/promise');

let pool;

/**
 * 데이터베이스 생성 (없으면)
 */
async function ensureDatabase() {
    console.log('🔍 데이터베이스 존재 확인 중...');
    
    // 데이터베이스 없이 연결
    const connection = await mysql.createConnection({
        host: process.env.RDS_HOST,
        user: process.env.RDS_USER,
        password: process.env.RDS_PASSWORD,
        port: parseInt(process.env.RDS_PORT || '3306')
    });
    
    try {
        // 데이터베이스 생성
        await connection.query(
            `CREATE DATABASE IF NOT EXISTS ${process.env.RDS_DATABASE} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
        );

        
        // 데이터베이스 선택
        await connection.query(`USE ${process.env.RDS_DATABASE}`);
        
        // 테이블 생성
        await createTables(connection);
        
    } finally {
        await connection.end();
    }
}

/**
 * 테이블 생성
 */
async function createTables(connection) {
    console.log('📋 테이블 스키마 생성 중...');
    
    // 안심귀갓길 테이블
    await connection.query(`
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
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    
    // 경찰시설 테이블
    await connection.query(`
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
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    
    // 범죄/안전지도 테이블
    await connection.query(`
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
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    
    // 행정동 테이블
    await connection.query(`
        CREATE TABLE IF NOT EXISTS districts (
            id INT AUTO_INCREMENT PRIMARY KEY,
            district_name VARCHAR(50) UNIQUE NOT NULL,
            autonomous_district VARCHAR(50) NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            INDEX idx_district_name (district_name)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    
    // 유동인구 레코드 테이블
    await connection.query(`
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
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    
    console.log('✅ 모든 테이블 생성 완료');
}

/**
 * RDS MySQL 연결 풀 초기화
 */
function initPool() {
    if (!pool) {
        console.log('🔄 MySQL 연결 풀 초기화 중...');




        
        pool = mysql.createPool({
            host: process.env.RDS_HOST,
            user: process.env.RDS_USER,
            password: process.env.RDS_PASSWORD,
            database: process.env.RDS_DATABASE,
            port: parseInt(process.env.RDS_PORT || '3306'),
            waitForConnections: true,
            connectionLimit: 10,
            queueLimit: 0,
            enableKeepAlive: true,
            keepAliveInitialDelay: 0
        });
        console.log('✅ MySQL 연결 풀 초기화 완료');
    }
    return pool;
}

/**
 * DB 연결 가져오기
 */
async function getConnection() {
    const pool = initPool();
    return await pool.getConnection();
}

/**
 * 쿼리 실행
 */
async function query(sql, params = []) {
    const pool = initPool();

    try {
        const [rows] = await pool.execute(sql, params);
        console.log(`   ✅ 쿼리 성공: ${rows.length || rows.affectedRows || 0}건`);
        return rows;
    } catch (error) {
        console.error(`   ❌ 쿼리 실패: ${error.message}`);
        throw error;
    }
}

/**
 * 트랜잭션 실행
 */
async function transaction(callback) {
    const connection = await getConnection();
    try {
        await connection.beginTransaction();
        const result = await callback(connection);
        await connection.commit();
        return result;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

/**
 * 배치 INSERT (데이터 초기화용)
 * @param {string} tableName - 테이블 이름
 * @param {string[]} columns - 컬럼 이름 배열
 * @param {object[]} data - 삽입할 데이터 배열
 * @returns {Promise<{inserted: number}>}
 */
async function batchInsert(tableName, columns, data) {
    if (!data || data.length === 0) {
        console.log('   ⚠️  삽입할 데이터가 없습니다.');
        return { inserted: 0 };
    }

    console.log(`   📦 배치 INSERT 시작: ${tableName} 테이블에 ${data.length}개 데이터`);
    
    const pool = initPool();
    const connection = await pool.getConnection();
    console.log('   🔗 DB 연결 획득');
    
    try {
        await connection.beginTransaction();
        console.log('   🔄 트랜잭션 시작');
        
        // 배치 크기 설정 (한 번에 너무 많이 넣지 않도록)
        const batchSize = 1000;
        let totalInserted = 0;
        
        for (let i = 0; i < data.length; i += batchSize) {
            const batch = data.slice(i, i + batchSize);
            
            // VALUES 부분 생성
            const placeholders = batch.map(() => 
                `(${columns.map(() => '?').join(', ')})`
            ).join(', ');
            
            // 쿼리 생성
            const sql = `INSERT INTO ${tableName} (${columns.join(', ')}) VALUES ${placeholders}`;
            
            // 파라미터 배열 생성
            const params = [];
            batch.forEach(item => {
                columns.forEach(col => {
                    params.push(item[col] !== undefined ? item[col] : null);
                });
            });
            
            // 실행
            const [result] = await connection.execute(sql, params);
            totalInserted += result.affectedRows;
            
            console.log(`   💾 배치 저장: ${i + batch.length}/${data.length}`);
        }
        
        await connection.commit();
        console.log(`   ✅ 트랜잭션 커밋: 총 ${totalInserted}개 삽입`);
        return { inserted: totalInserted };
        
    } catch (error) {
        await connection.rollback();
        console.error('   ❌ 배치 INSERT 실패:', error.name);
        console.error('   🔍 에러 상세:', error.name);
        throw error;
    } finally {
        connection.release();
        console.log('   🔓 DB 연결 해제');
    }
}

/**
 * 연결 풀 종료
 */
async function closePool() {
    if (pool) {
        await pool.end();
        pool = null;
        console.log('✅ MySQL 연결 풀 종료');
    }
}

module.exports = {
    ensureDatabase,
    initPool,
    getConnection,
    query,
    transaction,
    batchInsert,
    closePool
};
