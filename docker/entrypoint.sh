#!/bin/sh
set -eu

cd /var/www

if [ -z "${APP_KEY:-}" ]; then
    echo "ERROR: APP_KEY must be configured before the container starts." >&2
    exit 1
fi

mkdir -p \
    bootstrap/cache \
    storage/app/private \
    storage/app/public \
    storage/framework/cache/data \
    storage/framework/sessions \
    storage/framework/testing \
    storage/framework/views \
    storage/logs

chown -R www-data:www-data storage bootstrap/cache
chmod -R u=rwX,g=rwX,o=rX storage bootstrap/cache

# Fail the deployment early if the web user cannot write where the app needs to.
for directory in \
    bootstrap/cache \
    storage/app/private \
    storage/app/public \
    storage/framework/cache/data \
    storage/framework/sessions \
    storage/framework/views \
    storage/logs; do
    if ! su -s /bin/sh www-data -c "test -w $directory"; then
        echo "ERROR: www-data cannot write to /var/www/$directory." >&2
        exit 1
    fi
done

su -s /bin/sh www-data -c 'php artisan storage:link --force --no-interaction'

# storage:link exits successfully even when public/storage is a real directory.
if [ ! -L public/storage ] || [ ! -d public/storage ]; then
    echo "ERROR: public/storage is not a working link to storage/app/public." >&2
    exit 1
fi

su -s /bin/sh www-data -c 'php artisan config:cache --no-interaction'
su -s /bin/sh www-data -c 'php artisan route:cache --no-interaction'
su -s /bin/sh www-data -c 'php artisan view:cache --no-interaction'

exec "$@"
