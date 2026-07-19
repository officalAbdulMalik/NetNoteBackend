module.exports = {
  apps: [
    {
      name: 'netnote-backend',
      script: 'server.js',
      cwd: '/root/opt/netnote/NetNoteBackend',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      max_memory_restart: '512M',
      env_file: '/root/opt/netnote/NetNoteBackend/.env',
      env: {
        NODE_ENV: 'production',
        PORT: '4000'
      },
      error_file: '/root/.pm2/logs/netnote-backend-error.log',
      out_file: '/root/.pm2/logs/netnote-backend-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,
      node_args: '--max-old-space-size=512',
      restart_delay: 3000,
      max_restarts: 10,
      min_uptime: '10s'
    }
  ]
}
