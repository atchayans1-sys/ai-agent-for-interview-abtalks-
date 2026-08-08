#!/bin/bash
# Production deployment script

set -e

echo "🚀 Starting deployment..."

# Check for required environment variables
if [ -z "$OPENAI_API_KEY" ] && [ "$USE_MOCK_AI" != "true" ]; then
    echo "⚠️  Warning: OPENAI_API_KEY not set. Set USE_MOCK_AI=true for demo mode."
fi

# Build and start services
echo "📦 Building Docker images..."
docker-compose build --no-cache

echo "🔧 Starting services..."
docker-compose up -d

# Wait for health checks
echo "⏳ Waiting for services to be healthy..."
sleep 10

# Check health
if curl -f http://localhost/api/health > /dev/null 2>&1; then
    echo "✅ Backend is healthy"
else
    echo "❌ Backend health check failed"
    docker-compose logs backend
    exit 1
fi

if curl -f http://localhost/ > /dev/null 2>&1; then
    echo "✅ Frontend is healthy"
else
    echo "❌ Frontend health check failed"
    docker-compose logs frontend
    exit 1
fi

echo "🎉 Deployment complete!"
echo "📱 Application available at: https://localhost"
echo "📊 API available at: https://localhost/api"
echo ""
echo "📝 Useful commands:"
echo "  View logs:    docker-compose logs -f"
echo "  Stop:         docker-compose down"
echo "  Restart:      docker-compose restart"
echo "  Update:       docker-compose pull && docker-compose up -d"