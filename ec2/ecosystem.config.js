/**
 * PM2 설정 파일
 * 프로덕션 환경에서 Node.js 프로세스 관리
 */

module.exports = {
  apps: [{
    name: 'safe-return-frontend',
    script: './server.js',
    instances: 'max', // CPU 코어 수만큼 인스턴스 생성
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    env_development: {
      NODE_ENV: 'development',
      PORT: 3000
    },
    // 로그 설정
    error_file: './logs/error.log',
    out_file: './logs/out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    merge_logs: true,
    // 자동 재시작
    watch: false,
    max_memory_restart: '500M',
    // 재시작 정책
    autorestart: true,
    max_restarts: 10,
    min_uptime: '10s',
    // Graceful reload/shutdown
    kill_timeout: 5000,
    listen_timeout: 3000,
    shutdown_with_message: true
  }]
};
