# ClinicalIntel Frontend

This is the React + Vite frontend for ClinicalIntel.

## Stack

- React
- TypeScript
- Vite
- Tailwind CSS
- Framer Motion
- React Router

## Development

### Install dependencies

```bash
cd "/e/PROJECTS/Out Source Project/Health Misinformation Detection Web Application/frontend"
npm install
```

### Run the dev server

```bash
npm run dev -- --host 127.0.0.1 --port 5173
```

Open:

```text
http://127.0.0.1:5173
```

## Backend connection

The frontend should talk to the FastAPI backend running at:

```text
http://127.0.0.1:8000
```

Create `frontend/.env` with:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

Run the frontend on `http://127.0.0.1:5173` for local development. `localhost` and `127.0.0.1` are different browser origins for CORS, so the backend must allow the exact origin you open in the browser.
After changing `frontend/.env`, the Vite host, or backend CORS settings, do a hard refresh in the browser so stale dev-client state does not keep using an older origin/config path.

Important backend endpoints:

- `GET /health`
- `POST /api/analyze`
- `POST /api/predict`
- `POST /api/extract`
- `POST /api/evidence`
- `GET /api/model/info`
- `GET /api/sources/status`

## Build

```bash
npm run build
```

## Manual analysis checks

Text examples:

- `Can sugar reduce COVID-19 severity?`
- `Do COVID-19 vaccines reduce severe disease?`
- `Does insulin help manage diabetes?`
- `Who won the cricket match yesterday?` should show the medical-scope rejection message.

URL examples:

- `https://www.who.int/news-room/questions-and-answers/item/coronavirus-disease-(covid-19)-vaccines`
- `https://www.cdc.gov/diabetes/treatment/index.html`
- `https://pubmed.ncbi.nlm.nih.gov/33301246/`
- `https://www.news-medical.net/news/20250527/Scientists-discover-unique-molecular-fingerprints-of-insulin-resistance.aspx`
- `https://www.news-medical.net/` should show the “specific medical article URL” rejection message.

The Reports page supports both text summary export and structured PDF download from the browser.

## Test

```bash
npm run test
```

## Notes

- The analysis page is the main workflow.
- The frontend is designed to bind directly to the structured response returned by `/api/analyze`.
- For full project setup, see the root `../README.md`.
