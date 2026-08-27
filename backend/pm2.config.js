module.exports = {
  apps: [
    {
      name: 'ems-transport-backend',
      script: './index.js',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'development',
        PORT: 5004
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: 5004
      },
      max_memory_restart: '500M',
      error_file: './logs/pm2_err.log',
      out_file: './logs/pm2_out.log',
      merge_logs: true,
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z'
    }
  ]
};
