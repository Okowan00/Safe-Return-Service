// static/js/index.js

const API_BASE_URL = typeof CONFIG !== 'undefined' ? CONFIG.API_BASE_URL : '';
const API_ENDPOINTS = typeof API_CONFIG !== 'undefined' ? API_CONFIG.ENDPOINTS : null;

$(document).ready(function () {
    
    // 범죄/위험지역 색상 정의
    const crimeTypeInfo = {
        '09': { color: '#FFD700', name: '아동안전지킴이집' },
        '13': { color: '#32CD32', name: '전국보호시설' },
        '16': { color: '#FF0000', name: '실종아동등 발생지역' },
        '17': { color: '#1E90FF', name: '청소년지원시설' },
        '18': { color: '#FF69B4', name: '원스톱지원센터' },
        '19': { color: '#9370DB', name: '피해여성쉼터' },
        '20': { color: '#FF4500', name: '우범지역및공폐허가' },
        '22': { color: '#00CED1', name: '아동복지시설' },
        '23': { color: '#FFA500', name: '노인복지시설' }
    };

    // 로고 클릭
    $("#home-link").on("click", function (e) {
        e.preventDefault();
        history.pushState(null, "", "/");
        loadPage("/");
    });

    // ==========================================
    // 페이지 로드 함수
    // ==========================================
    async function loadPage(path) {
        // 1. 지도 페이지 (Safe Map)
        if (path === "/safe-map" || path === "/") { 
            $("#main-content").html(`
                <div id="safe-map">
                    <div id="map"></div>
                    <div id="pedestrian-stats">
                        <h3>📊 유동인구 분석</h3>
                        <div class="stat-item"><div class="stat-label">현재 행정동</div><div id="current-district" class="stat-value" style="color:#2563eb;">위치 확인 중...</div></div>
                        <div class="stat-item"><div class="stat-label">평균 방문자 수</div><div id="avg-visitors" class="stat-value" style="color:#059669;">-</div></div>
                        <div class="stat-item"><div class="stat-label">🔥 가장 붐비는 곳</div><div id="max-region" class="stat-value" style="font-size:0.95rem;">-</div></div>
                        <div class="stat-item"><div class="stat-label">🍃 가장 한산한 곳</div><div id="min-region" class="stat-value" style="font-size:0.95rem;">-</div></div>
                    </div>
                </div>
            `);
            setTimeout(() => { if (typeof initMap === 'function') initMap(); }, 100);
        }
        
        // 2. 서비스 소개 페이지 (원본 HTML 그대로 유지)
        else if (path === "/safe-map-info") {
            $("#main-content").html(`
                <div class="service-container">
                    <div class="service-header"><h2>서비스 가이드</h2><p>안심 귀갓길 서비스의 주요 기능을 소개합니다.</p></div>
                    <div class="service-section"><h3>📍 지도 이용 방법</h3><div class="service-content"><p>현재 위치를 기반으로 주변 안전 정보를 자동으로 표시합니다. 지도를 이동하면 해당 위치 기준으로 정보가 갱신됩니다.</p><img src="/img/img1.png" alt="지도 사용" class="service-img"></div></div>
                    <div class="service-section"><h3>🔺 안심 귀갓길</h3><div class="service-content"><p><strong>하늘색 삼각형</strong>은 관리기관이 있는 구간, <strong>초록색</strong>은 일반 안심 귀갓길입니다.</p><img src="/img/img2.png" alt="안심귀갓길" class="service-img"></div></div>
                    <div class="service-section"><h3>🔵 경찰 시설</h3><div class="service-content"><p><strong>파란색 원</strong>은 지구대, 파출소 등 긴급 시 도움을 받을 수 있는 경찰 관서입니다.</p><img src="/img/img3.png" alt="경찰시설" class="service-img"></div></div>
                    <div class="service-section"><h3>🟥 안전 정보 범례</h3><div class="service-content"><p>다양한 안전 시설 및 주의 지역을 색상별로 구분하여 표시합니다.</p><div class="crime-type-grid">${Object.entries(crimeTypeInfo).map(([code, info]) => `<div class="crime-item"><span class="color-box" style="background-color: ${info.color};"></span><span>${info.name}</span></div>`).join('')}</div></div></div>
                </div>
            `);
        }
        
        // 3. AI 챗봇 페이지 (모바일 UI 개선 적용)
        else if (path === "/ai-chatbot") {
             $("#main-content").html(`
                <div class="chat-container">
                    <div class="service-header" style="margin-bottom:10px; padding-bottom:10px;">
                        <h2 style="font-size:1.5rem;">AI 안전 도우미</h2>
                        <p style="font-size:0.9rem;">위급 상황 대처법이나 안전 정보를 물어보세요.</p>
                    </div>
                    
                    <div id="chat-messages" class="chat-messages">
                        <div style="display:flex; justify-content:flex-start;">
                            <div style="background:#f3f4f6; padding:12px; border-radius:12px 12px 12px 0; max-width:85%; font-size:0.95rem;">
                                안녕하세요! 안심 귀갓길 AI 도우미입니다. 🤖<br>
                                "집에 가는 길인데 무서워", "주변에 파출소 있어?" 처럼 물어보세요.
                            </div>
                        </div>
                    </div>
                    
                    <div class="chat-input-box">
                        <input id="chatInput" placeholder="메시지를 입력하세요..." style="flex:1; padding:12px; border:1px solid #ddd; border-radius:8px; outline:none; font-size:1rem;">
                        <button id="ai-send-btn" style="padding:0 20px; background:#2563eb; color:white; border:none; border-radius:8px; cursor:pointer; font-weight:600; white-space:nowrap;">전송</button>
                    </div>
                </div>
            `);
            initChatBot();
        }
    }

    $("#safe-map-btn").on("click", (e) => { e.preventDefault(); history.pushState(null, "", "/safe-map"); loadPage("/safe-map"); });
    $("#safe-map-info-btn").on("click", (e) => { e.preventDefault(); history.pushState(null, "", "/safe-map-info"); loadPage("/safe-map-info"); });
    $("#ai-chatbot-btn").on("click", (e) => { e.preventDefault(); history.pushState(null, "", "/ai-chatbot"); loadPage("/ai-chatbot"); });
    $(window).on("popstate", () => loadPage(window.location.pathname));
    loadPage(window.location.pathname === "/" ? "/safe-map" : window.location.pathname);


    // =========================================================
    // [지도 관련 로직] - 사용자 원본 유지
    // =========================================================
    let map, myMarker, centerMarker, userLocationIntervalId;
    
    window.initMap = async function() {
        const { Map } = await google.maps.importLibrary("maps");
        const { Geocoder } = await google.maps.importLibrary("geocoding");
        const geocoder = new Geocoder();

        const initialCenter = { lat: 37.5665, lng: 126.9780 };
        map = new Map(document.getElementById("map"), {
            center: initialCenter, zoom: 17, mapId: "DEMO_MAP_ID",
            disableDefaultUI: false, zoomControl: true, mapTypeControl: false, streetViewControl: false, fullscreenControl: false
        });

        centerMarker = new CustomMarker(map, initialCenter, "#FF0000", "지도 중심");
        myMarker = new CustomMarker(map, initialCenter, "#2563eb", "내 위치");

        map.addListener("idle", () => { 
            const center = map.getCenter();
            centerMarker.setPosition({ lat: center.lat(), lng: center.lng() });
            
            fetchAsgList(center.lat(), center.lng());
            fetchPlcList(center.lat(), center.lng());
            fetchCrimeList(center.lat(), center.lng());
            fetchVisitorCount(center.lat(), center.lng());
        });

        let isFirstLocation = true;
        if (navigator.geolocation) {
            if (userLocationIntervalId) clearInterval(userLocationIntervalId);
            userLocationIntervalId = setInterval(() => {
                navigator.geolocation.getCurrentPosition((position) => {
                    const pos = { lat: position.coords.latitude, lng: position.coords.longitude };
                    myMarker.setPosition(pos);
                    // 처음 1회는 사용자의 위치로 지도를 이동 (원본 코드 유지)
                    if (isFirstLocation) {
                        map.setCenter(pos);
                        map.setZoom(17);
                        isFirstLocation = false;
                    }
                }, (err) => { console.warn("위치 정보 에러", err); }, { enableHighAccuracy: true });
            }, 2000); 
        }
        
        function fetchVisitorCount(lat, lng) {
            geocoder.geocode({ location: { lat, lng } }, (results, status) => {
                if (status === "OK" && results[0]) {
                    let dong = null;
                    const addressComponents = results[0].address_components;
                    for (let comp of addressComponents) {
                        if (comp.types.includes("sublocality_level_2") || comp.types.includes("sublocality_level_4")) {
                            dong = comp.long_name; break;
                        }
                    }
                    if (!dong) {
                        const match = results[0].formatted_address.match(/([가-힣]+(?:제?\d+)?동)/);
                        if (match) dong = match[1];
                    }
                    if(!dong) dong = "지역 확인 불가";

                    $("#pedestrian-stats").fadeIn();
                    $("#current-district").text(dong);

                    const analysisUrl = API_ENDPOINTS ? `${API_ENDPOINTS.analyzePedestrianData}?district=${encodeURIComponent(dong)}` : `${API_BASE_URL}/api/analyzePedestrianData?district=${encodeURIComponent(dong)}`;
                    
                    axios.get(analysisUrl).then(res => {
                        const data = res.data;
                        if(data && data.statistics) {
                            $("#avg-visitors").text(`${data.statistics.avg_visitors}명`);
                            $("#max-region").text(`${data.regionAnalysis.maxRegion.regionName}`);
                            $("#min-region").text(`${data.regionAnalysis.minRegion.regionName}`);
                        }
                    }).catch(err => { $("#avg-visitors").text("-"); });
                }
            });
        }
    };

    // =========================================================
    // [챗봇 핵심 로직] - 기능 업그레이드
    // =========================================================
    function initChatBot() {
        const chatArea = $("#chat-messages");
        function scrollToBottom() { chatArea.scrollTop(chatArea[0].scrollHeight); }

        $("#chatInput").on("keypress", function(e) { if(e.which === 13) $("#ai-send-btn").click(); });

        $("#ai-send-btn").on("click", function (e) {
            e.preventDefault();
            const userInput = $("#chatInput").val().trim();
            if (userInput === "") return;

            // 1. 사용자 메시지 표시
            chatArea.append(`<div style="display:flex; justify-content:flex-end;"><div style="background:#2563eb; color:white; padding:12px; border-radius:12px 12px 0 12px; max-width:85%; word-break:break-word;">${userInput}</div></div>`);
            scrollToBottom();
            $("#chatInput").val("");

            // 로딩
            const loadingId = 'loading-' + Date.now();
            chatArea.append(`<div id="${loadingId}" style="display:flex; margin-bottom:10px;"><div style="background:#f9fafb; color:#6b7280; padding:10px; border-radius:12px;">답변 생성 중...</div></div>`);
            scrollToBottom();

            // 2. 프롬프트 엔지니어링 (시스템 지침 주입)
            // {위치 요청} 태그 사용을 유도하여 버튼 생성 트리거
            const systemPrompt = `
                너는 안심귀갓길 서비스의 AI 도우미야.
                사용자의 안전을 최우선으로 생각하고, 위급 상황 대처법이나 범죄 예방 정보를 간결하게 안내해.
                
                [중요 규칙]
                사용자가 "주변에 뭐 있어?", "내 위치 알려줄게", "파출소 찾아줘" 같이 위치 기반 정보가 필요한 질문을 하면,
                답변 맨 마지막에 반드시 "{위치 요청}" 이라고 적어줘.
                그러면 앱에서 사용자에게 위치 제공 버튼을 보여줄거야.
                
                사용자 질문: [${userInput}]
            `;
            
            const chatUrl = API_ENDPOINTS ? API_ENDPOINTS.geminiChat : `${API_BASE_URL}/api/gemini`;

            axios.post(chatUrl, { contents: [{ parts: [{ text: systemPrompt }] }] })
            .then((response) => {
                $(`#${loadingId}`).remove();
                let aiText = "답변을 가져올 수 없습니다.";
                if (response.data?.candidates?.[0]?.content?.parts?.[0]?.text) {
                    aiText = response.data.candidates[0].content.parts[0].text;
                }

                // 3. {위치 요청} 태그 감지 및 처리
                let showLocationBtn = false;
                if (aiText.includes("{위치 요청}")) {
                    aiText = aiText.replace("{위치 요청}", ""); // 텍스트에서는 제거
                    showLocationBtn = true;
                }

                // AI 메시지 표시
                const msgId = 'msg-' + Date.now();
                chatArea.append(`
                    <div id="${msgId}" style="display:flex; justify-content:flex-start; flex-direction:column; gap:8px;">
                        <div style="background:#f3f4f6; padding:12px; border-radius:12px 12px 12px 0; max-width:85%; line-height:1.5;">${aiText}</div>
                        ${showLocationBtn ? `
                            <button class="location-share-btn" data-user-query="${userInput.replace(/"/g, '&quot;')}" style="align-self:flex-start; background:#2563eb; color:white; border:none; padding:8px 16px; border-radius:20px; font-size:0.9rem; cursor:pointer; box-shadow:0 2px 5px rgba(0,0,0,0.1);">
                                📍 내 위치 기반 정보 보기
                            </button>
                        ` : ''}
                    </div>
                `);
                scrollToBottom();

                // 4. 위치 제공 버튼 클릭 이벤트
                $(`#${msgId} .location-share-btn`).on("click", function() {
                    const btn = $(this);
                    const query = btn.data('user-query');
                    btn.text("위치 확인 중...").prop("disabled", true).css("background", "#9ca3af");

                    if (navigator.geolocation) {
                        navigator.geolocation.getCurrentPosition(async (pos) => {
                            const lat = pos.coords.latitude;
                            const lng = pos.coords.longitude;
                            
                            try {
                                const [safeRes, policeRes] = await Promise.all([
                                    axios.get(API_ENDPOINTS ? `${API_ENDPOINTS.getSafeTrails}?x=${lat}&y=${lng}` : `/api/getSafeTrails?x=${lat}&y=${lng}`),
                                    axios.get(API_ENDPOINTS ? `${API_ENDPOINTS.getSafePlaces}?x=${lat}&y=${lng}` : `/api/getSafePlaces?x=${lat}&y=${lng}`)
                                ]);
                                
                                const trails = safeRes.data.data ? safeRes.data.data.slice(0, 3) : [];
                                const polices = policeRes.data.data ? policeRes.data.data.slice(0, 3) : [];

                                // 데이터를 요약해서 AI에게 다시 전송
                                const contextPrompt = `
                                    사용자가 위치 정보를 제공했어.
                                    현재 위치: 위도 ${lat}, 경도 ${lng}
                                    
                                    [주변 정보]
                                    - 가까운 안심귀갓길: ${trails.map(t => t.name).join(', ') || '없음'}
                                    - 가까운 경찰시설: ${polices.map(p => `${p.facility_name}(${p.distance}m)`).join(', ') || '없음'}
                                    
                                    이 정보를 바탕으로 아까 사용자의 질문("${query}")에 대해 구체적으로 다시 답변해줘.
                                `;
                                
                                const loadingId2 = 'loading-' + Date.now();
                                chatArea.append(`<div id="${loadingId2}" style="display:flex;"><div style="background:#f9fafb; padding:10px; border-radius:12px; color:#6b7280;">주변 정보를 분석 중...</div></div>`);
                                scrollToBottom();
                                btn.parent().hide(); 

                                axios.post(chatUrl, { contents: [{ parts: [{ text: contextPrompt }] }] })
                                .then(res2 => {
                                    $(`#${loadingId2}`).remove();
                                    const finalAns = res2.data.candidates[0].content.parts[0].text;
                                    chatArea.append(`<div style="display:flex;"><div style="background:#e0f2fe; color:#0369a1; padding:12px; border-radius:12px 12px 12px 0; max-width:90%;">${finalAns}</div></div>`);
                                    scrollToBottom();
                                });
                            } catch (err) { btn.text("데이터 조회 실패").css("background", "#ef4444"); }
                        });
                    }
                });
            })
            .catch(() => { $(`#${loadingId}`).remove(); });
        });
    }

    // 데이터 호출 함수들 (원본 유지)
    let asgTriangles = [];
    let plcPoints = [];
    let crimeSquares = [];

    async function fetchAsgList(lat, lng) {
        asgTriangles.forEach(t => t.remove());
        asgTriangles = [];
        const url = API_ENDPOINTS ? `${API_ENDPOINTS.getSafeTrails}?x=${lat}&y=${lng}` : `/api/getSafeTrails?x=${lat}&y=${lng}`;
        try {
            const res = await axios.get(url);
            (res.data.data || []).forEach(t => {
                asgTriangles.push(new CustomTriangle(map, { lat: t.lat, lng: t.lon }, t.facility_admin ? "#00CED1" : "#32CD32", t.name, 20));
            });
        } catch(e) {}
    }

    async function fetchPlcList(lat, lng) {
        plcPoints.forEach(p => p.remove());
        plcPoints = [];
        const url = API_ENDPOINTS ? `${API_ENDPOINTS.getSafePlaces}?x=${lat}&y=${lng}` : `/api/getSafePlaces?x=${lat}&y=${lng}`;
        try {
            const res = await axios.get(url);
            (res.data.data || []).forEach(p => {
                plcPoints.push(new CustomPoint(map, { lat: p.lat, lng: p.lon }, "#2563eb", p.facility_name, 15));
            });
        } catch(e) {}
    }

    async function fetchCrimeList(lat, lng) {
        crimeSquares.forEach(s => s.remove());
        crimeSquares = [];
        const url = API_ENDPOINTS ? `${API_ENDPOINTS.getCrimeArea}?x=${lat}&y=${lng}` : `/api/getCrimeArea?x=${lat}&y=${lng}`;
        try {
            const res = await axios.get(url);
            (res.data.data || []).forEach(c => {
                const info = crimeTypeInfo[String(c.type).padStart(2, '0')] || { color: '#999', name: '기타' };
                crimeSquares.push(new CustomSquare(map, { lat: c.lat, lng: c.lon }, info.color, info.name, 20));
            });
        } catch(e) {}
    }
});