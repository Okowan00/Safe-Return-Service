/**
 * API 엔드포인트 설정
 * 
 * SAM deploy 후 Lambda Function URL로 업데이트하세요
 * 예: https://function.example.org
 */

const API_CONFIG = {
  // Lambda API Gateway URL
  ENDPOINTS: {
    // 안심귀갓길 조회
    getSafeTrails: 'https://api.example.org/dev/api/getSafeTrails',
    
    // 안전시설 조회
    getSafePlaces: 'https://api.example.org/dev/api/getSafePlaces',
    
    // 범죄 위험지역 조회
    getCrimeArea: 'https://api.example.org/dev/api/getCrimeArea',
    
    // 유동인구 분석
    analyzePedestrianData: 'https://api.example.org/dev/api/analyzePedestrianData',
    
    // Gemini AI 챗봇
    geminiChat: 'https://api.example.org/dev/api/gemini'
  },
  
  // Lambda 배포 후 일괄 업데이트용 베이스 URL
  // 사용법: API_CONFIG.updateBaseUrl('https://your-api-gateway-url')
  updateBaseUrl: function(baseUrl) {
    const endpoints = Object.keys(this.ENDPOINTS);
    endpoints.forEach(key => {
      const path = new URL(this.ENDPOINTS[key]).pathname;
      this.ENDPOINTS[key] = baseUrl + path;
    });
    console.log('✅ API endpoints updated to:', baseUrl);
  }
};

// 하위 호환성을 위한 CONFIG (기존 코드 지원)
const CONFIG = {
  API_BASE_URL: 'https://api.example.org'
};

/**
 * Lambda 배포 후 사용 예시:
 * 
 * 1. API Gateway URL로 일괄 업데이트:
 *    API_CONFIG.updateBaseUrl('https://api.example.org/Prod');
 * 
 * 2. 개별 Function URL로 업데이트:
 *    API_CONFIG.ENDPOINTS.getSafeTrails = 'https://function.example.org';
 *    API_CONFIG.ENDPOINTS.getSafePlaces = 'https://function.example.org';
 */
