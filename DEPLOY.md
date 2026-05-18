# Despliegue de RadarPúblico en Raspberry Pi + Cloudflare Tunnel

Guía paso a paso para correr el MVP en una Raspberry Pi en tu casa, expuesto a
internet con HTTPS vía Cloudflare Tunnel y sin abrir puertos en el router.

Tiempo total estimado: **1-2 horas**, sin contar el backfill (12-18 h en
segundo plano).

---

## 0. Prerequisitos

- **Raspberry Pi 4 (4 GB+) o Pi 5** con Raspberry Pi OS 64-bit (Bookworm).
  Para flashear: [Raspberry Pi Imager](https://www.raspberrypi.com/software/).
- **SSD por USB 3.0**, ≥120 GB. Importante: SQLite en SD card se corrompe
  con el tiempo. Una SSD barata (25-40 €) es lo correcto.
- **Conexión Ethernet** (Wi-Fi también vale, pero menos estable para 24/7).
- **Una cuenta de Cloudflare** (gratuita) con un dominio gestionado por ellos.
  Si no tienes dominio, regístralo en DonDominio / Namecheap / Cloudflare
  Registrar — recomiendo `.es` para producto español, ~10 €/año.
- **Acceso SSH** a la Pi desde tu portátil. En la primera arrancada, conecta
  monitor + teclado o habilita SSH (poniendo un fichero vacío llamado `ssh`
  en la partición boot de la SD antes del primer arranque).

---

## 1. Preparar la Raspberry Pi

### 1.1 Actualizar sistema

Tras el primer login (usuario `pi` por defecto):

```bash
sudo apt update
sudo apt full-upgrade -y
sudo apt install -y git curl ufw
```

### 1.2 Configurar zona horaria y hostname

```bash
sudo timedatectl set-timezone Europe/Madrid
sudo hostnamectl set-hostname radar-pi
```

### 1.3 Firewall básico

Cloudflare Tunnel no necesita puertos abiertos al exterior, pero limitar
SSH solo a tu LAN es buena higiene:

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow from 192.168.0.0/16 to any port 22 proto tcp comment 'SSH LAN'
sudo ufw enable
sudo ufw status
```

(Si tu LAN es 192.168.1.x o 10.x.x.x, ajusta el rango.)

---

## 2. Montar la SSD como almacenamiento persistente

Conecta la SSD al USB 3.0 (el azul). Comprobar que el sistema la ve:

```bash
lsblk
# Debe aparecer algo como /dev/sda1
```

Formatear si está vacía (**borra todo en la SSD**):

```bash
sudo mkfs.ext4 -L radar-data /dev/sda1
```

Crear punto de montaje y montar:

```bash
sudo mkdir -p /mnt/ssd
sudo mount /dev/sda1 /mnt/ssd
sudo chown -R pi:pi /mnt/ssd
mkdir -p /mnt/ssd/radar/data /mnt/ssd/radar/backups
```

Montar al arranque automáticamente. Obtén el UUID:

```bash
sudo blkid /dev/sda1
# /dev/sda1: LABEL="radar-data" UUID="abcd1234-..." TYPE="ext4" ...
```

Edita `/etc/fstab` con el UUID:

```bash
sudo nano /etc/fstab
# Añadir esta línea al final (sustituye el UUID por el tuyo):
UUID=abcd1234-... /mnt/ssd ext4 defaults,noatime,nofail 0 2
```

`nofail` evita que la Pi no arranque si la SSD no está conectada.

Probar que el fstab está OK sin reiniciar:

```bash
sudo umount /mnt/ssd
sudo mount -a
ls /mnt/ssd/radar/   # debe seguir mostrando data/ y backups/
```

---

## 3. Instalar Node.js 20 LTS

Usamos el repositorio oficial de NodeSource (paquete .deb mantenido).
Evitamos `nvm` porque no necesitamos múltiples versiones en un servidor:

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
node --version    # debe decir v20.x
npm --version
```

---

## 4. Clonar el proyecto

```bash
cd ~
git clone https://github.com/javipichu/Web_opo_V2.git radar
cd radar
```

---

## 5. Configurar y compilar el backend

### 5.1 Variables de entorno

```bash
cd /home/pi/radar/backend
cp .env.example .env
nano .env
```

Edita estos valores **obligatoriamente**:

```env
NODE_ENV=production
PORT=3001
DATABASE_PATH=/mnt/ssd/radar/data/radar.db
CORS_ORIGIN=https://radarpublico.tu-dominio.es

# Generar un JWT_SECRET de verdad (>= 32 chars). Comando útil:
#   openssl rand -base64 48
JWT_SECRET=<PEGA_AQUI_EL_GENERADO>

# Activamos cron diario en producción
CRON_ENABLED=true
CRON_SCHEDULE=0 8 * * *

# Estamos detrás de Cloudflare Tunnel
TRUST_PROXY=true
```

Si dejas el `JWT_SECRET` con el valor del .env.example, **el backend
fallará al arrancar con `NODE_ENV=production`**. Es intencional.

### 5.2 Instalar dependencias y aplicar migrations

```bash
npm install --omit=dev   # ~2-3 min en Pi 4
npm run migrate          # crea la DB en /mnt/ssd/radar/data/radar.db
```

### 5.3 Smoke test manual

```bash
npm start
# En otra ventana:  curl http://localhost:3001/health
# Debe responder {"status":"ok","db":true,...}
# Ctrl+C para parar
```

---

## 6. Configurar y compilar el frontend

### 6.1 Variables de build

```bash
cd /home/pi/radar/frontend
cp .env.example .env.local 2>/dev/null || true
nano .env.local
```

Contenido:

```env
NEXT_PUBLIC_API_BASE=https://api.radarpublico.tu-dominio.es
```

**Importante**: Next.js inyecta `NEXT_PUBLIC_*` en build-time. Si cambias
la URL del backend en el futuro, hay que volver a hacer `npm run build`.

### 6.2 Instalar y compilar

```bash
npm install         # ~3-5 min en Pi 4
npm run build       # ~2-3 min en Pi 4
```

### 6.3 Smoke test

```bash
npm start           # arranca en :3000 en modo producción
# En otra ventana: curl -I http://localhost:3000/
# Debe devolver HTTP/1.1 200 OK
# Ctrl+C
```

---

## 7. Crear los servicios systemd

Esto hace que **backend y frontend arranquen solos al encender la Pi** y
se reinicien si crashean.

### 7.1 Backend

```bash
sudo nano /etc/systemd/system/radar-backend.service
```

Contenido:

```ini
[Unit]
Description=RadarPublico backend (Express)
After=network-online.target mnt-ssd.mount
Wants=network-online.target

[Service]
Type=simple
User=pi
WorkingDirectory=/home/pi/radar/backend
EnvironmentFile=/home/pi/radar/backend/.env
ExecStart=/usr/bin/node src/server.js
Restart=on-failure
RestartSec=5
StandardOutput=journal
StandardError=journal
SyslogIdentifier=radar-backend

# Endurecimiento básico
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=read-only
ReadWritePaths=/mnt/ssd/radar /home/pi/radar/backend
PrivateTmp=true

[Install]
WantedBy=multi-user.target
```

### 7.2 Frontend

```bash
sudo nano /etc/systemd/system/radar-frontend.service
```

Contenido:

```ini
[Unit]
Description=RadarPublico frontend (Next.js)
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=pi
WorkingDirectory=/home/pi/radar/frontend
Environment=NODE_ENV=production
Environment=PORT=3000
ExecStart=/usr/bin/npm start
Restart=on-failure
RestartSec=5
StandardOutput=journal
StandardError=journal
SyslogIdentifier=radar-frontend

NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=read-only
ReadWritePaths=/home/pi/radar/frontend
PrivateTmp=true

[Install]
WantedBy=multi-user.target
```

### 7.3 Activar y arrancar

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now radar-backend radar-frontend
sudo systemctl status radar-backend radar-frontend --no-pager
```

Si algo falla, mirar logs en directo:

```bash
journalctl -u radar-backend -f
journalctl -u radar-frontend -f
```

---

## 8. Cloudflare Tunnel

### 8.1 Verifica el dominio en Cloudflare

En el dashboard de Cloudflare, tu dominio (`tu-dominio.es`) debe estar
añadido y los nameservers del registrador deben apuntar a Cloudflare.
Sin esto, el túnel no podrá publicar subdominios.

### 8.2 Instalar `cloudflared` en la Pi

```bash
curl -L --output cloudflared.deb https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-arm64.deb
sudo dpkg -i cloudflared.deb
cloudflared --version
```

### 8.3 Autenticar con tu cuenta Cloudflare

```bash
cloudflared tunnel login
```

Abre una URL en la terminal. Cópiala en un navegador en tu portátil,
elige tu dominio. Tras autorizar, la Pi recibe el certificado en
`~/.cloudflared/cert.pem`.

### 8.4 Crear el túnel

```bash
cloudflared tunnel create radar
# Anotar el "Tunnel ID" que muestra (UUID largo)
```

Esto crea `~/.cloudflared/<UUID>.json` con las credenciales.

### 8.5 Mapear subdominios

```bash
cloudflared tunnel route dns radar radarpublico.tu-dominio.es
cloudflared tunnel route dns radar api.radarpublico.tu-dominio.es
```

Cloudflare crea automáticamente los registros DNS CNAME.

### 8.6 Fichero de configuración

```bash
sudo mkdir -p /etc/cloudflared
sudo nano /etc/cloudflared/config.yml
```

Contenido (sustituye `<UUID>` y `tu-dominio.es`):

```yaml
tunnel: <UUID>
credentials-file: /home/pi/.cloudflared/<UUID>.json

ingress:
  - hostname: api.radarpublico.tu-dominio.es
    service: http://localhost:3001
  - hostname: radarpublico.tu-dominio.es
    service: http://localhost:3000
  - service: http_status:404
```

### 8.7 Instalar cloudflared como systemd service

```bash
sudo cloudflared service install
sudo systemctl enable --now cloudflared
sudo systemctl status cloudflared --no-pager
```

### 8.8 Probar acceso público

Desde cualquier dispositivo:

```bash
curl https://api.radarpublico.tu-dominio.es/health
# {"status":"ok","db":true,...}

curl -I https://radarpublico.tu-dominio.es/
# HTTP/2 200
```

Si responde, **el sistema ya está en internet con HTTPS**.

---

## 9. Crear el primer administrador

Con el backend ya corriendo, registra tu cuenta normal por la web
(`https://radarpublico.tu-dominio.es/register`) y luego desde la Pi:

```bash
cd /home/pi/radar/backend
npm run grant-admin -- tu@email.com
npm run grant-admin -- --list   # comprueba
```

A partir de aquí entras a `/admin` desde el navegador con esa cuenta.

---

## 10. Lanzar el backfill de los últimos 12 meses

Esto puede tardar **12-18 horas** dependiendo del volumen del BOE.
Lo lanzamos en una sesión `tmux` o `screen` para que sobreviva a la
desconexión SSH:

```bash
sudo apt install -y tmux
tmux new -s backfill
cd /home/pi/radar/backend
npm run backfill -- --days 365
# Ctrl+B, luego D para desacoplar y dejarlo corriendo
```

Para volver a ver el progreso después:

```bash
tmux attach -t backfill
```

Es idempotente: si se interrumpe, vuelves a lanzar el mismo comando y
sigue donde lo dejó.

---

## 11. Operación día a día

### Logs

```bash
journalctl -u radar-backend -f         # backend en tiempo real
journalctl -u radar-frontend -f        # frontend en tiempo real
journalctl -u cloudflared -f           # túnel en tiempo real
journalctl -u radar-backend --since "1 hour ago"
```

### Reiniciar tras un cambio en el código

```bash
cd /home/pi/radar
git pull

# Si cambió backend
cd backend
npm install --omit=dev
npm run migrate
sudo systemctl restart radar-backend

# Si cambió frontend (siempre rebuild)
cd ../frontend
npm install
npm run build
sudo systemctl restart radar-frontend
```

### Estado general

```bash
systemctl status radar-backend radar-frontend cloudflared --no-pager
df -h /mnt/ssd     # espacio libre en la SSD
free -m            # RAM
```

### Cron diario

Con `CRON_ENABLED=true` en `.env`, el backend ejecuta scrape + transform
del BOE de hoy todos los días a las 08:00 (UTC). El log queda en
`journalctl -u radar-backend`. No hace falta tocar nada del SO.

---

## 12. Troubleshooting

| Síntoma | Causa probable | Solución |
|---|---|---|
| `/health` responde 200 en local pero la URL pública no llega | Túnel caído | `sudo systemctl restart cloudflared` y mirar logs |
| Backend no arranca: `FATAL: JWT_SECRET tiene el valor default` | Te dejaste el .env de ejemplo | Genera secret con `openssl rand -base64 48` y mete en `.env` |
| Rate limit dispara aleatoriamente a usuarios distintos | Falta `TRUST_PROXY=true` | El backend ve la IP del túnel local en todos, los acumula. Activar en `.env` y reiniciar |
| Frontend carga vacío o llama a `http://localhost:3001` | `NEXT_PUBLIC_API_BASE` mal en build-time | Reeditar `.env.local` y volver a `npm run build` |
| SSD se llena rápido | Logs del scrape o WAL acumulado | `du -sh /mnt/ssd/radar/data/*` para localizar. Backup + `sqlite3 ... 'PRAGMA wal_checkpoint(TRUNCATE);'` |
| `journalctl -u radar-backend` muestra `EACCES` | Permisos de la SSD | `sudo chown -R pi:pi /mnt/ssd/radar` |

---

## 13. Próximo paso recomendado

Una vez todo esté funcionando, monta los **backups automáticos**
(siguiente documento, `BACKUPS.md`): script nocturno que copia la DB
de `/mnt/ssd/radar/data/radar.db` a un destino remoto (Backblaze B2 ~5
céntimos/GB) o a un disco USB secundario, con retención de 14 días.

Sin backup, **un fallo de SSD borra meses de trabajo**.
