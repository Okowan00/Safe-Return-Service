> 수업 당시 작성한 참고 문서입니다. 공개본 설정은 루트 README.md를 먼저 확인하세요.

==============================================
Safe Return Frontend - EC2 배포 가이드
==============================================

📁 프로젝트 구조:
  server.js           - Express 서버 (HTTP, static 파일 제공)
  nginx.conf          - Nginx 리버스 프록시 설정 (HTTPS)
  ecosystem.config.js - PM2 프로세스 매니저 설정
  deploy.sh           - 자동 배포 스크립트
  static/             - 정적 파일 (HTML, CSS, JS)

🚀 EC2 배포 방법:

1. 파일 업로드 (SCP 또는 Git)
   scp -r ec2/* ec2-user@your-ec2-ip:/home/ec2-user/app/

2. EC2 접속
   ssh -i your-key.pem ec2-user@your-ec2-ip

3. 배포 스크립트 실행
   cd /home/ec2-user/app
   chmod +x deploy.sh
   ./deploy.sh

4. 도메인 설정
   - nginx.conf에서 your-domain.com 수정
   - DNS A 레코드를 EC2 IP로 설정

5. SSL 인증서 발급 (Let's Encrypt)
   sudo certbot --nginx -d your-domain.com -d www.your-domain.com

6. static/js/config.js 수정
   - API Gateway URL 설정

🔧 서버 관리 명령어:

PM2 (Node.js 프로세스):
  pm2 list                    - 프로세스 목록
  pm2 restart safe-return     - 재시작
  pm2 logs safe-return        - 로그 확인
  pm2 stop safe-return        - 중지
  pm2 monit                   - 모니터링

Nginx:
  sudo systemctl status nginx  - 상태 확인
  sudo systemctl restart nginx - 재시작
  sudo nginx -t                - 설정 검증
  sudo tail -f /var/log/nginx/safe-return-access.log - 로그

SSL 인증서 갱신:
  sudo certbot renew --dry-run  - 테스트
  sudo certbot renew            - 갱신

💡 주의사항:
  - EC2 Security Group에서 80, 443 포트 열기
  - Node.js 서버는 3000 포트 사용 (내부용)
  - Nginx가 80/443 포트로 받아서 3000으로 프록시
  - HTTPS는 Nginx가 처리, Node.js는 HTTP만
  - PM2가 클러스터 모드로 CPU 코어 수만큼 인스턴스 실행

🌐 엔드포인트:
  https://your-domain.com           - 메인 페이지
  https://your-domain.com/health    - 헬스체크
