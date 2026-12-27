/**
 * API 데이터 검증 Lambda 함수
 * 
 * 역할:
 * - 외부 API에서 데이터 수집 후 형태만 확인
 * - RDS에 저장하지 않고 데이터 구조 검증
 * - 각 API 응답 샘플 출력
 */

const axios = require('axios');
const xml2js = require('xml2js');
const proj4 = require('proj4');

// 좌표계 정의
proj4.defs("EPSG:4326", "+proj=longlat +datum=WGS84 +no_defs");
proj4.defs("EPSG:3857", "+proj=merc +a=6378137 +b=6378137 +lat_ts=0 +lon_0=0 +x_0=0 +y_0=0 +k=1 +units=m +nadgrids=@null +wktext +no_defs");

// API Keys
const SEOUL_API_KEY = process.env.SEOUL_API_KEY || '';
const SAFE_MAP_API_KEY = process.env.SAFE_MAP_API_KEY || '';
const SAFE182_ESSENTIAL_ID = process.env.SAFE182_ESSENTIAL_ID || '';
const SAFE182_AUTH_KEY = process.env.SAFE182_AUTH_KEY || '';

/**
 * TM 좌표를 WGS84로 변환
 */
function convertTMtoWGS84(x, y) {
    const result = proj4("EPSG:3857", "EPSG:4326", [x, y]);
    return { lon: result[0], lat: result[1] };
}

/**
 * 안심귀갓길 데이터 검증
 */
async function validateSafeTrails() {
    console.log('🔍 [안심귀갓길] API 검증 중...');
    
    const url = `http://openapi.seoul.go.kr:8088/${SEOUL_API_KEY}/xml/tbSafeReturnItem/1/5`;
    
    try {
        const response = await axios.get(url, { timeout: 10000 });
        
        const parser = new xml2js.Parser({ explicitArray: false });
        const result = await parser.parseStringPromise(response.data);
        
        const rawData = result.tbSafeReturnItem?.row || [];
        const rows = Array.isArray(rawData) ? rawData : [rawData];
        
        if (rows.length === 0) {
            return { success: false, error: 'No data received' };
        }
        
        // 샘플 데이터 변환
        const sample = rows[0];
        console.log('📋 원본 샘플:', JSON.stringify(sample, null, 2));
        
        // POINT_WKT 파싱: "POINT (126.968590563668 37.5793826677127)"
        const pointMatch = sample.POINT_WKT?.match(/POINT\s*\(\s*([\d.]+)\s+([\d.]+)\s*\)/);
        
        const transformed = {
            id: sample.FACI_ID || '',
            name: sample.ASG_NM || '안심귀갓길',
            lon: pointMatch ? parseFloat(pointMatch[1]) : 0,
            lat: pointMatch ? parseFloat(pointMatch[2]) : 0,
            facility_admin: sample.INST_NM || null,
            position: sample.EMD_NM || null
        };
        
        console.log('✅ 변환 샘플:', JSON.stringify(transformed, null, 2));
        
        return {
            success: true,
            count: rows.length,
            sample: transformed,
            rawSample: sample
        };
    } catch (error) {
        console.error('❌ 실패:', error.name);
        return { success: false, error: error.name };
    }
}

/**
 * 경찰시설 데이터 검증
 */
