# Deployment Guide

## Quick Deploy Options

### 1. Docker (Recommended)
```bash
# Build and run with Docker Compose
docker-compose up --build
```

### 2. Railway/Render/Fly.io
- Connect GitHub repo
- Set environment variables
- Deploy automatically

### 3. Vercel (Frontend) + Railway (Backend)
- Frontend: `vercel deploy frontend`
- Backend: `railway deploy backend`

---

## Environment Variables Required

| Variable | Description | Required |
|----------|-------------|----------|
| `OPENAI_API_KEY` | OpenAI API key for GPT-4o | No (mock works) |
| `OPENAI_MODEL` | Model to use | No (default: gpt-4o) |
| `USE_MOCK_AI` | Use mock provider | No (default: false) |
| `PORT` | Backend port | No (default: 3001) |
| `NODE_ENV` | Environment | No (default: production) |

---

## Docker Deployment

### docker-compose.yml
```yaml
version: '3.8'

services:
  backend:
    build: ./backend
    ports:
      - "3001:3001"
    environment:
      - NODE_ENV=production
      - PORT=3001
      - OPENAI_API_KEY=${OPENAI_API_KEY}
      - USE_MOCK_AI=${USE_MOCK_AI:-false}
    volumes:
      - ./backend/data:/app/data

  frontend:
    build: ./frontend
    ports:
      - "3000:3000"
    environment:
      - VITE_API_URL=http://localhost:3001
    depends_on:
      - backend

  # Optional: Nginx reverse proxy
  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
    depends_on:
      - frontend
      - backend
```

### Backend Dockerfile
```dockerfile
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY dist ./dist
COPY data ./data

EXPOSE 3001

CMD ["node", "dist/index.js"]
```

### Frontend Dockerfile
```dockerfile
FROM node:20-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 3000
CMD ["nginx", "-g", "daemon off;"]
```

---

## Platform-Specific Deployments

### Railway
1. `railway login`
2. `railway init`
3. `railway up`
4. Set env vars in dashboard

### Render
1. Create Web Service
2. Build: `cd backend && npm install && npm run build`
3. Start: `cd backend && npm start`
4. Add env vars

### Fly.io
```bash
fly launch --name ai-interview
fly secrets set OPENAI_API_KEY=xxx
fly deploy
```

### Vercel (Frontend Only)
```bash
cd frontend
vercel --prod
```
Set `VITE_API_URL` to your backend URL.

---

## Production Checklist

- [ ] Set `NODE_ENV=production`
- [ ] Configure `OPENAI_API_KEY` or `USE_MOCK_AI=true`
- [ ] Set up reverse proxy (nginx) for SSL
- [ ] Configure CORS for production domain
- [ ] Add rate limiting
- [ ] Set up logging/monitoring
- [ ] Configure health checks
- [ ] Set up database for session persistence (Redis/PostgreSQL)

---

## Health Check Endpoint
```
GET /api/health
```
Returns: `{ "status": "ok" }`