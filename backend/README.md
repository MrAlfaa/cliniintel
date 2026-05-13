# ClinicalIntel Backend

ClinicalIntel is a FastAPI backend for health misinformation analysis. It loads the exported fine-tuned transformer model from `backend/final_best_model`, supports text and URL analysis, retrieves supporting evidence from trusted public-health sources, and returns a structured response designed for the ClinicalIntel frontend workspace.

## Safety

- This backend performs informational credibility assessment only.
- It does not provide medical advice, medical diagnosis, or treatment recommendations.
- Verdict labels are intentionally cautious:
  - `Likely Verifiable`
  - `Likely Misleading`
  - `Uncertain`
  - `Needs More Evidence`

## Requirements

- Python 3.11+ (the local `.venv` for this machine is currently using Python 3.14)
- MongoDB Atlas connection string
- The exported model folder at `backend/final_best_model`

## Git Bash setup

Create and activate the backend virtual environment:

```bash
cd "/e/PROJECTS/Out Source Project/Health Misinformation Detection Web Application/backend"
python -m venv .venv
source .venv/Scripts/activate
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

Install dependencies only:

```bash
source .venv/Scripts/activate
python -m pip install -r requirements.txt
```

## Environment variables

Copy `.env.example` to `.env` and update the values:

```env
APP_ENV=development
APP_HOST=127.0.0.1
APP_PORT=8000
FRONTEND_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
MODEL_DIR=./final_best_model
MONGODB_URL=your-mongodb-atlas-url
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

`MONGODB_URL` is required. In local development, `MONGODB_REQUIRED=false` lets the API continue with in-memory cache/report storage if Atlas is temporarily blocked by TLS, IP allowlist, or network issues. In production, set `APP_ENV=production` or `MONGODB_REQUIRED=true` so startup fails if MongoDB is unavailable.
`OLLAMA_API_KEY` is optional unless `OLLAMA_ENABLED=true`. If the Ollama rewrite layer is unavailable, ClinicalIntel falls back to deterministic backend-generated wording.

For local development, keep the frontend on `http://127.0.0.1:5173` and the backend on `http://127.0.0.1:8000`. `localhost` and `127.0.0.1` are different browser origins for CORS, so both are included in `FRONTEND_ORIGINS`. In development, ClinicalIntel also accepts loopback origins on other local ports to reduce false CORS failures during Vite restarts or port changes.

## Running locally

```bash
source .venv/Scripts/activate
uvicorn app.main:app --reload --reload-dir app --host 127.0.0.1 --port 8000
```

Health check:

```bash
curl http://127.0.0.1:8000/health
```

## API summary

- `GET /health`
- `GET /api/model/info`
- `GET /api/sources/status`
- `POST /api/predict`
- `POST /api/extract`
- `POST /api/evidence`
- `POST /api/analyze`

## Example requests

### Predict

```bash
curl -X POST http://127.0.0.1:8000/api/predict \
  -H "Content-Type: application/json" \
  -d '{"text":"Do COVID-19 vaccines reduce severe disease?"}'
```

### Extract

```bash
curl -X POST http://127.0.0.1:8000/api/extract \
  -H "Content-Type: application/json" \
  -d '{"url":"https://example.org/article"}'
```

### Analyze

```bash
curl -X POST http://127.0.0.1:8000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{"input_type":"text","text":"Can sugar cure cancer?"}'
```

### Analyze a URL

URL mode is intentionally strict. Use a specific medical article, guidance page, or PubMed record. Homepages, search pages, and provider landing pages are rejected because they do not contain one stable article claim.

```bash
curl -X POST http://127.0.0.1:8000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{"input_type":"url","url":"https://www.who.int/news-room/questions-and-answers/item/coronavirus-disease-(covid-19)-vaccines"}'
```

Known-good manual URL examples:

- `https://www.who.int/news-room/questions-and-answers/item/coronavirus-disease-(covid-19)-vaccines`
- `https://www.cdc.gov/diabetes/treatment/index.html`
- `https://pubmed.ncbi.nlm.nih.gov/33301246/`
- `https://www.news-medical.net/news/20250527/Scientists-discover-unique-molecular-fingerprints-of-insulin-resistance.aspx`

Expected rejection example:

- `https://www.news-medical.net/` returns `422 URL_NOT_ARTICLE`.

## Response shape

`/api/analyze` returns:

- input metadata
- model prediction and probabilities
- cautious final verdict
- explainability highlights
- evidence list with stance and relevance
- optional presentation text rewritten by the Ollama cloud layer
- disclaimer
- timing breakdown

This structure is designed to map directly into the frontend’s:

- verdict badge
- confidence meter
- evidence cards
- explainability chips
- right-side result panel

## Model location

The backend expects the saved model artifacts in:

```text
backend/final_best_model/
  config.json
  model.safetensors
  tokenizer.json
  tokenizer_config.json
```

The backend loads the model once at startup and runs inference with `torch.no_grad()` in eval mode.

## Testing

```bash
source .venv/Scripts/activate
pytest
```

The test suite covers:

- health endpoint
- prediction endpoint
- extraction validation/failure
- analyze response contract
- medical-only scope validation
- Ollama rewrite fallback behavior
- verdict mapping
- startup failure modes
- real model smoke loading

## Notes on evidence retrieval

- PubMed is the primary structured evidence provider.
- WHO and CDC retrieval are best-effort integrations and may return sparse results depending on page structure and availability.
- If evidence is weak or unavailable, the backend lowers the certainty of the final verdict instead of fabricating support.

## Disclaimer

ClinicalIntel provides informational credibility assessment only and does not provide medical advice or diagnosis.

## Scope validation

ClinicalIntel is verification-first, not a general medical chatbot. The backend rejects:

- non-medical prompts
- general-purpose questions unrelated to health
- medical prompts that are not phrased as verifiable claims or article-review requests
- URL homepages or search pages that are not specific article/guidance/record pages

Example rejection:

`This question is outside ClinicalIntel's medical verification scope. Please ask a medical claim or provide a medical article URL.`

## Frontend

The frontend lives in `../frontend`.

Run it from a second terminal:

```bash
cd "/e/PROJECTS/Out Source Project/Health Misinformation Detection Web Application/frontend"
npm install
npm run dev -- --host 127.0.0.1 --port 5173
```
