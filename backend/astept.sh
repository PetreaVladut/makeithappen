#!/bin/sh

echo "⏳ Aștept PostgreSQL pe $DB_HOST:$DB_PORT..."

while ! nc -z $DB_HOST $DB_PORT; do
  sleep 1
done

echo "✅ PostgreSQL e disponibil. Pornesc serverul Django..."
exec "$@"
