# ClinicalIntel Setup Guide

This guide explains how to set up and run ClinicalIntel after cloning the project from GitHub. It includes commands for both PowerShell and Git Bash on Windows.

ClinicalIntel has two main parts:

- `backend` - FastAPI API, model loading, MongoDB/auth/session handling, evidence retrieval, and analysis endpoints.
- `frontend` - React + Vite web application with the chat analysis workspace, reports, sources, settings, and authentication UI.

## 1. Required Software

Install these before running the project:

- Git
- Python 3.11 or newer
- Node.js 20 or newer
- npm
- A MongoDB Atlas connection string, or run local development with `MONGODB_REQUIRED=false`

The backend also requires the trained model folder:

```text
backend/final_best_model
```

The model folder is not committed to GitHub because the weight file is larger than GitHub's normal file limit and this repository should not depend on Git LFS. After cloning, copy the exported model from your local backup, external drive, Google Drive, or model export package before starting the backend.

The required runtime files are:

```text
backend/final_best_model/config.json
backend/final_best_model/model.safetensors
backend/final_best_model/tokenizer.json
backend/final_best_model/tokenizer_config.json
backend/final_best_model/training_args.bin
```

## 2. Clone the Project

### PowerShell

```powershell
cd "E:\PROJECTS\Out Source Project"
git clone <YOUR_GITHUB_REPOSITORY_URL> "Health Misinformation Detection Web Application"
cd "E:\PROJECTS\Out Source Project\Health Misinformation Detection Web Application"
```

### Git Bash

```bash
cd "/e/PROJECTS/Out Source Project"
git clone <YOUR_GITHUB_REPOSITORY_URL> "Health Misinformation Detection Web Application"
cd "/e/PROJECTS/Out Source Project/Health Misinformation Detection Web Application"
```

Replace `<YOUR_GITHUB_REPOSITORY_URL>` with the real repository URL.

## 3. Backend Setup

### 3.0 Copy the Model Artifact

If you have a local model export at `ML_Model/final_best_model`, copy it into the backend runtime folder.

#### PowerShell

```powershell
cd "E:\PROJECTS\Out Source Project\Health Misinformation Detection Web Application"
New-Item -ItemType Directory -Force -Path backend\final_best_model
Copy-Item -Recurse -Force ML_Model\final_best_model\* backend\final_best_model\
```

If your model backup is in another location, replace `ML_Model\final_best_model\*` with that folder path.

#### Git Bash

```bash
cd "/e/PROJECTS/Out Source Project/Health Misinformation Detection Web Application"
mkdir -p backend/final_best_model
cp -r ML_Model/final_best_model/* backend/final_best_model/
```

If your model backup is in another location, replace `ML_Model/final_best_model/*` with that folder path.

Confirm the model files exist:

#### PowerShell

```powershell
Get-ChildItem backend\final_best_model
```

#### Git Bash

```bash
ls backend/final_best_model
```

The `ML_Model/` folder and `backend/final_best_model/` folder are ignored by Git. They are local runtime artifacts and should not be committed to GitHub.

### 3.1 Create Backend Environment File

Copy the example backend environment file.

#### PowerShell

```powershell
cd "E:\PROJECTS\Out Source Project\Health Misinformation Detection Web Application\backend"
Copy-Item .env.example .env
```

#### Git Bash

```bash
cd "/e/PROJECTS/Out Source Project/Health Misinformation Detection Web Application/backend"
cp .env.example .env
```

Open `backend/.env` and confirm these values:

```env
APP_ENV=development
APP_HOST=127.0.0.1
APP_PORT=8000
FRONTEND_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
MODEL_DIR=./final_best_model
MONGODB_URL=mongodb+srv://username:password@cluster.mongodb.net/?retryWrites=true&w=majority
MONGODB_REQUIRED=false
MONGODB_DB_NAME=clinicalintel
REQUEST_TIMEOUT_SECONDS=10
PUBMED_ENABLED=true
WHO_ENABLED=true
CDC_ENABLED=true
OLLAMA_ENABLED=false
OLLAMA_API_KEY=
OLLAMA_MODEL=gpt-oss:20b-cloud
OLLAMA_BASE_URL=https://ollama.com/api
OLLAMA_TIMEOUT_SECONDS=12
MEDICAL_SCOPE_THRESHOLD=3.0
CACHE_TTL_SECONDS=3600
LOG_LEVEL=INFO
```

