#!/usr/bin/env bash
set -e

PORT="${PORT:-80}"

# Ajustar Apache al puerto asignado por Render (normalmente 10000)
sed -ri "s/Listen [0-9]+/Listen ${PORT}/g" /etc/apache2/ports.conf
sed -ri "s/<VirtualHost \*:[0-9]+>/<VirtualHost *:${PORT}>/g" /etc/apache2/sites-available/*.conf

# Asegurar carpetas y permisos de storage
mkdir -p /var/www/html/storage/app/public/vouchers \
         /var/www/html/storage/framework/cache \
         /var/www/html/storage/framework/sessions \
         /var/www/html/storage/framework/views \
         /var/www/html/storage/logs \
         /var/www/html/bootstrap/cache
chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache

# Crear enlace simbólico public/storage si no existe
php artisan storage:link --force || true

# Limpiar cachés previas para tomar las variables de entorno de Render
php artisan config:clear || true
php artisan route:clear || true

exec apache2-foreground
