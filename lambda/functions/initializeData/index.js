/**
 * 초기 데이터 수집 및 RDS 저장 Lambda 함수
 * 
 * 역할:
 * - 외부 API에서 데이터 수집 (안심귀갓길, 경찰시설, 안전지도, 유동인구)
 * - RDS MySQL에 저장
 * - EventBridge Scheduler로 자동 실행 (매일 새벽 3시)
 */

const axios = require('axios');
const xml2js = require('xml2js');
const proj4 = require('proj4');
const rds = require('/opt/nodejs/db');

// 좌표계 정의
proj4.defs("EPSG:4326", "+proj=longlat +datum=WGS84 +no_defs");
proj4.defs("EPSG:3857", "+proj=merc +a=6378137 +b=6378137 +lat_ts=0 +lon_0=0 +x_0=0 +y_0=0 +k=1 +units=m +nadgrids=@null +wktext +no_defs");

// API Keys (환경 변수에서 주입)
const SEOUL_API_KEY = process.env.SEOUL_API_KEY || '';
const SAFE_MAP_API_KEY = process.env.SAFE_MAP_API_KEY || '';
const SAFE182_ESSENTIAL_ID = process.env.SAFE182_ESSENTIAL_ID || '';
const SAFE182_AUTH_KEY = process.env.SAFE182_AUTH_KEY || '';

/**
 * TM 좌표를 WGS84로 변환
 */
function convertTMtoWGS84(x, y) {
    const result = proj4("EPSG:3857", "EPSG:4326", [x, y]);
    return {
        lon: result[0],
        lat: result[1]
    };
}

/**
 * 안심귀갓길 데이터 수집 및 RDS 저장
 */
async function fetchAndSaveSafeTrails() {
    console.log('🔄 안심귀갓길 데이터 수집 중...');
    console.log(`   📍 API Key: ${SEOUL_API_KEY ? '설정됨' : '❌ 없음'}`);
    
    try {
        // 먼저 총 데이터 개수 확인
        console.log('   ⏱️  데이터 개수 확인 중...');
        const testUrl = `http://openapi.seoul.go.kr:8088/${SEOUL_API_KEY}/xml/tbSafeReturnItem/1/1`;
        const testResponse = await axios.get(testUrl, { timeout: 30000 });
        
        const parser = new xml2js.Parser({ explicitArray: false });
        const testResult = await parser.parseStringPromise(testResponse.data);
        
        const totalCount = parseInt(testResult.tbSafeReturnItem?.list_total_count) || 0;
        console.log(`   📊 전체 데이터 개수: ${totalCount}개`);
        
        if (totalCount === 0) {
            console.log('   ⚠️  데이터가 없습니다.');
            return { success: false, error: 'No data available' };
        }
        
        // 데이터를 1000개씩 나눠서 가져오기
        let allRawData = [];
        const batchSize = 1000;
        let startIndex = 1;
        
        while (startIndex <= totalCount) {
            const endIndex = Math.min(startIndex + batchSize - 1, totalCount);
            const url = `http://openapi.seoul.go.kr:8088/${SEOUL_API_KEY}/xml/tbSafeReturnItem/${startIndex}/${endIndex}`;
            
            console.log(`   📥 데이터 다운로드 중: ${startIndex}~${endIndex} / ${totalCount}`);
            
            try {
                const response = await axios.get(url, { timeout: 30000 });
                const result = await parser.parseStringPromise(response.data);
                
                if (result.tbSafeReturnItem && result.tbSafeReturnItem.row) {
                    const rows = Array.isArray(result.tbSafeReturnItem.row)
                        ? result.tbSafeReturnItem.row
                        : [result.tbSafeReturnItem.row];
                    allRawData = allRawData.concat(rows);
                }
            } catch (batchError) {
                console.error(`   ❌ 페이지 ${startIndex}~${endIndex} 로드 실패:`, batchError.name);
            }
            
            startIndex = endIndex + 1;
            
            // API 호출 간격 (과도한 요청 방지)
            await new Promise(resolve => setTimeout(resolve, 200));
        }
        
        console.log(`   ✅ 총 ${allRawData.length}개 데이터 수집 완료`);
        const rawData = allRawData;
        
        // 데이터 변환 (POINT_WKT에서 좌표 추출)
        const data = [];
        rawData.forEach(item => {
            // POINT_WKT 파싱: "POINT (126.968590563668 37.5793826677127)"
            const pointMatch = item.POINT_WKT?.match(/POINT\s*\(\s*([\d.]+)\s+([\d.]+)\s*\)/);
            
            if (pointMatch) {
                const lon = parseFloat(pointMatch[1]);
                const lat = parseFloat(pointMatch[2]);
                
                data.push({
                    id: item.FACI_ID || '',
                    name: item.ASG_NM || '안심귀갓길',
                    lon: lon,
                    lat: lat,
                    facility_admin: item.INST_NM || null,
                    position: item.EMD_NM || null
                });
            }
        });
        
        console.log(`   📊 수집된 데이터: ${data.length}개`);
        
        console.log(`   📊 수집된 데이터: ${data.length}개`);
        
        // RDS에 저장
        console.log('   💾 RDS 저장 시작...');



        
        await rds.query('DELETE FROM safety_trails'); // 기존 데이터 삭제
        console.log('   🗑️  기존 데이터 삭제 완료');
        
        const result = await rds.batchInsert(
            'safety_trails',
            ['id', 'name', 'lon', 'lat', 'facility_admin', 'position'],
            data
        );
        
        console.log(`✅ 안심귀갓길 저장 완료: ${result.inserted}개`);
        return { success: true, count: result.inserted };
    } catch (error) {
        console.error('❌ 안심귀갓길 처리 실패:', error.name);
        console.error('   🔍 에러 스택:', error.name);
        return { success: false, error: error.name };
    }
}

