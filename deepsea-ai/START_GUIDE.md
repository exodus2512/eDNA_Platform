# DeepSea AI - Quick Start Guide

## Fixed Issues:
1. ✅ Added missing "start" script to frontend package.json
2. ✅ Fixed proxy configuration (backend runs on port 5000, not 3000)
3. ✅ Fixed pipeline path (now points to correct run_pipeline.py location)
4. ✅ Created startup scripts for easy development

## First Time Setup:

### Install Python Dependencies (Required)
```bash
# Option 1: Use the batch script
install-python-deps.bat

# Option 2: Manual installation
cd pipeline\scripts
python -m pip install -r requirements.txt
```

## How to Start the Application:

### Option 1: Start Both Servers Automatically (Recommended)
```bash
# From the root directory
npm run dev
```

### Option 2: Start Servers Manually
```bash
# Terminal 1 - Start Backend
cd backend
npm run dev

# Terminal 2 - Start Frontend  
cd frontend
npm run dev
```

### Option 3: Use Windows Batch Script
```bash
# Double-click or run from command line
start-dev.bat
```

## Ports:
- **Backend**: http://localhost:5000
- **Frontend**: http://localhost:5173 (or next available port)

## Troubleshooting:
- If you get "Missing script: start" error, use `npm run dev` instead
- If you get connection errors, make sure the backend is running first
- If ports are in use, the frontend will automatically try the next available port

## What was fixed:
- Frontend package.json now has a "start" script
- Vite proxy now points to correct backend port (5000)
- Fixed pipeline path to point to `pipeline/scripts/run_pipeline.py`
- Created convenient startup scripts for development
- Added Python dependency installation script