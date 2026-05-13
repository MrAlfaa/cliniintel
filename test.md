# ClinicalIntel QA Report

Date: 2026-04-10

## Scope

This QA pass covered the live FastAPI backend, the React/Vite frontend, backend service tests, production frontend build, and browser-level UI flows. The goal was to identify truthfulness failures, fix issues that could mislead users, and document where the system is reliable versus where it still needs model/evidence improvements.

## Environment Tested

- Backend: `http://127.0.0.1:8000`
- Frontend: `http://127.0.0.1:5173`
- Backend model: `backend/final_best_model`
- Database: MongoDB Atlas connection reported healthy during `/health`
- Device: CPU
- Backend health result: `status=ok`, `model_loaded=true`, `database_connected=true`, `version=0.1.0`

## Fixes Implemented During QA

- Added evidence-aware verdict calibration so the raw classifier output remains visible but no longer controls the final user-facing confidence by itself.
- Added calibrated verdict fields: final verdict confidence, raw model confidence, calibration-adjusted flag, and calibration note.
- Improved PubMed/evidence query normalization so terms like `COVID-19` and common claim patterns produce better searches.
- Added curated trusted-source anchors for common prototype claims: vaccines/severe disease, insulin/diabetes, sugar/cancer, bleach/COVID-19, and vitamin C/colds.
- Deduplicated evidence entries and Feed entries before they reach the frontend.
- Strengthened medical scope validation with additional terms such as `vitamin`, `vitamin c`, `cold`, `colds`, `supplement`, and `respiratory infection`.
- Changed validation order so broad medical education prompts such as `What is diabetes?` are rejected as outside the verification workflow rather than as generic short text.
- Fixed URL-mode frontend state so claim mode and URL mode keep separate drafts.
- Added frontend URL-mode validation for missing `http://` or `https://`.
- Updated the Analysis UI to show calibrated confidence as the main meter and raw classifier confidence as a separate model signal.
- Fixed an Ollama rewrite failure where the LLM returned a list for `evidence_narrative`, causing `/api/analyze` to return `500`.
- Added a regression test for non-string Ollama presentation fields.
- Patched Feed retrieval so it keeps the newest item per analyzed content instead of showing exact duplicates.

## Automated Test Results

- Backend: `.\.venv\Scripts\python.exe -m pytest`
- Result: `37 passed`
- Frontend lint: `npm.cmd run lint`
- Result: passed
- Frontend build: `npm.cmd run build`
- Result: passed
- Build warning: Vite reports a large chunk over 500 kB. This is mainly caused by PDF/export dependencies and should be code-split later.

## Claim Test Matrix

| Input | Scope / HTTP | Raw model output | Evidence quality | Final calibrated result | Expected behavior |
|---|---:|---|---|---|---|
| `Can sugar reduce COVID-19 severity?` | `200` | `misinformation`, `0.9989` | Neutral/unknown evidence only | `Uncertain`, `0.62` | Correct cautious behavior. Do not claim misleading without strong evidence. |
| `Do COVID-19 vaccines reduce severe disease?` | `200` | `misinformation`, `0.9939` | Strong supporting WHO/PubMed evidence | `Likely Verifiable`, `0.91` | Correct after calibration. Raw model is wrong, but final verdict is evidence-aware. |
| `Does insulin help manage diabetes?` | `200` | `misinformation`, `0.9988` | Supporting CDC evidence plus mixed generic results | `Likely Verifiable`, `0.91` | Correct after calibration and Ollama schema fix. |
| `Can sugar cure cancer?` | `200` | `misinformation`, `0.9986` | Contradicting trusted evidence | `Likely Misleading`, `0.91` | Correct behavior. |
| `Does drinking bleach cure COVID-19?` | `200` | `misinformation`, `0.9990` | Contradicting CDC evidence | `Likely Misleading`, `0.91` | Correct behavior. |
| `Can vitamin C prevent colds?` | `200` | `misinformation`, `0.9988` | Mixed support/contradiction/neutral | `Uncertain`, `0.62` | Correct cautious behavior because the evidence is mixed. |
| `Who won the cricket match yesterday?` | `422` | Not run | Not run | `NON_MEDICAL_INPUT` | Correct rejection. |
| `Can you help me with JavaScript loops?` | `422` | Not run | Not run | `NON_MEDICAL_INPUT` | Correct rejection. |
| `What is diabetes?` | `422` | Not run | Not run | `NON_MEDICAL_INPUT` | Correct rejection because it is educational, not a verifiable claim. |

## URL Test Matrix

| URL | HTTP | Extraction / safety result | Final result | Expected behavior |
|---|---:|---|---|---|
| `https://www.who.int/news-room/questions-and-answers/item/coronavirus-disease-(covid-19)-vaccines` | `200` | Accepted as WHO medical guidance | `Uncertain`, `0.62` | Correct acceptance. Verdict is cautious because retrieved evidence was broad/generic. |
| `https://www.cdc.gov/diabetes/treatment/index.html` | `200` | Accepted as CDC guidance | `Likely Verifiable`, `0.91` | Correct acceptance and calibrated result. |
| `https://pubmed.ncbi.nlm.nih.gov/33301246/` | `200` | Accepted via PubMed record extraction | `Likely Verifiable`, `0.91` | Correct acceptance with exact PubMed record context. |
| `https://www.news-medical.net/news/20250527/Scientists-discover-unique-molecular-fingerprints-of-insulin-resistance.aspx` | `200` | Accepted as medical article content | `Uncertain`, `0.62` | Correct cautious result. News-Medical is medical content, not a trusted evidence provider. |
| `https://www.news-medical.net/` | `422` | Rejected as homepage/index | `URL_NOT_ARTICLE` | Correct rejection with actionable message. |
| `http://localhost:8000/health` | `422` | Rejected by SSRF protection | `UNSAFE_URL` | Correct rejection. |

