#!/bin/bash
# ============================================================
#  BrainStreak â€“ Script cĂ i Ä‘áº·t tá»± Ä‘á»™ng trĂªn Linux
#  Cháº¡y: sudo bash deploy/install.sh
# ============================================================

set -e  # Dá»«ng náº¿u cĂ³ lá»—i

# â”€â”€ MĂ u sáº¯c output â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'
BLUE='\033[0;34m'; CYAN='\033[0;36m'; BOLD='\033[1m'; NC='\033[0m'

log()     { echo -e "${GREEN}âœ“${NC} $1"; }
info()    { echo -e "${BLUE}â„¹${NC} $1"; }
warn()    { echo -e "${YELLOW}â ${NC} $1"; }
error()   { echo -e "${RED}âœ— Lá»–I:${NC} $1"; exit 1; }
section() { echo -e "\n${BOLD}${CYAN}â”€â”€ $1 â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€${NC}"; }

# â”€â”€ Kiá»ƒm tra root â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
if [ "$EUID" -ne 0 ]; then
  error "Cáº§n cháº¡y vá»›i quyá»n root: sudo bash deploy/install.sh"
fi

# â”€â”€ Cáº¥u hĂ¬nh â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APP_USER="${SUDO_USER:-brainstreak}"
DOMAIN="${DOMAIN:-localhost}"
SERVER_PORT=3001

echo -e "\n${BOLD}â•”â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•—"
echo -e "â•‘   BrainStreak â€“ Linux Installer      â•‘"
echo -e "â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•${NC}"
echo ""
info "ThÆ° má»¥c á»©ng dá»¥ng : $APP_DIR"
info "NgÆ°á»i dĂ¹ng há»‡ thá»‘ng: $APP_USER"
info "Domain/IP         : $DOMAIN"
echo ""

# â”€â”€ 1. Cáº­p nháº­t há»‡ thá»‘ng â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
section "1. Cáº­p nháº­t há»‡ thá»‘ng"
apt-get update -qq
log "ÄĂ£ cáº­p nháº­t package list"

# â”€â”€ 2. CĂ i Node.js 20 â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
section "2. CĂ i Ä‘áº·t Node.js 20"
if ! command -v node &>/dev/null || [[ "$(node -v)" != v20* ]]; then
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash - 2>/dev/null
  apt-get install -y nodejs 2>/dev/null
  log "Node.js $(node -v) Ä‘Ă£ Ä‘Æ°á»£c cĂ i"
else
  log "Node.js $(node -v) Ä‘Ă£ cĂ³ sáºµn"
fi

# â”€â”€ 3. CĂ i PostgreSQL â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
section "3. CĂ i Ä‘áº·t PostgreSQL"
if ! command -v psql &>/dev/null; then
  apt-get install -y postgresql postgresql-contrib 2>/dev/null
  systemctl enable postgresql
  systemctl start postgresql
  log "PostgreSQL Ä‘Ă£ Ä‘Æ°á»£c cĂ i vĂ  khá»Ÿi Ä‘á»™ng"
else
  log "PostgreSQL $(psql --version | awk '{print $3}') Ä‘Ă£ cĂ³ sáºµn"
  systemctl start postgresql 2>/dev/null || true
fi

# â”€â”€ 4. Táº¡o database â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
section "4. Táº¡o Database"
DB_PASSWORD=$(openssl rand -base64 20 | tr -d '/+=' | head -c 16)
DB_NAME="brainstreak"
DB_USER="brainstreak_user"

# Táº¡o user vĂ  database PostgreSQL
sudo -u postgres psql -c "CREATE USER $DB_USER WITH PASSWORD '$DB_PASSWORD';" 2>/dev/null || \
  sudo -u postgres psql -c "ALTER USER $DB_USER WITH PASSWORD '$DB_PASSWORD';"

sudo -u postgres psql -c "CREATE DATABASE $DB_NAME OWNER $DB_USER;" 2>/dev/null || \
  sudo -u postgres psql -c "ALTER DATABASE $DB_NAME OWNER TO $DB_USER;"

sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE $DB_NAME TO $DB_USER;"

# Khá»Ÿi táº¡o schema
export PGPASSWORD="$DB_PASSWORD"
psql -h localhost -U "$DB_USER" -d "$DB_NAME" -f "$APP_DIR/server/schema.sql"
unset PGPASSWORD

log "Database '$DB_NAME' Ä‘Ă£ Ä‘Æ°á»£c táº¡o vĂ  khá»Ÿi táº¡o"

# â”€â”€ 5. CĂ i PM2 â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
section "5. CĂ i Ä‘áº·t PM2 (Process Manager)"
if ! command -v pm2 &>/dev/null; then
  npm install -g pm2 --silent
  log "PM2 Ä‘Ă£ Ä‘Æ°á»£c cĂ i"
