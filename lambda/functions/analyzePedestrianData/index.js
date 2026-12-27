const db = require('/opt/nodejs/db');
const response = require('/opt/nodejs/response');
const { parseQueryParams } = require('/opt/nodejs/utils');

/**
 * 유동인구 데이터 분석 Lambda 함수
 * GET /api/analyzePedestrianData?district={행정동명}
 */
exports.handler = async (event) => {
    console.log('📊 유동인구 데이터 분석 요청:');
    
    // CORS preflight 처리
    if (event.httpMethod === 'OPTIONS') {
        return {
            statusCode: 200,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
                'Access-Control-Allow-Methods': 'GET,POST,OPTIONS'
            },
            body: ''
        };
    }
    
    try {
        // 쿼리 파라미터 파싱
        const params = parseQueryParams(event);
        const { district } = params;
        
        if (!district) {
            return response.error('행정동명을 입력해주세요.', 400);
        }
        
        console.log(`🔍 검색 요청 행정동: ${district}`);
        
        // 1단계: districts 테이블에 해당 행정동이 있는지 확인
        const districtCheckSql = `SELECT id, district_name FROM districts WHERE district_name = ? OR district_name LIKE ?`;
        // "사당동" 검색 시 "사당%동" 패턴으로 "사당2동", "사당3동" 등도 검색
        const likePattern = district.replace('동', '%동');
        const districtCheck = await db.query(districtCheckSql, [district, likePattern]);
        console.log(`📋 districts 테이블 검색 결과: ${districtCheck.length}개 (패턴: ${likePattern})`);
        if (districtCheck.length > 0) {
            console.log(`📍 찾은 districts:`, districtCheck.map(d => `${d.id}: ${d.district_name}`).join(', '));
        }
        
        // 2단계: pedestrian_records 테이블에 데이터가 있는지 확인
        const recordCountSql = `SELECT COUNT(*) as total FROM pedestrian_records`;
        const recordCount = await db.query(recordCountSql);
        console.log(`📊 pedestrian_records 총 레코드 수: ${recordCount[0].total}개`);
        
        // 3단계: 해당 district_id의 pedestrian_records가 있는지 확인
        if (districtCheck.length > 0) {
            const districtIds = districtCheck.map(d => d.id);
            const recordCheckSql = `SELECT district_id, COUNT(*) as count FROM pedestrian_records WHERE district_id IN (?) GROUP BY district_id`;
            const recordCheck = await db.query(recordCheckSql, [districtIds]);
            console.log(`🔗 해당 district_id의 pedestrian_records:`, recordCheck);
        }
        
        // 해당 행정동의 통계 데이터 조회 (정확히 일치하는 것 먼저 찾기)
        let sql = `
            SELECT 
                d.district_name,
                d.autonomous_district,
                COUNT(*) as total_records,
                AVG(pr.visitor_count) as avg_visitors,
                MAX(pr.visitor_count) as max_visitors,
                MIN(pr.visitor_count) as min_visitors,
                SUM(pr.visitor_count) as total_visitors,
                MIN(pr.sensing_time) as first_sensing_time,
                MAX(pr.sensing_time) as last_sensing_time
            FROM pedestrian_records pr
            INNER JOIN districts d ON pr.district_id = d.id
            WHERE d.district_name = ?
            GROUP BY d.id, d.district_name, d.autonomous_district
        `;
        
        console.log(`📊 쿼리 1 - 정확히 일치: ${district}`);
        let stats = await db.query(sql, [district]);
        console.log(`✅ 정확 일치 결과 개수: ${stats.length}`);
        
        // 정확히 일치하는 게 없으면 LIKE로 검색
        if (stats.length === 0) {
            console.log(`🔍 LIKE 검색 시도: ${likePattern}`);
            sql = `
                SELECT 
                    d.district_name,
                    d.autonomous_district,
                    COUNT(*) as total_records,
                    AVG(pr.visitor_count) as avg_visitors,
                    MAX(pr.visitor_count) as max_visitors,
                    MIN(pr.visitor_count) as min_visitors,
                    SUM(pr.visitor_count) as total_visitors,
                    MIN(pr.sensing_time) as first_sensing_time,
                    MAX(pr.sensing_time) as last_sensing_time
                FROM pedestrian_records pr
                INNER JOIN districts d ON pr.district_id = d.id
                WHERE d.district_name LIKE ?
                GROUP BY d.id, d.district_name, d.autonomous_district
                ORDER BY total_records DESC
                LIMIT 1
            `;
            
            stats = await db.query(sql, [likePattern]);
            console.log(`✅ LIKE 검색 결과 개수: ${stats.length}`);
            if (stats.length > 0) {
                console.log(`📍 찾은 행정동: ${stats[0].district_name}`);
            }
        }
        
        if (stats.length === 0) {
            console.log(`❌ 데이터 없음: ${district}`);
            return response.error('해당 행정동 데이터를 찾을 수 없습니다.', 404);
        }
        
        const statData = stats[0];
        const actualDistrict = statData.district_name; // 실제 DB에 있는 행정동명
        
        // 시간대별 평균 유동인구 조회
        const hourlySQL = `
            SELECT 
                HOUR(pr.sensing_time) as hour,
                AVG(pr.visitor_count) as avg_visitors,
                COUNT(*) as record_count
            FROM pedestrian_records pr
            INNER JOIN districts d ON pr.district_id = d.id
            WHERE d.district_name = ?
            GROUP BY HOUR(pr.sensing_time)
            ORDER BY hour
        `;
        
        const hourlyData = await db.query(hourlySQL, [actualDistrict]);
        
        // 요일별 평균 유동인구 조회
        const dayOfWeekSQL = `
            SELECT 
                DAYOFWEEK(pr.sensing_time) as day_of_week,
                AVG(pr.visitor_count) as avg_visitors,
                COUNT(*) as record_count
            FROM pedestrian_records pr
            INNER JOIN districts d ON pr.district_id = d.id
            WHERE d.district_name = ?
            GROUP BY DAYOFWEEK(pr.sensing_time)
            ORDER BY day_of_week
        `;
        
        const dayOfWeekData = await db.query(dayOfWeekSQL, [actualDistrict]);
        
        // 같은 자치구 내 다른 행정동과 비교
        const regionSQL = `
            SELECT 
                d.district_name,
                AVG(pr.visitor_count) as avg_visitors
            FROM pedestrian_records pr
            INNER JOIN districts d ON pr.district_id = d.id
            WHERE d.autonomous_district = ?
            GROUP BY d.district_name
            ORDER BY avg_visitors DESC
        `;
        
        const regionData = await db.query(regionSQL, [statData.autonomous_district]);
        
        const result = {
            requestedDistrict: district, // 요청한 행정동명
            district: actualDistrict, // 실제 찾은 행정동명
            autonomous_district: statData.autonomous_district,
            statistics: {
                total_records: statData.total_records,
                avg_visitors: Math.round(statData.avg_visitors),
                max_visitors: statData.max_visitors,
                min_visitors: statData.min_visitors,
                total_visitors: statData.total_visitors,
                first_sensing_time: statData.first_sensing_time,
                last_sensing_time: statData.last_sensing_time
            },
            regionAnalysis: {
                maxRegion: regionData.length > 0 ? {
                    regionName: regionData[0].district_name,
                    avgVisitors: Math.round(regionData[0].avg_visitors)
                } : null,
                minRegion: regionData.length > 0 ? {
                    regionName: regionData[regionData.length - 1].district_name,
                    avgVisitors: Math.round(regionData[regionData.length - 1].avg_visitors)
                } : null
            },
            hourly_analysis: hourlyData.map(h => ({
                hour: h.hour,
                avg_visitors: Math.round(h.avg_visitors),
                record_count: h.record_count
            })),
            day_of_week_analysis: dayOfWeekData.map(d => ({
                day_of_week: d.day_of_week,
                day_name: ['일', '월', '화', '수', '목', '금', '토'][d.day_of_week - 1],
                avg_visitors: Math.round(d.avg_visitors),
                record_count: d.record_count
            }))
        };
        
        console.log(`✅ 유동인구 데이터 분석 완료: ${district}`);
        
        return response.success(result);
        
    } catch (error) {
        console.error('❌ 유동인구 데이터 분석 실패:', error.name);
        return response.error('서버 처리 중 오류가 발생했습니다.', 500);
    }
};
