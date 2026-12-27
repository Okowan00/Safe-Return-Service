/**
 * 두 좌표 간의 거리 계산 (Haversine formula)
 * @param {number} lon1 - 첫 번째 지점의 경도
 * @param {number} lat1 - 첫 번째 지점의 위도
 * @param {number} lon2 - 두 번째 지점의 경도
 * @param {number} lat2 - 두 번째 지점의 위도
 * @returns {number} 거리 (미터)
 */
function calculateDistance(lon1, lat1, lon2, lat2) {
    const R = 6371e3; // 지구 반지름 (미터)
    const φ1 = (lat1 * Math.PI) / 180;
    const φ2 = (lat2 * Math.PI) / 180;
    const Δφ = ((lat2 - lat1) * Math.PI) / 180;
    const Δλ = ((lon2 - lon1) * Math.PI) / 180;

    const a =
        Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
        Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
}

/**
 * 쿼리 파라미터 파싱
 */
function parseQueryParams(event) {
    return event.queryStringParameters || {};
}

/**
 * 바디 파라미터 파싱
 */
function parseBody(event) {
    if (!event.body) return {};
    
    try {
        return JSON.parse(event.body);
    } catch (error) {
        throw new Error('Invalid JSON in request body');
    }
}

/**
 * 좌표 유효성 검사
 */
function validateCoordinates(x, y) {
    const lon = parseFloat(x);
    const lat = parseFloat(y);
    
    if (isNaN(lon) || isNaN(lat)) {
        throw new Error('Invalid coordinates: x and y must be numbers');
    }
    
    if (lon < -180 || lon > 180) {
        throw new Error('Invalid longitude: must be between -180 and 180');
    }
    
    if (lat < -90 || lat > 90) {
        throw new Error('Invalid latitude: must be between -90 and 90');
    }
    
    return { lon, lat };
}

module.exports = {
    calculateDistance,
    parseQueryParams,
    parseBody,
    validateCoordinates
};