For local development, `MONGODB_REQUIRED=false` lets the backend continue even if MongoDB Atlas is temporarily unavailable. For production, use `MONGODB_REQUIRED=true` and a working MongoDB connection.

Do not commit real API keys or database passwords to GitHub.

### 3.2 Create Python Virtual Environment

#### PowerShell

```powershell
cd "E:\PROJECTS\Out Source Project\Health Misinformation Detection Web Application\backend"
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

If PowerShell blocks script activation, run this once in the same terminal:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
```

#### Git Bash

```bash
cd "/e/PROJECTS/Out Source Project/Health Misinformation Detection Web Application/backend"
python -m venv .venv
source .venv/Scripts/activate
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

## 4. Run the Backend

Use `python -m uvicorn` instead of plain `uvicorn`. This avoids the common `uvicorn: command not found` problem when the virtual environment path is not fully loaded.

### PowerShell

```powershell
cd "E:\PROJECTS\Out Source Project\Health Misinformation Detection Web Application\backend"
.\.venv\Scripts\Activate.ps1
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload --reload-dir app
```

### Git Bash

```bash
cd "/e/PROJECTS/Out Source Project/Health Misinformation Detection Web Application/backend"
source .venv/Scripts/activate
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload --reload-dir app
```

The backend is ready when you see a log similar to:

```text
Uvicorn running on http://127.0.0.1:8000
Application startup complete.
```

Health check:

#### PowerShell

```powershell
Invoke-RestMethod http://127.0.0.1:8000/health
```

#### Git Bash

```bash
curl http://127.0.0.1:8000/health
```

## 5. Frontend Setup

Open a second terminal and set up the frontend.

### 5.1 Create Frontend Environment File

#### PowerShell

```powershell
cd "E:\PROJECTS\Out Source Project\Health Misinformation Detection Web Application\frontend"
Copy-Item .env.example .env
```

#### Git Bash

```bash
cd "/e/PROJECTS/Out Source Project/Health Misinformation Detection Web Application/frontend"
cp .env.example .env
```

Confirm `frontend/.env` contains:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

### 5.2 Install Frontend Dependencies

#### PowerShell

```powershell
cd "E:\PROJECTS\Out Source Project\Health Misinformation Detection Web Application\frontend"
npm install
```

If PowerShell blocks `npm.ps1`, use:

```powershell
cmd /c npm install
```

#### Git Bash

```bash
cd "/e/PROJECTS/Out Source Project/Health Misinformation Detection Web Application/frontend"
npm install
```

## 6. Run the Frontend

### PowerShell

```powershell
cd "E:\PROJECTS\Out Source Project\Health Misinformation Detection Web Application\frontend"
npm run dev -- --host 127.0.0.1 --port 5173
```

If PowerShell blocks `npm.ps1`, use:

```powershell
cmd /c npm run dev -- --host 127.0.0.1 --port 5173
```

### Git Bash

```bash
cd "/e/PROJECTS/Out Source Project/Health Misinformation Detection Web Application/frontend"
npm run dev -- --host 127.0.0.1 --port 5173
```

Open the app:

```text
http://127.0.0.1:5173
```

Use `127.0.0.1` consistently for both frontend and backend during local development:

- Frontend: `http://127.0.0.1:5173`
- Backend: `http://127.0.0.1:8000`

`localhost` and `127.0.0.1` are different browser origins. The backend allows both by default, but using one consistently avoids confusing CORS and cookie behavior.

## 7. First App Flow

1. Open `http://127.0.0.1:5173`.
2. The app should start at the login page.
3. Create an account from the signup page.
4. After signup, return to login.
5. Log in with the created account.
6. The app should navigate to the chat analysis workspace.
7. Click `+ New chat` to start a new analysis conversation.

## 8. Manual Test Inputs

