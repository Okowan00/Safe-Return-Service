#!/bin/bash

###############################################
# Nginx 재배포 스크립트 (설정만 업데이트)
###############################################

set -e

echo "🔄 Nginx 설정 업데이트 시작..."

# 색상 코드
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# 1. 설정 파일 백업
echo -e "${YELLOW}📋 기존 설정 백업...${NC}"
sudo cp /etc/nginx/conf.d/safe-return.conf /etc/nginx/conf.d/safe-return.conf.backup.$(date +%Y%m%d_%H%M%S) 2>/dev/null || true

# 2. 새 설정 복사
echo -e "${YELLOW}📁 새 설정 파일 복사...${NC}"
sudo cp nginx.conf /etc/nginx/conf.d/safe-return.conf

# 3. proxy_pass 수정 (도메인 → frontend_server)
echo -e "${YELLOW}🔧 Proxy 설정 수정...${NC}"
sudo sed -i 's|proxy_pass http://www.example.org;|proxy_pass http://frontend_server;|g' /etc/nginx/conf.d/safe-return.conf
sudo sed -i 's|proxy_pass http://example.org;|proxy_pass http://frontend_server;|g' /etc/nginx/conf.d/safe-return.conf

# 4. default_server 추가
echo -e "${YELLOW}⚙️  Default server 설정...${NC}"
sudo sed -i 's/listen 80;/listen 80 default_server;/' /etc/nginx/conf.d/safe-return.conf
sudo sed -i 's/listen \[::\]:80;/listen [::]:80 default_server;/' /etc/nginx/conf.d/safe-return.conf
sudo sed -i 's/listen 443 ssl http2;/listen 443 ssl http2 default_server;/' /etc/nginx/conf.d/safe-return.conf
sudo sed -i 's/listen \[::\]:443 ssl http2;/listen [::]:443 ssl http2 default_server;/' /etc/nginx/conf.d/safe-return.conf

# 5. nginx.conf에 conf.d include 추가 (없는 경우)
if ! grep -q "include /etc/nginx/conf.d/\*.conf;" /etc/nginx/nginx.conf; then
    echo -e "${YELLOW}📝 nginx.conf에 include 추가...${NC}"
    sudo sed -i '/include.*mime.types;/a\    include /etc/nginx/conf.d/*.conf;' /etc/nginx/nginx.conf
fi

# 6. 설정 검증
echo -e "${YELLOW}🔍 Nginx 설정 검증...${NC}"
if sudo nginx -t; then
    echo -e "${GREEN}✅ 설정 파일 유효${NC}"
else
    echo -e "${RED}❌ 설정 파일 오류${NC}"
    echo -e "${YELLOW}백업에서 복원 중...${NC}"
    sudo cp /etc/nginx/conf.d/safe-return.conf.backup.* /etc/nginx/conf.d/safe-return.conf 2>/dev/null || true
    exit 1
fi

# 7. Nginx 재시작
echo -e "${YELLOW}🔄 Nginx 재시작...${NC}"
sudo systemctl reload nginx

# 8. 상태 확인
echo ""
echo -e "${GREEN}✅ Nginx 설정 업데이트 완료!${NC}"
echo ""
echo -e "${YELLOW}=== 서비스 상태 ===${NC}"
sudo systemctl status nginx --no-pager | head -5
echo ""
echo -e "${YELLOW}=== 포트 확인 ===${NC}"
sudo netstat -tlnp | grep -E '(80|443)'
echo ""
echo -e "${YELLOW}=== 접속 테스트 ===${NC}"
echo -e "로컬: ${GREEN}$(curl -I -s -k https://localhost | head -1)${NC}"
echo -e "도메인: ${GREEN}$(curl -I -s https://www.example.org | head -1)${NC}"
echo ""
echo -e "${GREEN}🌐 https://www.example.org${NC}"