/**
 * 경찰시설 데이터 수집 및 RDS 저장
 */
async function fetchAndSavePoliceFacilities() {
    console.log('🔄 경찰시설 데이터 수집 중...');
    console.log(`   📍 API Key: ${SAFE_MAP_API_KEY ? '설정됨' : '❌ 없음'}`);
    
    const url = `http://safemap.go.kr/openapi2/IF_0036`;

    
    try {
        console.log('   ⏱️  API 요청 시작...');
        const response = await axios.get(url, {
            params: {
                serviceKey: SAFE_MAP_API_KEY,
                pageNo: '1',
                numOfRows: '10000',
                returnType: 'xml'
            },
            timeout: 30000
        });
        
        // XML 파싱
        const parser = new xml2js.Parser({ explicitArray: false });
        const result = await parser.parseStringPromise(response.data);
        
        let items = [];
        if (result.response && result.response.body && result.response.body.items) {
            const rawItems = result.response.body.items.item;
            items = Array.isArray(rawItems) ? rawItems : [rawItems];
        }
        
        // 데이터 변환 (x, y 좌표를 WGS84로 변환)
        const data = [];
        items.forEach(item => {
            const tmX = parseFloat(item.x);
            const tmY = parseFloat(item.y);
            
            if (!isNaN(tmX) && !isNaN(tmY)) {
                const wgs84 = convertTMtoWGS84(tmX, tmY);
                
                data.push({
                    police: item.police || '',
                    facility_type: item.fclty_ty || '',
                    facility_name: item.fclty_nm || '',
                    tel: (item.telno === 'null' || !item.telno) ? null : item.telno,
                    lon: wgs84.lon,
                    lat: wgs84.lat
                });
            }
        });
        
        // RDS에 저장
        await rds.query('DELETE FROM police_facilities');
        const result2 = await rds.batchInsert(
            'police_facilities',
            ['police', 'facility_type', 'facility_name', 'tel', 'lon', 'lat'],
            data
        );
        
        console.log(`✅ 경찰시설 저장 완료: ${result2.inserted}개`);
        return { success: true, count: result2.inserted };
    } catch (error) {
        console.error('❌ 경찰시설 처리 실패:', error.name);
        return { success: false, error: error.name };
    }
}

/**
 * 안전지도 데이터 수집 및 RDS 저장
 */