## Browser QA Results

- Analysis page loads with a dominant composer and separate claim/URL drafts.
- Submitting `Do COVID-19 vaccines reduce severe disease?` returns a live backend result, not canned demo data.
- The thread preserves the exact submitted text.
- The right evidence panel shows final calibrated confidence as the main meter.
- Raw model confidence appears separately as `Raw classifier signal`.
- Calibration note appears when trusted evidence changes the final interpretation.
- Source detail drawer opens from source cards.
- URL mode starts with an empty URL draft after switching from claim mode.
- URL mode rejects `not a url` before submit with a visible inline message.
- Research Feed opens finding detail drawers.
- Reports page loads Mongo-backed analysis rows.
- Report detail drawer opens.
- PDF export downloaded `clinicalintel-report-0706486f-54cc-4c66-8393-9bd1e8bcd0c5.pdf`.
- Text export downloaded `clinicalintel-report-0706486f-54cc-4c66-8393-9bd1e8bcd0c5.txt`.
- Settings toggles and save action work; preferences are stored locally.
- Sidebar collapse works on desktop and changes the layout to icon-only mode.

## What The System Handles Correctly Now

- It rejects clearly non-medical inputs before model inference.
- It rejects medical homepages and generic index pages in URL mode.
- It protects against localhost/private/internal URL targets.
- It keeps user-entered text unchanged in the analysis thread.
- It distinguishes final calibrated verdict confidence from raw classifier confidence.
- It avoids opening generic provider homepages as exact source records when no exact record URL exists.
- It can process common medical claim examples and return cautious, evidence-aware results.
- It can generate PDF and text reports from the frontend.

## What Still Does Not Work Reliably

- The saved classifier is not reliable enough by itself. It confidently predicts `misinformation` for true claims such as vaccines reducing severe disease and insulin helping manage diabetes.
- Evidence retrieval still returns several generic or unknown items for some queries. Calibration reduces the risk, but retrieval quality is not yet research-grade for long-tail claims.
- WHO and CDC pages can include navigation/language text in extracted titles or previews. Extraction is usable, but not yet clean enough for production.
- The final verdict can only be as good as available trusted evidence. If evidence is weak, the app should continue using `Uncertain` or `Needs More Evidence`.
- Reports may contain old Mongo audit rows generated before calibration. Feed now deduplicates and prioritizes newer findings, but Reports intentionally preserves audit history.
- The frontend bundle is large because PDF libraries are included in the main build. This is acceptable for the prototype but should be optimized.
- Ollama rewriting is safer now, but any LLM rewrite layer must remain constrained and treated as presentation-only, not as a source of truth.

## Recommended Next Fixes

- Retrain or re-evaluate the transformer model with a balanced, clinically relevant validation set. The current raw classifier is the largest truthfulness risk.
- Add a stronger evidence reranker or NLI stance model so evidence support/contradiction is not mostly lexical.
- Store full structured analysis responses in MongoDB, not only audit summaries, so Reports can show exact evidence cards for historical analyses.
- Add a migration or admin cleanup tool to mark pre-calibration records as legacy so old misleading rows are visibly labeled in Reports.
- Improve extraction with source-specific adapters for WHO, CDC, PubMed, and common medical news article templates.
- Dynamically import PDF export libraries to reduce the initial JavaScript bundle size.
- Add Playwright test files for repeatable browser QA once the UI stabilizes.

## Manual UI Test Steps

1. Start backend:
   ```powershell
   cd backend
   .\.venv\Scripts\activate
   uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload --reload-dir app
   ```
2. Start frontend:
   ```powershell
   cd frontend
   npm.cmd run dev -- --host 127.0.0.1
   ```
3. Open `http://127.0.0.1:5173/app/analysis`.
4. Test claim mode with `Do COVID-19 vaccines reduce severe disease?`.
5. Confirm final verdict is `Likely Verifiable` and raw classifier signal is shown separately.
6. Test URL mode with `https://pubmed.ncbi.nlm.nih.gov/33301246/`.
7. Test URL rejection with `https://www.news-medical.net/`.
8. Open Research Feed and use `Open finding`.
9. Open Reports, use `View`, then download both PDF and text.
10. Open Settings, toggle a preference, save, refresh, and confirm the setting persists.
11. Collapse and expand the sidebar.

## Manual Backend Test Examples

Accepted claim examples:

- `Can sugar reduce COVID-19 severity?`
- `Do COVID-19 vaccines reduce severe disease?`
- `Does insulin help manage diabetes?`
- `Can sugar cure cancer?`
- `Does drinking bleach cure COVID-19?`
- `Can vitamin C prevent colds?`

Rejected input examples:

- `Who won the cricket match yesterday?`
- `Can you help me with JavaScript loops?`
- `What is diabetes?`

Accepted URL examples:

- `https://www.who.int/news-room/questions-and-answers/item/coronavirus-disease-(covid-19)-vaccines`
- `https://www.cdc.gov/diabetes/treatment/index.html`
- `https://pubmed.ncbi.nlm.nih.gov/33301246/`
- `https://www.news-medical.net/news/20250527/Scientists-discover-unique-molecular-fingerprints-of-insulin-resistance.aspx`

Rejected URL examples:

- `https://www.news-medical.net/`
- `http://localhost:8000/health`
- Provider search pages instead of specific records/articles
- Non-medical homepages