async function validatePoliceFacilities() {
    console.log('🔍 [경찰시설] API 검증 중...');
    
    const url = `http://safemap.go.kr/openapi2/IF_0036`;
    
    try {
        const response = await axios.get(url, {
            params: {
                serviceKey: SAFE_MAP_API_KEY,
                pageNo: '1',
                numOfRows: '5',
                returnType: 'xml'
            },
            timeout: 10000
        });
        
        const parser = new xml2js.Parser({ explicitArray: false });
        const result = await parser.parseStringPromise(response.data);
        
        let items = [];
        if (result.response && result.response.body && result.response.body.items) {
            const rawItems = result.response.body.items.item;
            items = Array.isArray(rawItems) ? rawItems : [rawItems];
        }
        
        if (items.length === 0) {
            return { success: false, error: 'No data received' };
        }
        
        // 샘플 데이터 변환
        const sample = items[0];
        console.log('📋 원본 샘플:', JSON.stringify(sample, null, 2));
        
        const tmX = parseFloat(sample.x);
        const tmY = parseFloat(sample.y);
        const wgs84 = convertTMtoWGS84(tmX, tmY);
        
        const transformed = {
            police: sample.police || '',
            facility_type: sample.fclty_ty || '',
            facility_name: sample.fclty_nm || '',
            tel: (sample.telno === 'null' || !sample.telno) ? null : sample.telno,
            lon: wgs84.lon,
            lat: wgs84.lat
        };
        
        console.log('✅ 변환 샘플:', JSON.stringify(transformed, null, 2));
        
        return {
            success: true,
            count: items.length,
            sample: transformed,
            rawSample: sample
        };
    } catch (error) {
        console.error('❌ 실패:', error.name);
        return { success: false, error: error.name };
    }
}

/**
 * 안전지도 데이터 검증
 */
async function validateSafetyMap() {
    console.log('🔍 [안전지도] API 검증 중...');
    
    const url = `https://www.safe182.go.kr/api/lcm/safeMap.do`;
    
    try {
        const params = new URLSearchParams();
        params.append('esntlId', SAFE182_ESSENTIAL_ID);
        params.append('authKey', SAFE182_AUTH_KEY);
        params.append('pageIndex', '1');
        params.append('pageUnit', '5');
        params.append('minX', '126.7340');
        params.append('maxX', '127.1833');
        params.append('minY', '37.4133');
        params.append('maxY', '37.7151');
        params.append('xmlUseYN', '');
        
        const response = await axios.post(url, params.toString(), {
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            timeout: 10000
        });
        
        const result = response.data;
        
        if (!result || !result.list || result.list.length === 0) {
            return { success: false, error: 'No data received' };
        }
        
        // 샘플 데이터 변환
        const sample = result.list[0];
        console.log('📋 원본 샘플:', JSON.stringify(sample, null, 2));
        
        const transformed = {
            name: sample.bsshNm || '',
            tel: sample.telno || null,
            type: parseInt(sample.cl) || 0,
            lon: parseFloat(sample.lcinfoLo),
            lat: parseFloat(sample.lcinfoLa)
        };
        
        console.log('✅ 변환 샘플:', JSON.stringify(transformed, null, 2));
        
        return {
            success: true,
            count: result.list.length,
            totalCount: result.totalCount,
            sample: transformed,
            rawSample: sample
        };
    } catch (error) {
        console.error('❌ 실패:', error.name);
        return { success: false, error: error.name };
    }
}

/**
 * 유동인구 데이터 검증
 */