async function fetchAndSaveSafetyMap() {
    console.log('🔄 안전지도 데이터 수집 중...');
    console.log(`   📍 Essential ID: ${SAFE182_ESSENTIAL_ID ? '설정됨' : '❌ 없음'}`);
    console.log(`   📍 Auth Key: ${SAFE182_AUTH_KEY ? '설정됨' : '❌ 없음'}`);
    
    const url = `https://www.safe182.go.kr/api/lcm/safeMap.do`;

    
    try {
        let page = 1;
        let allItems = [];
        let totalCount = 0;
        let hasMore = true;
        
        console.log('   ⏱️  API 페이지네이션 시작...');
        
        while (hasMore) {
            const params = new URLSearchParams();
            params.append('esntlId', SAFE182_ESSENTIAL_ID);
            params.append('authKey', SAFE182_AUTH_KEY);
            params.append('pageIndex', page.toString());
            params.append('pageUnit', '100');
            params.append('minX', '126.7340');
            params.append('maxX', '127.1833');
            params.append('minY', '37.4133');
            params.append('maxY', '37.7151');
            params.append('xmlUseYN', '');
            
            console.log(`   📥 페이지 ${page} 요청 중...`);
            
            const response = await axios.post(url, params.toString(), {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded'
                },
                timeout: 30000
            });
            
            const result = response.data;
            
            if (result && result.list && result.list.length > 0) {
                const batchItems = Array.isArray(result.list) ? result.list : [result.list];
                allItems = allItems.concat(batchItems);
                totalCount = result.totalCount || totalCount;
                hasMore = totalCount > allItems.length;
                console.log(`   📥 페이지 ${page}: ${allItems.length} / ${totalCount}`);
                page++;
            } else {
                console.log(`   ⚠️  페이지 ${page}: 데이터 없음`);
                hasMore = false;
            }
            
            // API 호출 간격
            if (hasMore) {
                await new Promise(resolve => setTimeout(resolve, 200));
            }
        }
        
        console.log(`   ✅ 총 ${allItems.length}개 데이터 수집 완료 (전체: ${totalCount})`);
        
        if (allItems.length === 0) {
            return { success: false, error: 'No data collected' };
        }
        
        // 데이터 변환
        const data = [];
        allItems.forEach(item => {
            const lon = parseFloat(item.lcinfoLo);
            const lat = parseFloat(item.lcinfoLa);
            
            if (!isNaN(lon) && !isNaN(lat)) {
                data.push({
                    name: item.bsshNm || '',
                    tel: item.telno || null,
                    type: parseInt(item.cl) || 0,
                    lon: lon,
                    lat: lat
                });
            }
        });
        
        // RDS에 저장
        await rds.query('DELETE FROM crime_areas');
        const result2 = await rds.batchInsert(
            'crime_areas',
            ['name', 'tel', 'type', 'lon', 'lat'],
            data
        );
        
        console.log(`✅ 안전지도 저장 완료: ${result2.inserted}개`);
        return { success: true, count: result2.inserted };
    } catch (error) {
        console.error('❌ 안전지도 처리 실패:', error.name);
        return { success: false, error: error.name };
    }
}

/**
 * 영문 행정동명을 한글로 변환
 */
function convertDistrictToKorean(districtEn) {
    const districtMapping = {
        'sadang': '사당', 'seocho': '서초', 'yeoksam': '역삼', 'daechi': '대치',
        'banpo': '반포', 'yangje': '양재', 'sangdo': '상도', 'hongje': '홍제',
        'seogyo': '서교', 'sinsa': '신사', 'amsa': '암사', 'guro': '구로',
        'mangwon': '망원', 'sinwol': '신월', 'seongsu': '성수', 'junggok': '중곡',
        'jamsil': '잠실', 'cheonho': '천호', 'banghwa': '방화', 'seongnae': '성내',
        'meeting_bridge1': '만남의다리1', 'meeting_bridge2': '만남의다리2'
    };
    
    let koreanName = districtEn
        .replace(/1\(il\)/g, '1').replace(/2\(i\)/g, '2').replace(/3\(sam\)/g, '3')
        .replace(/-dong$/, '동').replace(/-gu$/, '구')
        .toLowerCase();
    
    for (const [eng, kor] of Object.entries(districtMapping)) {
        if (koreanName.includes(eng)) {
            return koreanName.replace(eng, kor);
        }
    }
    
    return koreanName;
}

/**
 * 유동인구 데이터 수집 및 RDS 저장
 */
