# 🏠 PropSense AI - Local Docker Setup Guide

## Prerequisites

1. **Install Docker Desktop**
   - Download from: https://www.docker.com/products/docker-desktop/
   - Works on Windows, Mac, and Linux
   - Docker Compose is included automatically

2. **Verify Installation**
   ```bash
   docker --version
   docker-compose --version
   ```

---

## 🚀 Quick Start (3 Simple Steps)

### Step 1: Download Your Project

Option A - From GitHub (if connected):
```bash
git clone <your-github-repo-url>
cd <project-folder>
```

Option B - Download ZIP from Emergent:
- Use the "Code Download" feature in Emergent
- Extract the ZIP file
- Open terminal in the extracted folder

### Step 2: Create Environment File

Create a `.env` file in the project root folder with:

```env
# Required for AI features (get from Emergent Profile > Universal Key)
EMERGENT_LLM_KEY=your_emergent_key_here
```

**Note:** A sample `.env.example` file is provided. You can copy it:
```bash
cp .env.example .env
# Then edit .env with your actual key
```

### Step 3: Build and Run

```bash
# Build and start all services
docker-compose up --build

# Wait 2-3 minutes for everything to build...
```

---

## ✅ Access Your App

Once running, open your browser:

| Service | URL |
|---------|-----|
| **Frontend (Main App)** | http://localhost |
| **Backend API** | http://localhost:8001 |
| **API Documentation** | http://localhost:8001/docs |

---

## 🔑 Test Credentials

| Role | Email | Password |
|------|-------|----------|
| **Admin** | admin@propertysense.ai | admin123 |
| **Seller** | seller@propertysense.ai | seller123 |

New users can register at: http://localhost/register

---

## 📋 Useful Commands

```bash
# Start in background (detached mode)
docker-compose up -d --build

# View logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f backend
docker-compose logs -f frontend

# Stop all services
docker-compose down

# Stop and remove all data (fresh start)
docker-compose down -v

# Restart a specific service
docker-compose restart backend
```

---

## 🔧 Troubleshooting

### Port Already in Use
```bash
# Check what's using port 80
# Windows: netstat -ano | findstr :80
# Mac/Linux: lsof -i :80

# Change port in docker-compose.yml if needed:
# frontend ports: "3000:80" instead of "80:80"
```

### MongoDB Connection Issues
```bash
# Check if MongoDB is running
docker-compose ps

# View MongoDB logs
docker-compose logs mongodb
```

### Rebuild After Code Changes
```bash
docker-compose up --build
```

---

## 🎯 Demo Checklist

Before your demo, verify these features work:

- [ ] Homepage loads correctly
- [ ] Property listings display
- [ ] Login with Admin credentials
- [ ] Login with Seller credentials
- [ ] AI Chatbot responds
- [ ] Language switcher (EN/AR) works
- [ ] Property search functions

---

## 📁 What's Running

| Container | Description | Port |
|-----------|-------------|------|
| `propsense-frontend` | React app served via Nginx | 80 |
| `propsense-backend` | FastAPI Python server | 8001 |
| `propsense-mongodb` | MongoDB database | 27017 |

---

## 💡 Tips for Demo

1. **Start fresh**: Run `docker-compose down -v` then `docker-compose up --build`
2. **Seed data**: Properties will persist in MongoDB volume
3. **AI Features**: Ensure your `EMERGENT_LLM_KEY` is valid for chatbot features

---

## Need Help?

If you encounter issues, check:
1. Docker Desktop is running
2. All containers show "Up" status: `docker-compose ps`
3. Backend logs for errors: `docker-compose logs backend`