Accepted medical claim examples:

```text
Do COVID-19 vaccines reduce severe disease?
Does insulin help manage diabetes?
Can sugar cure cancer?
Does drinking bleach cure COVID-19?
Can vitamin C prevent colds?
```

Rejected non-medical examples:

```text
Who won the cricket match yesterday?
Can you help me with JavaScript loops?
```

Accepted medical URL examples:

```text
https://www.who.int/news-room/questions-and-answers/item/coronavirus-disease-(covid-19)-vaccines
https://www.cdc.gov/diabetes/treatment/index.html
https://pubmed.ncbi.nlm.nih.gov/33301246/
```

Rejected URL example:

```text
https://www.news-medical.net/
```

That homepage should be rejected because ClinicalIntel expects a specific medical article, guidance page, or PubMed record URL.

## 9. Run Tests and Build Checks

### Backend Tests

#### PowerShell

```powershell
cd "E:\PROJECTS\Out Source Project\Health Misinformation Detection Web Application\backend"
.\.venv\Scripts\Activate.ps1
python -m pytest
```

#### Git Bash

```bash
cd "/e/PROJECTS/Out Source Project/Health Misinformation Detection Web Application/backend"
source .venv/Scripts/activate
python -m pytest
```

### Frontend Lint, Test, and Build

#### PowerShell

```powershell
cd "E:\PROJECTS\Out Source Project\Health Misinformation Detection Web Application\frontend"
cmd /c npm run lint
cmd /c npm run test
cmd /c npm run build
```

#### Git Bash

```bash
cd "/e/PROJECTS/Out Source Project/Health Misinformation Detection Web Application/frontend"
npm run lint
npm run test
npm run build
```

## 10. Stop Running Ports

If old backend or frontend processes are still using ports `8000` or `5173`, stop them.

### PowerShell

```powershell
Get-NetTCPConnection -LocalPort 8000,5173 -ErrorAction SilentlyContinue |
  Select-Object -ExpandProperty OwningProcess -Unique |
  ForEach-Object { Stop-Process -Id $_ -Force }
```

### Git Bash

Git Bash on Windows can call PowerShell for this:

```bash
powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort 8000,5173 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique | ForEach-Object { Stop-Process -Id $_ -Force }"
```

## 11. Common Problems

### `uvicorn: command not found`

Use:

```bash
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload --reload-dir app
```

### Frontend cannot reach backend

Check:

- Backend is running on `http://127.0.0.1:8000`.
- Frontend `.env` has `VITE_API_BASE_URL=http://127.0.0.1:8000`.
- Browser URL is `http://127.0.0.1:5173`.
- Restart Vite after changing `.env`.
- Hard refresh the browser.

### CORS preflight error

Confirm backend `.env` has:

```env
FRONTEND_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

Then restart the backend.

### MongoDB Atlas timeout or replica set error

This usually means Atlas is unreachable, the cluster is paused, DNS/network access is blocked, the IP allowlist is wrong, or the connection string is invalid.

For local development, keep:

```env
MONGODB_REQUIRED=false
```

For real authenticated session persistence, fix the MongoDB Atlas connection:

- Check username and password.
- Check IP allowlist in Atlas.
- Check cluster status.
- Check internet/DNS access.
- Confirm `MONGODB_DB_NAME=clinicalintel`.

### Model folder missing

Confirm this folder exists:

```text
backend/final_best_model
```

The backend cannot perform real model inference without the exported model files. If the folder is missing after clone, copy it manually from your model backup:

#### PowerShell

```powershell
New-Item -ItemType Directory -Force -Path backend\final_best_model
Copy-Item -Recurse -Force ML_Model\final_best_model\* backend\final_best_model\
```

#### Git Bash

```bash
mkdir -p backend/final_best_model
cp -r ML_Model/final_best_model/* backend/final_best_model/
```

## 12. Recommended Local Start Order

Start backend first:

```text
backend -> http://127.0.0.1:8000
```

Then start frontend:

```text
frontend -> http://127.0.0.1:5173
```

Then open:

```text
http://127.0.0.1:5173
```