else
  log "PM2 $(pm2 -v) Ä‘Ă£ cĂ³ sáºµn"
fi

# â”€â”€ 6. CĂ i Nginx â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
section "6. CĂ i Ä‘áº·t Nginx"
if ! command -v nginx &>/dev/null; then
  apt-get install -y nginx 2>/dev/null
  log "Nginx Ä‘Ă£ Ä‘Æ°á»£c cĂ i"
else
  log "Nginx $(nginx -v 2>&1 | awk -F/ '{print $2}') Ä‘Ă£ cĂ³ sáºµn"
fi

# â”€â”€ 7. Táº¡o file .env cho backend â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
section "7. Cáº¥u hĂ¬nh Backend"
JWT_SECRET=$(openssl rand -base64 48 | tr -d '\n')

cat > "$APP_DIR/server/.env" << ENV
DATABASE_URL=postgresql://${DB_USER}:${DB_PASSWORD}@localhost:5432/${DB_NAME}
JWT_SECRET=${JWT_SECRET}
PORT=${SERVER_PORT}
NODE_ENV=production
FRONTEND_URL=http://${DOMAIN}
ENV

log "File server/.env Ä‘Ă£ Ä‘Æ°á»£c táº¡o"

# â”€â”€ 8. CĂ i dependencies backend â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
section "8. CĂ i Ä‘áº·t dependencies Backend"
cd "$APP_DIR/server"
npm install --production --silent
log "Dependencies backend Ä‘Ă£ Ä‘Æ°á»£c cĂ i"

# â”€â”€ 9. Build frontend â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
section "9. Build Frontend"
cd "$APP_DIR"

# Táº¡o .env cho frontend
cat > "$APP_DIR/.env.production" << ENVFE
VITE_API_URL=http://${DOMAIN}/api
ENVFE

npm install --silent
npm run build
log "Frontend Ä‘Ă£ Ä‘Æ°á»£c build â†’ thÆ° má»¥c dist/"

# â”€â”€ 10. Cáº¥u hĂ¬nh PM2 â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
section "10. Khá»Ÿi Ä‘á»™ng Backend vá»›i PM2"
cd "$APP_DIR/server"

# Dá»«ng instance cÅ© náº¿u cĂ³
pm2 delete brainstreak-server 2>/dev/null || true

pm2 start index.js \
  --name "brainstreak-server" \
  --restart-delay 3000 \
  --max-memory-restart 300M \
  --log "$APP_DIR/logs/server.log" \
  --error "$APP_DIR/logs/server-error.log"

pm2 save
pm2 startup systemd -u root --hp /root 2>/dev/null | tail -1 | bash 2>/dev/null || true

log "PM2 Ä‘Ă£ khá»Ÿi Ä‘á»™ng brainstreak-server"

# â”€â”€ 11. Cáº¥u hĂ¬nh Nginx â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
section "11. Cáº¥u hĂ¬nh Nginx"
mkdir -p "$APP_DIR/logs"

cat > /etc/nginx/sites-available/brainstreak << NGINX
server {
    listen 80;
    server_name ${DOMAIN};

    # Gzip compression
    gzip on;
    gzip_types text/plain text/css application/javascript application/json image/svg+xml;
    gzip_min_length 1024;

    # Frontend â€“ phá»¥c vá»¥ file tÄ©nh tá»« dist/
    root ${APP_DIR}/dist;
    index index.html;

    # Cache assets tÄ©nh (JS, CSS, images)
    location ~* \.(js|css|png|jpg|jpeg|svg|ico|woff2)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
        try_files \$uri =404;
    }

    # API â€“ proxy tá»›i Express backend
    location /api/ {
        proxy_pass http://127.0.0.1:${SERVER_PORT};
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header Connection '';
        proxy_read_timeout 60s;
    }

    # SPA fallback â€“ tráº£ vá» index.html cho má»i route
    location / {
        try_files \$uri \$uri/ /index.html;
    }

    # Log
    access_log ${APP_DIR}/logs/nginx-access.log;
    error_log  ${APP_DIR}/logs/nginx-error.log;
}
NGINX

# KĂ­ch hoáº¡t site
ln -sf /etc/nginx/sites-available/brainstreak /etc/nginx/sites-enabled/brainstreak
rm -f /etc/nginx/sites-enabled/default 2>/dev/null || true

# Kiá»ƒm tra config nginx
nginx -t
systemctl enable nginx
systemctl restart nginx
log "Nginx Ä‘Ă£ Ä‘Æ°á»£c cáº¥u hĂ¬nh vĂ  khá»Ÿi Ä‘á»™ng láº¡i"

