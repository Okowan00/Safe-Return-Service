const axios = require('axios');
const response = require('/opt/nodejs/response');
const { parseBody } = require('/opt/nodejs/utils');

/**
 * Gemini AI 챗봇 Lambda 함수
 * POST /api/gemini
 */
exports.handler = async (event) => {
    console.log('🤖 Gemini AI 챗봇 요청:');
    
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
        // 요청 바디 파싱
        const requestBody = parseBody(event);
        
        if (!requestBody || Object.keys(requestBody).length === 0) {
            return response.error('Request body is required', 400);
        }
        
        const geminiApiKey = process.env.GEMINI_API_KEY;
        
        if (!geminiApiKey) {
            console.error('❌ GEMINI_API_KEY가 설정되지 않았습니다.');
            return response.error('Gemini API key is not configured', 500);
        }
        
        // Gemini API 호출
        console.log('🌐 Gemini API 호출 중...');
        const apiResponse = await axios.post(
            'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent',
            requestBody,
            {
                headers: {
                    'Content-Type': 'application/json',
                    'x-goog-api-key': geminiApiKey
                },
                timeout: 30000 // 30초 타임아웃
            }
        );
        
        console.log('✅ Gemini API 응답 성공');
        
        return response.success(apiResponse.data);
        
    } catch (error) {
        console.error('❌ Gemini API 요청 실패:', error.name);
        
        let errorMessage = 'AI 응답 생성 중 오류가 발생했습니다.';
        let statusCode = 500;
        
        if (error.response) {
            // API 응답이 있는 경우

            statusCode = error.response.status;
            console.error('Gemini API 에러 응답:', error.name);
        } else if (error.request) {
            // 요청은 보냈지만 응답이 없는 경우
            errorMessage = 'Gemini API 서버로부터 응답이 없습니다.';
            console.error('Gemini API 응답 없음');
        } else {
            // 요청 설정 중 오류

            console.error('요청 설정 오류:', error.name);
        }
        
        return response.error(errorMessage, statusCode);
    }
};