async function fetchAndSavePedestrianData() {
    console.log('🔄 유동인구 데이터 수집 중...');
    console.log(`   📍 API Key: ${SEOUL_API_KEY ? '설정됨' : '❌ 없음'}`);
    
    const baseUrl = `http://openapi.seoul.go.kr:8088/${SEOUL_API_KEY}/xml/IotVdata018`;
    
    try {
        // 총 데이터 개수 확인
        console.log('   ⏱️  데이터 개수 확인 중...');
        const testUrl = `${baseUrl}/1/1`;
        const testResponse = await axios.get(testUrl, { timeout: 30000 });
        
        const parser = new xml2js.Parser({ explicitArray: false });
        const testResult = await parser.parseStringPromise(testResponse.data);
        
        let totalCount = 0;
        if (testResult.IotVdata018 && testResult.IotVdata018.list_total_count) {
            totalCount = parseInt(testResult.IotVdata018.list_total_count);
        }
        
        if (totalCount === 0) {
            return { success: false, error: 'No data available' };
        }
        
        console.log(`   📊 전체 데이터 개수: ${totalCount}개`);
        
        if (totalCount === 0) {
            return { success: false, error: 'No data available' };
        }
        
        // 데이터를 1000개씩 나눠서 가져오기
        let allItems = [];
        const batchSize = 1000;
        let startIndex = 1;
        let successfulBatches = 0;
        let failedBatches = 0;
        
        console.log('   ⏱️  배치 다운로드 시작...');
        
        while (startIndex <= totalCount) {
            const endIndex = Math.min(startIndex + batchSize - 1, totalCount);
            const url = `${baseUrl}/${startIndex}/${endIndex}`;
            
            console.log(`   📥 데이터 다운로드 중: ${startIndex}~${endIndex} / ${totalCount}`);
            
            try {
                const response = await axios.get(url, { timeout: 30000 });
                const result = await parser.parseStringPromise(response.data);
                
                if (result && result.IotVdata018 && result.IotVdata018.row) {
                    const rows = Array.isArray(result.IotVdata018.row)
                        ? result.IotVdata018.row
                        : [result.IotVdata018.row];
                    allItems = allItems.concat(rows);
                    successfulBatches++;
                    console.log(`   ✅ 배치 성공: ${rows.length}개 추가 (누적: ${allItems.length}개)`);
                } else {
                    console.log(`   ⚠️  배치 ${startIndex}~${endIndex}: 데이터 없음`);
                }
            } catch (batchError) {
                failedBatches++;
                console.error(`   ❌ 페이지 ${startIndex}~${endIndex} 로드 실패:`, batchError.name);
            }
            
            startIndex = endIndex + 1;
            
            // API 호출 간격 (과도한 요청 방지)
            await new Promise(resolve => setTimeout(resolve, 200));
        }
        
        console.log(`   📊 배치 다운로드 완료: 성공 ${successfulBatches}개, 실패 ${failedBatches}개`);
        console.log(`   ✅ 총 ${allItems.length}개 데이터 수집 완료`);
        
        if (allItems.length === 0) {
            return { success: false, error: 'No data collected' };
        }
        
        // 데이터 가공
        const records = [];
        const districtMap = new Map();
        
        allItems.forEach(item => {
            const districtEn = item.ADMINISTRATIVE_DISTRICT;
            
            if (districtEn) {
                const districtKo = convertDistrictToKorean(districtEn);
                
                records.push({
                    districtName: districtKo,
                    autonomousDistrict: item.AUTONOMOUS_DISTRICT || null,
                    sensingTime: item.SENSING_TIME ? item.SENSING_TIME.replace('_', ' ') : null,
                    region: item.REGION || '',
                    visitorCount: parseInt(item.VISITOR_COUNT) || 0,
                    regDateTime: item.REG_DTTM || null,
                    modelName: item.MODEL_NM || null,
                    serialNo: item.SERIAL_NO || null
                });
                
                if (!districtMap.has(districtKo)) {
                    districtMap.set(districtKo, item.AUTONOMOUS_DISTRICT || null);
                }
            }
        });
        
        console.log(`   ✅ 데이터 처리 완료: ${allItems.length}개 항목, ${districtMap.size}개 행정동`);
        
        // 1. districts 테이블에 행정동 정보 저장
        await rds.query('DELETE FROM districts');
        const districtData = Array.from(districtMap.entries()).map(([name, autonomous]) => ({
            district_name: name,
            autonomous_district: autonomous
        }));
        
        await rds.batchInsert(
            'districts',
            ['district_name', 'autonomous_district'],
            districtData
        );
        
        // 2. district_id 매핑
        const districtRows = await rds.query('SELECT id, district_name FROM districts');
        const districtIdMap = new Map(districtRows.map(row => [row.district_name, row.id]));
        
        // 3. pedestrian_records 테이블에 레코드 저장
        await rds.query('DELETE FROM pedestrian_records');
        const pedestrianData = records.map(record => ({
            district_id: districtIdMap.get(record.districtName),
            sensing_time: record.sensingTime,
            region: record.region,
            visitor_count: record.visitorCount,
            reg_datetime: record.regDateTime,
            model_name: record.modelName,
            serial_no: record.serialNo
        }));
        
        const result = await rds.batchInsert(
            'pedestrian_records',
            ['district_id', 'sensing_time', 'region', 'visitor_count', 'reg_datetime', 'model_name', 'serial_no'],
            pedestrianData
        );
        
        console.log(`✅ 유동인구 저장 완료: ${result.inserted}개 레코드, ${districtData.length}개 행정동`);
        return { success: true, count: result.inserted, districts: districtData.length };
    } catch (error) {
        console.error('❌ 유동인구 처리 실패:', error.name);
        return { success: false, error: error.name };
    }
}