# â”€â”€ 12. Táº¡o script quáº£n lĂ½ â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
section "12. Táº¡o script quáº£n lĂ½"
cat > "$APP_DIR/manage.sh" << 'MANAGE'
#!/bin/bash
RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; BLUE='\033[0;34m'; NC='\033[0m'

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

case "$1" in
  start)
    echo -e "${GREEN}Khá»Ÿi Ä‘á»™ng brainstreak...${NC}"
    pm2 start brainstreak-server
    systemctl start nginx
    ;;
  stop)
    echo -e "${YELLOW}Dá»«ng brainstreak...${NC}"
    pm2 stop brainstreak-server
    ;;
  restart)
    echo -e "${BLUE}Khá»Ÿi Ä‘á»™ng láº¡i brainstreak...${NC}"
    pm2 restart brainstreak-server
    systemctl reload nginx
    ;;
  status)
    echo -e "${BLUE}â”€â”€ Tráº¡ng thĂ¡i Backend (PM2) â”€â”€${NC}"
    pm2 show brainstreak-server
    echo -e "\n${BLUE}â”€â”€ Tráº¡ng thĂ¡i Nginx â”€â”€${NC}"
    systemctl status nginx --no-pager -l
    ;;
  logs)
    echo -e "${BLUE}â”€â”€ Log Backend â”€â”€${NC}"
    pm2 logs brainstreak-server --lines 50
    ;;
  update)
    echo -e "${BLUE}Cáº­p nháº­t brainstreak...${NC}"
    cd "$APP_DIR"
    npm install --silent
    npm run build
    cd "$APP_DIR/server"
    npm install --production --silent
    pm2 restart brainstreak-server
    echo -e "${GREEN}âœ“ Cáº­p nháº­t hoĂ n táº¥t!${NC}"
    ;;
  db-backup)
    BACKUP_FILE="$APP_DIR/backup_$(date +%Y%m%d_%H%M%S).sql"
    source "$APP_DIR/server/.env"
    pg_dump "$DATABASE_URL" > "$BACKUP_FILE"
    echo -e "${GREEN}âœ“ Backup: $BACKUP_FILE${NC}"
    ;;
  *)
    echo "CĂ¡ch dĂ¹ng: bash manage.sh [start|stop|restart|status|logs|update|db-backup]"
    ;;
esac
MANAGE

chmod +x "$APP_DIR/manage.sh"
log "Script manage.sh Ä‘Ă£ Ä‘Æ°á»£c táº¡o"

# â”€â”€ Kiá»ƒm tra health â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
section "Kiá»ƒm tra há»‡ thá»‘ng"
sleep 2
if curl -sf "http://localhost:${SERVER_PORT}/api/health" | grep -q "connected"; then
  log "Backend API: OK"
else
  warn "Backend chÆ°a pháº£n há»“i â€” kiá»ƒm tra: pm2 logs brainstreak-server"
fi

if curl -sf "http://localhost/" | grep -q "html"; then
  log "Frontend Nginx: OK"
else
  warn "Nginx chÆ°a pháº£n há»“i â€” kiá»ƒm tra: nginx -t"
fi

# â”€â”€ TĂ³m táº¯t â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
echo ""
echo -e "${BOLD}${GREEN}â•”â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•—"
echo -e "â•‘         CĂ€I Äáº¶T HOĂ€N Táº¤T! đŸ‰              â•‘"
echo -e "â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•${NC}"
echo ""
echo -e "  đŸŒ Truy cáº­p á»©ng dá»¥ng : ${CYAN}http://${DOMAIN}${NC}"
echo -e "  đŸ”Œ Backend API        : ${CYAN}http://${DOMAIN}/api/health${NC}"
echo ""
echo -e "  đŸ“‹ Quáº£n lĂ½ á»©ng dá»¥ng:"
echo -e "     ${YELLOW}bash manage.sh start${NC}    â€“ Khá»Ÿi Ä‘á»™ng"
echo -e "     ${YELLOW}bash manage.sh stop${NC}     â€“ Dá»«ng"
echo -e "     ${YELLOW}bash manage.sh restart${NC}  â€“ Khá»Ÿi Ä‘á»™ng láº¡i"
echo -e "     ${YELLOW}bash manage.sh logs${NC}     â€“ Xem log"
echo -e "     ${YELLOW}bash manage.sh update${NC}   â€“ Cáº­p nháº­t code má»›i"
echo -e "     ${YELLOW}bash manage.sh db-backup${NC}â€“ Backup database"
echo ""
echo -e "  đŸ“ ThĂ´ng tin Ä‘Ă£ lÆ°u vĂ o: ${YELLOW}$APP_DIR/server/.env${NC}"
echo ""
