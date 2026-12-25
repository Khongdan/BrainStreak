// PM2 Ecosystem Config â€“ BrainStreak
// DĂ¹ng: pm2 start deploy/ecosystem.config.js

const path = require("path");
const APP_DIR = path.resolve(__dirname, "..");

module.exports = {
  apps: [
    {
      name: "brainstreak-server",
      script: path.join(APP_DIR, "server/index.js"),
      cwd: path.join(APP_DIR, "server"),

      // MĂ´i trÆ°á»ng production
      env: {
        NODE_ENV: "production",
      },

      // Khá»Ÿi Ä‘á»™ng láº¡i tá»± Ä‘á»™ng
      restart_delay: 3000,
      max_restarts: 10,
      min_uptime: "5s",

      // Giá»›i háº¡n bá»™ nhá»› (tá»± restart náº¿u vÆ°á»£t 300MB)
      max_memory_restart: "300M",

      // Log
      out_file: path.join(APP_DIR, "logs/server.log"),
      error_file: path.join(APP_DIR, "logs/server-error.log"),
      merge_logs: true,
      log_date_format: "YYYY-MM-DD HH:mm:ss",

      // KhĂ´ng watch file trong production
      watch: false,
    },
  ],
};
