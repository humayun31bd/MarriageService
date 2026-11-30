#!/bin/bash
# Provision marriage.arggbd.com on CloudPanel VPS. Idempotent. Usage: provision.sh <siteUserPass> <dbPass>
set -euo pipefail
SITE_PASS="$1"; DB_PASS="$2"
DOMAIN=marriage.arggbd.com
U=marriagearggbd
PORT=3040
if [ ! -d /home/$U ]; then
  clpctl site:add:nodejs --domainName=$DOMAIN --nodejsVersion=22 --appPort=$PORT --siteUser=$U --siteUserPassword="$SITE_PASS"
fi
dpkg -s postgresql-16-pgvector >/dev/null 2>&1 || DEBIAN_FRONTEND=noninteractive apt-get install -y postgresql-16-pgvector >/dev/null || echo "WARN: pgvector install failed"
sudo -u postgres psql -v ON_ERROR_STOP=1 <<SQL
do \$\$ begin
  if not exists (select from pg_roles where rolname='argg_marriage') then create role argg_marriage login password '$DB_PASS';
  else alter role argg_marriage password '$DB_PASS'; end if;
end \$\$;
SQL
sudo -u postgres psql -tc "select 1 from pg_database where datname='argg_marriage'" | grep -q 1 || sudo -u postgres createdb -O argg_marriage argg_marriage
sudo -u postgres psql -d argg_marriage -c "create extension if not exists pgcrypto; create extension if not exists citext; create extension if not exists vector;" || true
mkdir -p /home/$U/htdocs/$DOMAIN /home/$U/storage
chown -R $U:$U /home/$U/storage
echo PROVISIONED
