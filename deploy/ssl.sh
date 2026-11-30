#!/bin/bash
# Fix CloudPanel acme regex, add Cloudflare real-ip, issue LE cert. Touches only marriage.arggbd.com.
set -euo pipefail
D=marriage.arggbd.com
V=/etc/nginx/sites-enabled/$D.conf
mkdir -p /root/backups && cp -a $V /root/backups/$D.conf.pre-acme
sed -i 's#\^/\\\\\.well-known/acme-challenge/#^/\\.well-known/acme-challenge/#' $V
grep -q 'location ^~ /.well-known/acme-challenge/' $V || sed -i "0,/server_name $D;/s##server_name $D;\n  location ^~ /.well-known/acme-challenge/ { allow all; }#" $V
if ! grep -q real_ip_header $V && grep -qE 'real_ip_header' /etc/nginx/sites-enabled/arggbd.com.conf; then
  grep -E 'set_real_ip_from|real_ip_header' /etc/nginx/sites-enabled/arggbd.com.conf > /tmp/marcf.inc
  sed -i "\#root /home/marriagearggbd/htdocs/$D;#r /tmp/marcf.inc" $V
fi
grep -q client_max_body_size $V || sed -i "0,/server_name $D;/s##server_name $D;\n  client_max_body_size 40m;#" $V
nginx -t && systemctl reload nginx || { cp /root/backups/$D.conf.pre-acme $V; nginx -t && systemctl reload nginx; echo REVERTED; exit 1; }
clpctl lets-encrypt:install:certificate --domainName=$D || echo "WARN: LE failed (Cloudflare proxy still serves HTTPS)"
echo SSL_DONE
