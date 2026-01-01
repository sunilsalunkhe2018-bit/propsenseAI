# 🏠 PropSense AI - Easy Local Setup (No Docker)

## Prerequisites

### 1. Install Python 3.10+
- Download from: https://www.python.org/downloads/
- ✅ Check "Add Python to PATH" during installation

### 2. Install Node.js 18+
- Download from: https://nodejs.org/
- Choose the LTS version

### 3. MongoDB (Choose ONE option)

**Option A: Free Cloud MongoDB (Easiest - No Install!)**
1. Go to https://www.mongodb.com/cloud/atlas
2. Click "Try Free" → Create account
3. Create a FREE cluster (M0 Sandbox)
4. Click "Connect" → "Connect your application"
5. Copy the connection string (looks like: `mongodb+srv://username:password@cluster.xxxxx.mongodb.net/`)

**Option B: Install MongoDB Locally**
- Download from: https://www.mongodb.com/try/download/community
- Install with default settings
- MongoDB will run on: `mongodb://localhost:27017`

---

## Setup Steps

### Step 1: Open TWO terminal windows

You'll need one for backend, one for frontend.

---

### Step 2: Backend Setup (Terminal 1)

```bash
# Navigate to backend folder
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# Mac/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Install emergentintegrations (required for AI features)
pip install emergentintegrations --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/
```

**Create/Edit `backend/.env` file:**
```env
MONGO_URL=mongodb://localhost:27017
DB_NAME=propsense_db
EMERGENT_LLM_KEY=sk-emergent-7B05d0467B2E520651
FRONTEND_URL=http://localhost:3000
CORS_ORIGINS=*
```

> ⚠️ If using MongoDB Atlas, replace `MONGO_URL` with your Atlas connection string

**Start the backend:**
```bash
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

✅ Backend runs at: http://localhost:8001
✅ API Docs at: http://localhost:8001/docs

---

### Step 3: Frontend Setup (Terminal 2)

```bash
# Navigate to frontend folder
cd frontend

# Install dependencies
npm install
# OR if you have yarn:
yarn install
```

**Create/Edit `frontend/.env` file:**
```env
REACT_APP_BACKEND_URL=http://localhost:8001
```

**Start the frontend:**
```bash
npm start
# OR
yarn start
```

✅ Frontend runs at: http://localhost:3000

---

## 🎉 You're Done!

Open http://localhost:3000 in your browser.

### Test Credentials
| Role | Email | Password |
|------|-------|----------|
| Admin | admin@propertysense.ai | admin123 |
| Seller | seller@propertysense.ai | seller123 |

---

## Quick Troubleshooting

### "Module not found" error (Backend)
```bash
pip install -r requirements.txt
```

### "npm not recognized" error
Restart your terminal after installing Node.js

### MongoDB connection error
- Check MongoDB is running
- Verify your MONGO_URL in backend/.env

### Port already in use
```bash
# Kill process on port 8001 (Windows)
netstat -ano | findstr :8001
taskkill /PID <PID_NUMBER> /F

# Kill process on port 3000 (Windows)
netstat -ano | findstr :3000
taskkill /PID <PID_NUMBER> /F
```

---

## Start App Again (After First Setup)

**Terminal 1 (Backend):**
```bash
cd backend
venv\Scripts\activate
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

**Terminal 2 (Frontend):**
```bash
cd frontend
npm start
```
