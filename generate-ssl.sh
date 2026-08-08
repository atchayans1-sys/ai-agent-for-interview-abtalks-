#!/bin/bash
# Generate self-signed SSL certificate for local development

mkdir -p ssl

openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
    -keyout ssl/key.pem \
    -out ssl/cert.pem \
    -subj "/C=US/ST=State/L=City/O=Organization/CN=localhost" \
    -addext "subjectAltName=DNS:localhost,IP:127.0.0.1"

echo "✅ SSL certificates generated in ./ssl/"
echo "⚠️  For production, use Let's Encrypt or proper CA certificates"