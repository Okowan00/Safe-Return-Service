#!/bin/bash

##############################################
# Safe Return Frontend 간단 배포 스크립트
# 
# 사용법:
#   1. ec2.zip과 deploy.sh를 같은 디렉토리에 배치
#   2. 실행: bash deploy.sh
##############################################

set -e  # 에러 발생 시 중단

echo "🚀 Safe Return Frontend 배포 시작..."

# 변수 설정
DEPLOY_DIR="/opt/safe-return-frontend"
BACKUP_DIR="/opt/safe-return-frontend-backup"
SERVICE_NAME="safe-return-frontend"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TEMP_DIR="/tmp/safe-return-deploy-$$"

# 1. 압축 파일 찾기
ZIP_FILE=""
if [ -f "$SCRIPT_DIR/ec2.zip" ]; then
    ZIP_FILE="$SCRIPT_DIR/ec2.zip"
elif [ -f "./ec2.zip" ]; then
    ZIP_FILE="./ec2.zip"
elif [ -f "/home/ec2-user/ec2.zip" ]; then
    ZIP_FILE="/home/ec2-user/ec2.zip"
else
    echo "❌ ec2.zip 파일을 찾을 수 없습니다."
    echo "   현재 디렉토리: $(pwd)"
    echo "   스크립트 디렉토리: $SCRIPT_DIR"
    exit 1
fi

echo "✓ 압축 파일 발견: $ZIP_FILE"

# 2. 임시 디렉토리에 압축 해제
echo "📦 압축 파일 해제 중..."
mkdir -p $TEMP_DIR
unzip -q "$ZIP_FILE" -d $TEMP_DIR

# 압축 해제 후 디렉토리 구조 확인
if [ -d "$TEMP_DIR/ec2" ]; then
    SOURCE_DIR="$TEMP_DIR/ec2"
elif [ -d "$TEMP_DIR" ] && [ -f "$TEMP_DIR/server.js" ]; then
    SOURCE_DIR="$TEMP_DIR"
else
    echo "❌ 압축 파일 구조가 올바르지 않습니다."
    rm -rf $TEMP_DIR
    exit 1
fi

echo "✓ 소스 디렉토리: $SOURCE_DIR"

# 3. 배포 디렉토리 백업 (선택사항)
if [ -d "$DEPLOY_DIR" ]; then
    echo "💾 기존 배포 백업 중..."
    sudo rm -rf $BACKUP_DIR
    sudo cp -r $DEPLOY_DIR $BACKUP_DIR
fi

# 4. 배포 디렉토리 생성 및 파일 복사
echo "📂 파일 복사 중..."
sudo rm -rf $DEPLOY_DIR
sudo mkdir -p $DEPLOY_DIR
sudo cp -r $SOURCE_DIR/* $DEPLOY_DIR/

# 5. Node.js 의존성 설치
echo "📦 Node.js 패키지 설치 중..."
cd $DEPLOY_DIR
sudo npm install --production

# 6. systemd 서비스 파일 생성 (없는 경우에만)
if [ ! -f /etc/systemd/system/$SERVICE_NAME.service ]; then
    echo "⚙️  systemd 서비스 생성 중..."
    sudo tee /etc/systemd/system/$SERVICE_NAME.service > /dev/null <<EOF
[Unit]
Description=Safe Return Frontend Server
After=network.target

[Service]
Type=simple
User=root
WorkingDirectory=$DEPLOY_DIR
ExecStart=/usr/bin/node $DEPLOY_DIR/server.js
Restart=always
RestartSec=10
StandardOutput=journal
StandardError=journal
SyslogIdentifier=safe-return-frontend

Environment=NODE_ENV=production
Environment=PORT=3000

[Install]
WantedBy=multi-user.target
EOF

    sudo systemctl daemon-reload
    sudo systemctl enable $SERVICE_NAME
fi

# 7. 서비스 재시작
echo "🔄 서비스 재시작 중..."
sudo systemctl restart $SERVICE_NAME

# 8. 임시 디렉토리 정리
rm -rf $TEMP_DIR

# 9. 서비스 상태 확인
sleep 2
if sudo systemctl is-active --quiet $SERVICE_NAME; then
    echo "✅ 배포 완료! 서비스가 정상 실행 중입니다."
    echo ""
    echo "📊 서비스 상태:"
    sudo systemctl status $SERVICE_NAME --no-pager -l
    echo ""
    echo "🌐 서비스 확인:"
    echo "   curl http://localhost:3000/health"
else
    echo "❌ 서비스 시작 실패!"
    echo ""
    echo "로그 확인:"
    sudo journalctl -u $SERVICE_NAME -n 50 --no-pager
    exit 1
fi

echo ""
echo "✨ 배포가 성공적으로 완료되었습니다!"
echo "   로그 확인: sudo journalctl -u $SERVICE_NAME -f"
