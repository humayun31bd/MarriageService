// Deploy MarriageService to CloudPanel VPS (marriage.arggbd.com, port 3040).
// Usage: node deploy/deploy.mjs <step>   steps: provision | env | upload | remote | ssl | all
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';

const HOST = 'root@83.136.219.88';
const KEY = path.join(os.homedir(), '.ssh', 'vps_83_ed25519');
const U = 'marriagearggbd', DOMAIN = 'marriage.arggbd.com', PORT = 3040, NAME = 'marriage-service';
const APP = `/home/${U}/htdocs/${DOMAIN}`;
const ROOT = path.resolve(import.meta.dirname, '..');
const SEC = path.join(ROOT, 'deploy', '.secrets.json'); // gitignored

const ssh = (cmd, input) => execFileSync('ssh', ['-i', KEY, '-o', 'BatchMode=yes', HOST, cmd], { stdio: [input ? 'pipe' : 'ignore', 'inherit', 'inherit'], input });
const scp = (src, dst) => execFileSync('scp', ['-i', KEY, '-o', 'BatchMode=yes', src, `${HOST}:${dst}`], { stdio: ['ignore', 'inherit', 'inherit'] });

function secrets() {
  if (existsSync(SEC)) {
    const s = JSON.parse(readFileSync(SEC, 'utf8'));
    if (!s.adminPass) { s.adminPass = randomBytes(9).toString('base64url'); writeFileSync(SEC, JSON.stringify(s, null, 2)); }
    return s;
  }
  const r = () => randomBytes(24).toString('base64url');
  const s = { sitePass: r(), dbPass: r(), authSecret: randomBytes(32).toString('hex'), adminPass: randomBytes(9).toString('base64url') };
  writeFileSync(SEC, JSON.stringify(s, null, 2));
  return s;
}

const steps = {
  provision() {
    const s = secrets();
    scp(path.join(ROOT, 'deploy', 'provision.sh'), '/root/marriage-provision.sh');
    ssh(`bash /root/marriage-provision.sh '${s.sitePass}' '${s.dbPass}'`);
  },
  env() {
    const s = secrets();
    const env = {
      NODE_ENV: 'production',
      NEXT_PUBLIC_SITE_URL: `https://${DOMAIN}`,
      DATABASE_URL: `postgres://argg_marriage:${s.dbPass}@127.0.0.1:5432/argg_marriage`,
      AUTH_SECRET: s.authSecret,
      STORAGE_DIR: `/home/${U}/storage`,
      PORT: String(PORT),
    };
    const text = Object.entries(env).map(([k, v]) => `${k}=${v}`).join('\n') + '\n';
    ssh(`cat > ${APP}/.env.production && chown ${U}:${U} ${APP}/.env.production && chmod 600 ${APP}/.env.production`, text);
  },
  upload() {
    const tgz = path.join(os.tmpdir(), 'marriageweb.tgz');
    execFileSync('tar', ['-czf', tgz, '--exclude=node_modules', '--exclude=.next', '--exclude=.git', '--exclude=.env*', '--exclude=storage', '--exclude=deploy/.secrets.json', '-C', ROOT, '.'], { stdio: 'inherit' });
    scp(tgz, '/root/marriageweb.tgz');
  },
  remote() {
    const s = secrets();
    ssh(`set -e
rm -rf /tmp/marriagedeploy && mkdir /tmp/marriagedeploy && tar -xzf /root/marriageweb.tgz -C /tmp/marriagedeploy
rsync -a --delete --exclude .env.production --exclude node_modules --exclude .next /tmp/marriagedeploy/ ${APP}/
chown -R ${U}:${U} ${APP}
sudo -u ${U} -H bash -lc 'cd ${APP} && npm ci --no-audit --no-fund && set -a && . ./.env.production && set +a && node scripts/migrate.mjs && SEED_DEMO_COUNT=0 ADMIN_EMAIL=admin@arggbd.com ADMIN_PASSWORD=${s.adminPass} node scripts/seed.mjs && npm run build'
sudo -u ${U} -H bash -lc 'cd ${APP} && set -a && . ./.env.production && set +a && (pm2 describe ${NAME} >/dev/null 2>&1 && pm2 restart ${NAME} --update-env || pm2 start ecosystem.config.cjs) && pm2 save'
sleep 3 && curl -fsS http://127.0.0.1:${PORT}/api/health && echo && echo REMOTE_DONE`);
  },
  // node deploy/deploy.mjs photos <local-folder> [--replace] [--dry]
  photos() {
    const [src, ...fl] = process.argv.slice(3);
    if (!src || !existsSync(src)) throw new Error('usage: node deploy/deploy.mjs photos <local-folder> [--replace] [--dry]');
    const tgz = path.join(os.tmpdir(), 'marriagephotos.tgz');
    execFileSync('tar', ['-czf', tgz, '-C', path.resolve(src), '.'], { stdio: 'inherit' });
    scp(tgz, '/root/marriagephotos.tgz');
    ssh(`set -e
rm -rf /tmp/mphotos && mkdir /tmp/mphotos && tar -xzf /root/marriagephotos.tgz -C /tmp/mphotos && chown -R ${U}:${U} /tmp/mphotos
sudo -u ${U} -H bash -lc 'cd ${APP} && set -a && . ./.env.production && set +a && node scripts/import-photos.mjs /tmp/mphotos ${fl.join(' ')}'
rm -rf /tmp/mphotos /root/marriagephotos.tgz`);
  },
  // node deploy/deploy.mjs demophotos <local-folder with male/ and female/>
  demophotos() {
    const src = process.argv[3];
    if (!src || !existsSync(src)) throw new Error('usage: node deploy/deploy.mjs demophotos <folder>');
    const tgz = path.join(os.tmpdir(), 'marriagedemophotos.tgz');
    execFileSync('tar', ['-czf', tgz, '-C', path.resolve(src), '.'], { stdio: 'inherit' });
    scp(tgz, '/root/marriagedemophotos.tgz');
    ssh(`set -e
rm -rf /tmp/mdemo && mkdir /tmp/mdemo && tar -xzf /root/marriagedemophotos.tgz -C /tmp/mdemo && chown -R ${U}:${U} /tmp/mdemo
sudo -u ${U} -H bash -lc 'cd ${APP} && set -a && . ./.env.production && set +a && node scripts/import-demo-photos.mjs /tmp/mdemo'
rm -rf /tmp/mdemo /root/marriagedemophotos.tgz`);
  },
  ssl() {
    scp(path.join(ROOT, 'deploy', 'ssl.sh'), '/root/marriage-ssl.sh');
    ssh('bash /root/marriage-ssl.sh');
  },
};
const step = process.argv[2] || 'all';
for (const k of step === 'all' ? ['provision', 'env', 'upload', 'remote', 'ssl'] : [step]) { console.log(`== ${k}`); steps[k](); }
