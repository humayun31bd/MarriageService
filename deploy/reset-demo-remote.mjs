// Backup prod DB then reset demo profiles. Usage: node deploy/reset-demo-remote.mjs [count]
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
const n = Number(process.argv[2] || 600);
const A = '/home/marriagearggbd/htdocs/marriage.arggbd.com';
const cmd = `set -e
mkdir -p /root/backups
F=/root/backups/argg_marriage-$(date +%Y%m%d-%H%M%S).sql.gz
sudo -u postgres pg_dump argg_marriage | gzip > $F && ls -la $F
sudo -u marriagearggbd -H bash -lc 'cd ${A} && set -a && . ./.env.production && set +a && node scripts/reset-demo.mjs ${n}'`;
execFileSync('ssh', ['-i', path.join(os.homedir(), '.ssh', 'vps_83_ed25519'), '-o', 'BatchMode=yes', 'root@83.136.219.88', cmd], { stdio: ['ignore', 'inherit', 'inherit'], timeout: 600000 });
