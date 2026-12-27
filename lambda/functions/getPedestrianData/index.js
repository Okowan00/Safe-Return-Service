const db = require('/opt/nodejs/db');
const response = require('/opt/nodejs/response');
const { parseQueryParams } = require('/opt/nodejs/utils');

/**
 * 유동인구 데이터 조회 Lambda 함수
 * GET /api/getPedestrianData?district={행정동명}
 */
exports.handler = async (event) => {
    console.log('👥 유동인구 데이터 조회 요청:');
    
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
            // district가 없으면 모든 행정동 목록 반환
            const sql = `
                SELECT DISTINCT d.district_name, d.autonomous_district
                FROM districts d
                INNER JOIN pedestrian_records pr ON d.id = pr.district_id
                ORDER BY d.district_name
            `;
            
            const districts = await db.query(sql);
            
            console.log(`✅ 행정동 목록 조회 완료: ${districts.length}개`);
            
            return response.success({
                count: districts.length,
                data: districts
            });
        }
        
        // 특정 행정동의 유동인구 데이터 조회
        const sql = `
            SELECT 
                pr.sensing_time,
                pr.region,
                pr.visitor_count,
                pr.reg_datetime,
                pr.model_name,
                pr.serial_no,
                d.district_name,
                d.autonomous_district
            FROM pedestrian_records pr
            INNER JOIN districts d ON pr.district_id = d.id
            WHERE d.district_name = ?
            ORDER BY pr.sensing_time DESC
            LIMIT 100
        `;
        
        const records = await db.query(sql, [district]);
        
        if (records.length === 0) {
            return response.error('해당 행정동 데이터를 찾을 수 없습니다.', 404);
        }
        
        console.log(`✅ 유동인구 데이터 조회 완료: ${records.length}개`);
        
        return response.success({
            district: district,
            count: records.length,
            data: records
        });
        
    } catch (error) {
        console.error('❌ 유동인구 데이터 조회 실패:', error.name);
        return response.error('서버 처리 중 오류가 발생했습니다.', 500);
    }
};