/**
 * Lambda 핸들러
 */
exports.handler = async (event) => {
    console.log('🚀 데이터 초기화 시작...');
    console.log('📅 실행 시간:', new Date().toISOString());
    console.log('');
    console.log('=== 환경 변수 확인 ===');


    console.log(`🔐 RDS_PASSWORD: ${process.env.RDS_PASSWORD ? '설정됨' : '❌ 없음'}`);


    console.log(`🔑 SEOUL_API_KEY: ${process.env.SEOUL_API_KEY ? '설정됨' : '❌ 없음'}`);
    console.log(`🔑 SAFE_MAP_API_KEY: ${process.env.SAFE_MAP_API_KEY ? '설정됨' : '❌ 없음'}`);
    console.log(`🔑 SAFE182_ESSENTIAL_ID: ${process.env.SAFE182_ESSENTIAL_ID ? '설정됨' : '❌ 없음'}`);
    console.log(`🔑 SAFE182_AUTH_KEY: ${process.env.SAFE182_AUTH_KEY ? '설정됨' : '❌ 없음'}`);
    console.log('');
    
    const results = {
        timestamp: new Date().toISOString(),
        tasks: {}
    };
    
    try {
        // 데이터베이스 및 테이블 생성
        console.log('🔧 데이터베이스 초기화 중...');
        await rds.ensureDatabase();
        console.log('');
        
        // 병렬로 모든 데이터 수집 및 저장
        const [safeTrails, police, safetyMap, pedestrian] = await Promise.allSettled([
            fetchAndSaveSafeTrails(),
            fetchAndSavePoliceFacilities(),
            fetchAndSaveSafetyMap(),
            fetchAndSavePedestrianData()
        ]);
        
        results.tasks.safeTrails = safeTrails.status === 'fulfilled' ? safeTrails.value : { success: false, error: 'Task failed' };
        results.tasks.police = police.status === 'fulfilled' ? police.value : { success: false, error: 'Task failed' };
        results.tasks.safetyMap = safetyMap.status === 'fulfilled' ? safetyMap.value : { success: false, error: 'Task failed' };
        results.tasks.pedestrian = pedestrian.status === 'fulfilled' ? pedestrian.value : { success: false, error: 'Task failed' };
        
        // 성공/실패 카운트
        const successCount = Object.values(results.tasks).filter(t => t.success).length;
        const totalCount = Object.keys(results.tasks).length;
        
        results.summary = {
            total: totalCount,
            success: successCount,
            failed: totalCount - successCount
        };
        
        console.log('\n📊 수집 완료:');
        console.log(`   성공: ${successCount}/${totalCount}`);
        console.log(`   실패: ${totalCount - successCount}/${totalCount}`);
        
        return {
            statusCode: successCount === totalCount ? 200 : 207, // 207 = Multi-Status
            body: JSON.stringify(results, null, 2)
        };
        
    } catch (error) {
        console.error('❌ 전체 프로세스 실패:', error.name);
        
        return {
            statusCode: 500,
            body: JSON.stringify({
                error: 'Data initialization failed',
                message: error.name,
                results
            })
        };
    } finally {
        // 연결 종료
        await rds.closePool();
    }
};
