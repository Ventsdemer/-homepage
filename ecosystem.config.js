// PM2 process manager config
// Usage: pm2 start ecosystem.config.js

module.exports = {
  apps: [{
    name: 'homepage',
    script: 'server.js',
    cwd: '/home/app',
    env: {
      NODE_ENV: 'production',
      PORT: 3000,
    },
    instances: 1,
    exec_mode: 'fork',
    max_memory_restart: '300M',
    log_date_format: 'YYYY-MM-DD HH:mm:ss',
    // Restart if app crashes
    autorestart: true,
    // Wait 5s before restart
    min_uptime: '5s',
    max_restarts: 10,
  }],
};
