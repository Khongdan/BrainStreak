# BrainStreak â€“ HÆ°á»›ng dáº«n Deploy Linux

## Kiáº¿n trĂºc há»‡ thá»‘ng

```
Internet
    â”‚
    â–¼
â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
â”‚  Nginx :80                              â”‚
â”‚  â”œâ”€â”€ /          â†’ dist/ (React SPA)     â”‚
â”‚  â””â”€â”€ /api/      â†’ localhost:3001        â”‚
â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜
                      â”‚
                      â–¼
â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
â”‚  Express.js :3001  (PM2)                â”‚
â”‚  â”œâ”€â”€ /api/auth                          â”‚
â”‚  â”œâ”€â”€ /api/questions                     â”‚
â”‚  â”œâ”€â”€ /api/exams                         â”‚
â”‚  â”œâ”€â”€ /api/attempts                      â”‚
â”‚  â””â”€â”€ /api/progress                      â”‚
â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜
                      â”‚
                      â–¼
â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
â”‚  PostgreSQL :5432                       â”‚
â”‚  Database: brainstreak                      â”‚
â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜
```

---

## CĂ¡ch 1: CĂ i Ä‘áº·t tá»± Ä‘á»™ng (Khuyáº¿n nghá»‹)

```bash
# Copy project lĂªn server
scp -r brainstreak-fixed/ user@your-server:/opt/brainstreak

# SSH vĂ o server
ssh user@your-server

# Cháº¡y script cĂ i Ä‘áº·t tá»± Ä‘á»™ng
cd /opt/brainstreak
sudo bash deploy/install.sh
```

Script tá»± Ä‘á»™ng lĂ m táº¥t cáº£:
- CĂ i Node.js 20, PostgreSQL, Nginx, PM2
- Táº¡o database + user PostgreSQL ngáº«u nhiĂªn
- Cháº¡y schema.sql khá»Ÿi táº¡o báº£ng
- Build frontend React
- Cáº¥u hĂ¬nh Nginx reverse proxy
- Khá»Ÿi Ä‘á»™ng backend vá»›i PM2
- Táº¡o script manage.sh Ä‘á»ƒ quáº£n lĂ½

---

## CĂ¡ch 2: CĂ i Ä‘áº·t thá»§ cĂ´ng tá»«ng bÆ°á»›c

### BÆ°á»›c 1 â€“ CĂ i Node.js 20
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo bash -
sudo apt-get install -y nodejs
node -v   # pháº£i tháº¥y v20.x.x
```

### BÆ°á»›c 2 â€“ CĂ i PostgreSQL
```bash
sudo apt-get install -y postgresql postgresql-contrib
sudo systemctl enable postgresql
sudo systemctl start postgresql
```

### BÆ°á»›c 3 â€“ Táº¡o database
```bash
sudo -u postgres psql << SQL
CREATE USER brainstreak_user WITH PASSWORD 'your_strong_password';
CREATE DATABASE brainstreak OWNER brainstreak_user;
GRANT ALL PRIVILEGES ON DATABASE brainstreak TO brainstreak_user;
SQL

# Khá»Ÿi táº¡o báº£ng
PGPASSWORD=your_strong_password psql -h localhost -U brainstreak_user -d brainstreak -f server/schema.sql
```

### BÆ°á»›c 4 â€“ Cáº¥u hĂ¬nh backend
```bash
cd server
cp .env.example .env
nano .env  # Ä‘iá»n DATABASE_URL vĂ  JWT_SECRET
```

File `.env`:
```
DATABASE_URL=postgresql://brainstreak_user:your_strong_password@localhost:5432/brainstreak
JWT_SECRET=random_string_at_least_32_chars
PORT=3001
NODE_ENV=production
```

### BÆ°á»›c 5 â€“ CĂ i PM2 vĂ  cháº¡y backend
```bash
sudo npm install -g pm2
cd server
npm install --production
pm2 start deploy/ecosystem.config.js
pm2 save
pm2 startup   # copy vĂ  cháº¡y lá»‡nh Ä‘Æ°á»£c in ra
```

### BÆ°á»›c 6 â€“ Build frontend
```bash
cd /opt/brainstreak
echo "VITE_API_URL=http://your-server-ip/api" > .env.production
npm install
npm run build
```

### BÆ°á»›c 7 â€“ CĂ i vĂ  cáº¥u hĂ¬nh Nginx
```bash
sudo apt-get install -y nginx

# Copy config máº«u
sudo cp deploy/nginx.conf.template /etc/nginx/sites-available/brainstreak

# Sá»­a Ä‘Æ°á»ng dáº«n vĂ  domain
sudo nano /etc/nginx/sites-available/brainstreak

# KĂ­ch hoáº¡t
sudo ln -s /etc/nginx/sites-available/brainstreak /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl restart nginx
```

---

## Quáº£n lĂ½ sau khi cĂ i Ä‘áº·t

```bash
bash manage.sh start      # Khá»Ÿi Ä‘á»™ng
bash manage.sh stop       # Dá»«ng
bash manage.sh restart    # Khá»Ÿi Ä‘á»™ng láº¡i
bash manage.sh status     # Xem tráº¡ng thĂ¡i
bash manage.sh logs       # Xem log realtime
bash manage.sh update     # Cáº­p nháº­t code má»›i
bash manage.sh db-backup  # Backup database
```

---

## ThĂªm HTTPS vá»›i Let's Encrypt (CĂ³ domain tháº­t)

```bash
sudo apt-get install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
sudo systemctl reload nginx
```

Certbot tá»± sá»­a nginx config vĂ  tá»± gia háº¡n certificate.

---

## Kiá»ƒm tra há»‡ thá»‘ng

```bash
# Backend Ä‘ang cháº¡y?
curl http://localhost:3001/api/health
# {"status":"ok","db":"connected"}

# Nginx Ä‘ang phá»¥c vá»¥?
curl http://localhost/
# HTML cá»§a trang chá»§

# PM2 status
pm2 status

# PostgreSQL cĂ³ káº¿t ná»‘i?
sudo -u postgres psql -d brainstreak -c "SELECT COUNT(*) FROM users;"
```