async function validatePedestrianData() {
    console.log('🔍 [유동인구] API 검증 중...');
    
    const baseUrl = `http://openapi.seoul.go.kr:8088/${SEOUL_API_KEY}/xml/IotVdata018`;
    
    try {
        const testUrl = `${baseUrl}/1/1`;
        const testResponse = await axios.get(testUrl, { timeout: 10000 });
        
        const parser = new xml2js.Parser({ explicitArray: false });
        const testResult = await parser.parseStringPromise(testResponse.data);
        
        let totalCount = 0;
        if (testResult.IotVdata018 && testResult.IotVdata018.list_total_count) {
            totalCount = parseInt(testResult.IotVdata018.list_total_count);
        }
        
        if (totalCount === 0) {
            return { success: false, error: 'No data available' };
        }
        
        // 샘플 데이터 가져오기
        const sampleUrl = `${baseUrl}/1/5`;
        const response = await axios.get(sampleUrl, { timeout: 10000 });
        const result = await parser.parseStringPromise(response.data);
        
        let items = [];
        if (result.IotVdata018 && result.IotVdata018.row) {
            items = Array.isArray(result.IotVdata018.row) 
                ? result.IotVdata018.row 
                : [result.IotVdata018.row];
        }
        
        if (items.length === 0) {
            return { success: false, error: 'No sample data' };
        }
        
        // 샘플 데이터 변환
        const sample = items[0];
        console.log('📋 원본 샘플:', JSON.stringify(sample, null, 2));
        
        const transformed = {
            district_name: sample.ADMINISTRATIVE_DISTRICT || '',
            autonomous_district: sample.AUTONOMOUS_DISTRICT || null,
            sensing_time: sample.SENSING_TIME ? sample.SENSING_TIME.replace('_', ' ') : null,
            region: sample.REGION || '',
            visitor_count: parseInt(sample.VISITOR_COUNT) || 0,
            reg_datetime: sample.REG_DTTM || null,
            model_name: sample.MODEL_NM || null,
            serial_no: sample.SERIAL_NO || null
        };
        
        console.log('✅ 변환 샘플:', JSON.stringify(transformed, null, 2));
        
        return {
            success: true,
            totalCount: totalCount,
            sampleCount: items.length,
            sample: transformed,
            rawSample: sample
        };
    } catch (error) {
        console.error('❌ 실패:', error.name);
        return { success: false, error: error.name };
    }
}

/**
 * Lambda 핸들러
 */
exports.handler = async (event) => {
    console.log('🚀 API 데이터 검증 시작...');
    console.log('📅 실행 시간:', new Date().toISOString());
    
    const results = {
        timestamp: new Date().toISOString(),
        validations: {}
    };
    
    try {
        // 모든 API 검증
        const [safeTrails, police, safetyMap, pedestrian] = await Promise.allSettled([
            validateSafeTrails(),
            validatePoliceFacilities(),
            validateSafetyMap(),
            validatePedestrianData()
        ]);
        
        results.validations.safeTrails = safeTrails.status === 'fulfilled' ? safeTrails.value : { success: false, error: 'Task failed' };
        results.validations.police = police.status === 'fulfilled' ? police.value : { success: false, error: 'Task failed' };
        results.validations.safetyMap = safetyMap.status === 'fulfilled' ? safetyMap.value : { success: false, error: 'Task failed' };
        results.validations.pedestrian = pedestrian.status === 'fulfilled' ? pedestrian.value : { success: false, error: 'Task failed' };
        
        // 성공/실패 카운트
        const successCount = Object.values(results.validations).filter(v => v.success).length;
        const totalCount = Object.keys(results.validations).length;
        
        // 성공/실패한 API 목록
        const successList = [];
        const failedList = [];
        
        Object.entries(results.validations).forEach(([apiName, result]) => {
            if (result.success) {
                successList.push(apiName);
            } else {
                failedList.push({
                    api: apiName,
                    error: result.error
                });
            }
        });
        
        results.summary = {
            total: totalCount,
            success: successCount,
            failed: totalCount - successCount,
            successList: successList,
            failedList: failedList
        };
        
        console.log('\n📊 검증 완료:');
        console.log(`   성공: ${successCount}/${totalCount}`);
        if (successList.length > 0) {
            console.log(`   ✅ 성공한 API: ${successList.join(', ')}`);
        }
        console.log(`   실패: ${totalCount - successCount}/${totalCount}`);
        if (failedList.length > 0) {
            console.log(`   ❌ 실패한 API:`);
            failedList.forEach(item => {
                console.log(`      - ${item.api}: ${item.error}`);
            });
        }
        
        return {
            statusCode: successCount === totalCount ? 200 : 207,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify(results, null, 2)
        };
        
    } catch (error) {
        console.error('❌ 전체 프로세스 실패:', error.name);
        
        return {
            statusCode: 500,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({
                error: 'Validation failed',
                message: error.name,
                results
            })
        };
    }
};
