const db = require('/opt/nodejs/db');
const response = require('/opt/nodejs/response');
const { parseQueryParams, validateCoordinates, calculateDistance } = require('/opt/nodejs/utils');

/**
 * 안전시설 조회 Lambda 함수
 * GET /api/getSafePlaces?x={위도}&y={경도}
 */
exports.handler = async (event) => {
    console.log('🏢 안전시설 조회 요청:');
    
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
        const { x, y } = params;
        
        if (!x || !y) {
            return response.error('x and y coordinates are required', 400);
        }
        
        // 좌표 유효성 검사 (x=lat, y=lon)
        const lat = parseFloat(x);
        const lon = parseFloat(y);
        
        if (isNaN(lon) || isNaN(lat)) {
            return response.error('Invalid coordinates', 400);
        }
        
        // RDS에서 경찰시설 데이터 조회 (반경 5km 이내)
        const radius = 5000; // 5km
        const sql = `
            SELECT 
                id,
                police,
                facility_type,
                facility_name,
                tel,
                lon,
                lat
            FROM police_facilities
            WHERE 
                lon BETWEEN ? AND ? 
                AND lat BETWEEN ? AND ?
            ORDER BY 
                SQRT(POW(lon - ?, 2) + POW(lat - ?, 2))
            LIMIT 100
        `;
        
        // 대략적인 위도/경도 범위 계산
        const deltaLat = radius / 111000;
        const deltaLon = radius / (111000 * Math.cos(lat * Math.PI / 180));
        
        const facilities = await db.query(sql, [
            lon - deltaLon, lon + deltaLon,
            lat - deltaLat, lat + deltaLat,
            lon, lat
        ]);
        
        // 정확한 거리 계산 및 필터링
        const result = facilities
            .map(facility => {
                const distance = calculateDistance(lon, lat, facility.lon, facility.lat);
                return {
                    ...facility,
                    distance: Math.round(distance)
                };
            })
            .filter(facility => facility.distance <= radius)
            .sort((a, b) => a.distance - b.distance);
        
        console.log(`✅ 안전시설 조회 완료: ${result.length}개`);
        
        return response.success({
            count: result.length,
            data: result
        });
        
    } catch (error) {
        console.error('❌ 안전시설 조회 실패:', error.name);
        return response.error('서버 처리 중 오류가 발생했습니다.', 500);
    }
};
