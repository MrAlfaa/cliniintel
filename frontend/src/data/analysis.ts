import type { AnalysisHistoryItem, AnalysisMode, AnalysisResult } from '../types/app'

export const analysisExamplePrompts = [
  'Do COVID-19 vaccines reduce severe disease?',
  'Can sugar cure cancer?',
  'Does insulin manage diabetes?',
]

export const analysisResults: AnalysisResult[] = [
  {
    id: 'analysis-covid-vaccines',
    query: 'Do COVID-19 vaccines reduce severe disease?',
    mode: 'claim',
    verdict: 'likely-verifiable',
    confidence: 91,
    summary:
      'Current public-health guidance and peer-reviewed observational data consistently support reduced risk of hospitalization and severe outcomes after vaccination, with effect size varying by age, variant exposure, and time since dose.',
    verdictRationale:
      'The claim aligns with a broad consensus across major public-health institutions and clinical literature, though strength is framed as risk reduction rather than absolute prevention.',
    model: 'BioBERT + DistilBERT ensemble',
    inferenceStatus: 'Evidence synthesis complete',
    evidenceSummary:
      'Consensus across institutional guidance and real-world studies indicates meaningful protection against severe disease, particularly in high-risk populations and when schedules are current.',
    keyFinding: 'The strongest supporting evidence is reduction in severe outcomes, not elimination of infection risk.',
    lastUpdated: 'Updated 4 minutes ago',
    sources: [
      {
        id: 'src-pubmed-covid',
        name: 'PubMed',
        icon: 'pubmed',
        trustScore: 99,
        trustLabel: 'High-evidence review',
        snippet:
          'Peer-reviewed cohort studies show lower rates of hospitalization and ICU admission among vaccinated groups, especially after boosted schedules.',
        evidenceType: 'Meta-analysis',
        hrefLabel: 'Inspect source detail',
        detailTitle: 'PubMed abstract summary',
        detailBody:
          'This evidence cluster points to cohort and surveillance studies showing lower hospitalization and severe-outcome rates after vaccination. The strongest signal is reduction in severe disease burden rather than complete prevention of infection.',
        recordUrl: 'https://pubmed.ncbi.nlm.nih.gov/37660041/',
        searchUrl: 'https://pubmed.ncbi.nlm.nih.gov/?term=covid+vaccines+severe+disease',
        linkType: 'record',
        externalLabel: 'Open PubMed record',
      },
      {
        id: 'src-who-covid',
        name: 'WHO',
        icon: 'who',
        trustScore: 98,
        trustLabel: 'Global guidance',
        snippet:
          'WHO guidance continues to frame vaccination as a key intervention for reducing severe disease, death, and burden in vulnerable populations.',
        evidenceType: 'Guideline',
        hrefLabel: 'Inspect source detail',
        detailTitle: 'WHO guidance note',
        detailBody:
          'WHO guidance is used here as institutional consensus evidence. It supports the claim in a cautious way by emphasizing lower severe-outcome risk and public-health protection for vulnerable populations.',
        searchUrl: 'https://www.who.int/search?query=covid%20vaccination%20severe%20disease',
        linkType: 'search',
        externalLabel: 'Search on WHO',
      },
      {
        id: 'src-cdc-covid',
        name: 'CDC',
        icon: 'cdc',
        trustScore: 97,
        trustLabel: 'Population surveillance',
        snippet:
          'Surveillance summaries reinforce that updated vaccination lowers the risk of severe outcomes even when protection against infection changes over time.',
        evidenceType: 'Surveillance',
        hrefLabel: 'Inspect source detail',
        detailTitle: 'CDC evidence table',
        detailBody:
          'CDC surveillance context helps separate infection claims from severity claims. In this case, it reinforces that updated vaccination is most defensible when framed around hospitalization and severe outcomes.',
        searchUrl: 'https://search.cdc.gov/search/?query=covid%20vaccination%20severe%20disease',
        linkType: 'search',
        externalLabel: 'Search on CDC',
      },
    ],
    explainabilityTokens: [
      { id: 'token-severe-disease', label: 'severe disease', weight: 'high' },
      { id: 'token-reduce-risk', label: 'reduce risk', weight: 'high' },
      { id: 'token-hospitalization', label: 'hospitalization', weight: 'medium' },
      { id: 'token-real-world', label: 'real-world effectiveness', weight: 'medium' },
    ],
  },
  {
    id: 'analysis-sugar-cancer',
    query: 'Can sugar cure cancer?',
    mode: 'claim',
    verdict: 'likely-misleading',
    confidence: 97,
    summary:
      'The claim is not supported by clinical evidence. Cancer metabolism research is frequently oversimplified online, but consuming sugar is not an accepted or evidence-based cancer treatment.',
    verdictRationale:
      'The language of cure is directly contradicted by oncology guidance and peer-reviewed literature. The topic is related to metabolic pathways, but the claim itself is unsupported and misleading.',
    model: 'BioBERT + DistilBERT ensemble',
    inferenceStatus: 'Contradiction signal detected',
    evidenceSummary:
      'Authoritative oncology sources and biomedical literature reject the idea that dietary sugar can cure cancer. Evidence points instead to a misuse of metabolic concepts.',
    keyFinding: 'The misleading portion is the word cure, which overstates and misrepresents metabolism research.',
    lastUpdated: 'Updated 2 minutes ago',
    sources: [
      {
        id: 'src-pubmed-sugar',
        name: 'PubMed',
        icon: 'pubmed',
        trustScore: 99,
        trustLabel: 'Clinical literature',
        snippet:
          'Research on glucose metabolism in tumors does not translate into dietary sugar acting as a treatment, and clinical evidence does not support curative claims.',
        evidenceType: 'Review article',
        hrefLabel: 'Inspect source detail',
        detailTitle: 'PubMed review note',
        detailBody:
          'The literature distinguishes tumor glucose metabolism from patient-facing treatment claims. This source contradicts the claim because mechanistic metabolism findings are not evidence that sugar cures cancer.',
        recordUrl: 'https://pubmed.ncbi.nlm.nih.gov/31000809/',
        searchUrl: 'https://pubmed.ncbi.nlm.nih.gov/?term=sugar+cancer',
        linkType: 'record',
        externalLabel: 'Open PubMed record',
      },
      {
        id: 'src-nejm-sugar',
        name: 'NEJM',
        icon: 'nejm',
        trustScore: 98,
        trustLabel: 'Editorial consensus',
        snippet:
          'Oncology commentary consistently warns against pseudoscientific nutrition claims that replace established treatment pathways.',
        evidenceType: 'Commentary',
        hrefLabel: 'Inspect source detail',
        detailTitle: 'NEJM clinical commentary',
        detailBody:
          'Editorial and commentary evidence from major medical journals is useful for assessing whether a claim reflects established care or misleading simplification. Here, it warns directly against replacing validated treatment pathways with nutrition myths.',
        searchUrl: 'https://www.nejm.org/search?q=sugar%20cancer',
        linkType: 'search',
        externalLabel: 'Search on NEJM',
      },
      {
        id: 'src-mayo-sugar',
        name: 'Mayo Clinic',
        icon: 'mayo',
        trustScore: 96,
        trustLabel: 'Patient guidance',
        snippet:
          'Patient-facing cancer guidance explains that sugar restriction or sugar intake myths should not be confused with validated treatment decisions.',
        evidenceType: 'Clinical explainer',
        hrefLabel: 'View patient explainer',
        detailTitle: 'Patient explainer',
        detailBody:
          'This explainer is the patient-safe summary used in the workspace. It clarifies that nutrition myths and sugar restriction claims should not be confused with evidence-based cancer treatment decisions.',
        searchUrl: 'https://www.mayoclinic.org/search/search-results?q=sugar%20cancer',
        linkType: 'search',
        externalLabel: 'Search on Mayo Clinic',
      },
    ],
    explainabilityTokens: [
      { id: 'token-cure', label: 'cure', weight: 'high' },
      { id: 'token-sugar', label: 'sugar', weight: 'high' },
      { id: 'token-cancer', label: 'cancer', weight: 'medium' },
      { id: 'token-metabolism', label: 'tumor metabolism', weight: 'medium' },
    ],
  },
  {
    id: 'analysis-insulin-diabetes',
    query: 'Does insulin manage diabetes?',
    mode: 'claim',
    verdict: 'likely-verifiable',
    confidence: 95,
    summary:
      'Insulin is a core therapy for many people with diabetes, particularly type 1 diabetes and selected type 2 cases, though management plans vary by diagnosis, risk, and clinician guidance.',
    verdictRationale:
      'The core claim is clinically well-supported and aligns with mainstream diabetes care guidance, though context matters for individual treatment planning.',
    model: 'DistilBERT with evidence reranker',
    inferenceStatus: 'High-consensus evidence',
    evidenceSummary:
      'Clinical guidelines and educational sources consistently describe insulin as an established therapy used to manage blood glucose in diabetes care.',
    keyFinding: 'The claim is accurate in general form, but not every patient uses the same insulin strategy.',
    lastUpdated: 'Updated 9 minutes ago',
    sources: [
      {
        id: 'src-cdc-insulin',
        name: 'CDC',
        icon: 'cdc',
        trustScore: 97,
        trustLabel: 'Public guidance',
        snippet:
          'CDC educational materials describe insulin as a key management tool, particularly where endogenous insulin production is limited or insufficient.',
        evidenceType: 'Guidance',
        hrefLabel: 'Inspect source detail',
        detailTitle: 'CDC guidance',
        detailBody:
          'Public guidance is used as practical consensus context. It supports the claim while still leaving room for individual treatment differences across diabetes types and care plans.',
        searchUrl: 'https://search.cdc.gov/search/?query=insulin%20diabetes',
        linkType: 'search',
        externalLabel: 'Search on CDC',
      },
      {
        id: 'src-pubmed-insulin',
        name: 'PubMed',
        icon: 'pubmed',
        trustScore: 99,
        trustLabel: 'Guideline evidence',
        snippet:
          'Guidelines and review literature support insulin therapy as a foundational part of glycemic management for defined patient groups.',
        evidenceType: 'Clinical guideline',
        hrefLabel: 'Inspect source detail',
        detailTitle: 'Clinical guideline summary',
        detailBody:
          'This source supports the claim because insulin remains a foundational therapy in established diabetes management guidance, especially in type 1 diabetes and selected type 2 care pathways.',
        recordUrl: 'https://pubmed.ncbi.nlm.nih.gov/36148880/',
        searchUrl: 'https://pubmed.ncbi.nlm.nih.gov/?term=insulin+diabetes',
        linkType: 'record',
        externalLabel: 'Open PubMed record',
      },
      {
        id: 'src-who-insulin',
        name: 'WHO',
        icon: 'who',
        trustScore: 96,
        trustLabel: 'Essential medicines context',
        snippet:
          'WHO positions insulin as an essential medicine within diabetes management and health-system access planning.',
        evidenceType: 'Policy guidance',
        hrefLabel: 'Inspect source detail',
        detailTitle: 'WHO policy note',
        detailBody:
          'WHO essential-medicines framing strengthens the verifiable side of this claim by showing insulin is part of recognized diabetes management infrastructure, not fringe or unvalidated therapy.',
        searchUrl: 'https://www.who.int/search?query=insulin%20diabetes',
        linkType: 'search',
        externalLabel: 'Search on WHO',
      },
    ],
    explainabilityTokens: [
      { id: 'token-insulin', label: 'insulin', weight: 'high' },
      { id: 'token-manage', label: 'manage', weight: 'medium' },
      { id: 'token-diabetes', label: 'diabetes', weight: 'high' },
      { id: 'token-blood-glucose', label: 'blood glucose', weight: 'medium' },
    ],
  },
  {
    id: 'analysis-url-story',
    query: 'https://healthblog.example/articles/hot-water-kills-viruses',
    mode: 'url',
    verdict: 'needs-more-evidence',
    confidence: 64,
    summary:
      'The linked article makes strong viral inactivation claims without enough citation quality. Some cited concepts may reference supportive physiology, but the article-level evidence chain is incomplete.',
    verdictRationale:
      'The article appears to mix plausible biological statements with unsupported extrapolation. Additional source tracing is required before a stronger verdict is appropriate.',
    model: 'DistilBERT retrieval pass',
    inferenceStatus: 'Partial corroboration only',
    evidenceSummary:
      'The content contains inadequate sourcing for its central health recommendation and needs deeper source tracing to determine whether the claims are merely overstated or directly contradicted.',
    keyFinding: 'Evidence is fragmentary and the article-level sourcing is too weak for a strong verification label.',
    lastUpdated: 'Updated just now',
    sources: [
      {
        id: 'src-who-hot-water',
        name: 'WHO',
        icon: 'who',
        trustScore: 98,
        trustLabel: 'Risk communication',
        snippet:
          'Public-health myth guidance often distinguishes between comforting practices and clinically supported prevention measures.',
        evidenceType: 'Myth guidance',
        hrefLabel: 'Inspect source detail',
        detailTitle: 'WHO myth brief',
        detailBody:
          'This guidance does not validate the article claim directly. It helps show the difference between comforting habits and clinically supported prevention language, which is why the result stays in a needs-more-evidence state.',
        searchUrl: 'https://www.who.int/search?query=hot%20water%20virus',
        linkType: 'search',
        externalLabel: 'Search on WHO',
      },
      {
        id: 'src-cdc-hot-water',
        name: 'CDC',
        icon: 'cdc',
        trustScore: 97,
        trustLabel: 'Respiratory guidance',
        snippet:
          'Respiratory illness prevention guidance centers on vaccination, ventilation, hygiene, and treatment pathways rather than beverage-based viral inactivation claims.',
        evidenceType: 'Guidance',
        hrefLabel: 'Inspect source detail',
        detailTitle: 'CDC prevention guidance',
        detailBody:
          'The article language overreaches beyond what prevention guidance supports. This source is useful because it shows which interventions are actually emphasized in respiratory disease prevention.',
        searchUrl: 'https://search.cdc.gov/search/?query=hot%20water%20virus',
        linkType: 'search',
        externalLabel: 'Search on CDC',
      },
      {
        id: 'src-lancet-hot-water',
        name: 'The Lancet',
        icon: 'lancet',
        trustScore: 98,
        trustLabel: 'Context review',
        snippet:
          'Evidence reviews caution against translating isolated mechanistic findings into population-facing health recommendations without clinical corroboration.',
        evidenceType: 'Context review',
        hrefLabel: 'Inspect source detail',
        detailTitle: 'Context review',
        detailBody:
          'This source adds methodological caution rather than a direct contradiction. It is especially relevant for article analysis because it explains why mechanistic or partial evidence should not be turned into broad public-health claims without corroboration.',
        searchUrl: 'https://www.thelancet.com/search?searchTerm=hot%20water%20virus',
        linkType: 'search',
        externalLabel: 'Search on The Lancet',
      },
    ],
    explainabilityTokens: [
      { id: 'token-kills', label: 'kills viruses', weight: 'high' },
      { id: 'token-hot-water', label: 'hot water', weight: 'high' },
      { id: 'token-article', label: 'article-level sourcing', weight: 'medium' },
      { id: 'token-partial', label: 'partial corroboration', weight: 'medium' },
    ],
  },
]

export const analysisHistory: AnalysisHistoryItem[] = [
  {
    id: 'history-covid',
    query: 'Do COVID-19 vaccines reduce severe disease?',
    mode: 'claim',
    verdict: 'likely-verifiable',
    confidence: 91,
    updatedAt: '4m ago',
    resultId: 'analysis-covid-vaccines',
  },
  {
    id: 'history-sugar',
    query: 'Can sugar cure cancer?',
    mode: 'claim',
    verdict: 'likely-misleading',
    confidence: 97,
    updatedAt: '21m ago',
    resultId: 'analysis-sugar-cancer',
  },
  {
    id: 'history-insulin',
    query: 'Does insulin manage diabetes?',
    mode: 'claim',
    verdict: 'likely-verifiable',
    confidence: 95,
    updatedAt: '48m ago',
    resultId: 'analysis-insulin-diabetes',
  },
]

export function findExactDemoAnalysisResult(input: string, mode: AnalysisMode): AnalysisResult | null {
  const normalized = input.trim().toLowerCase()
  return (
    analysisResults.find(
      (entry) => entry.mode === mode && entry.query.trim().toLowerCase() === normalized,
    ) ?? null
  )
}

export function createOfflineDemoFallbackResult(input: string, mode: AnalysisMode): AnalysisResult {
  const trimmed = input.trim()
  const label = mode === 'url' ? 'URL review unavailable in offline demo mode.' : 'No exact demo example for this claim.'

  return {
    id: `offline-demo-${mode}`,
    query: trimmed,
    mode,
    verdict: 'needs-more-evidence',
    confidence: 0,
    summary:
      'ClinicalIntel could not reach the live verification backend. No exact demo example exists for this input, so no substitute verdict has been generated.',
    verdictRationale:
      'This is an offline fallback state, not a real analysis result. To avoid misleading output, the system keeps your original query and does not map it to a different canned example.',
    model: 'Offline demo mode',
    inferenceStatus: label,
    evidenceSummary:
      'No trustworthy evidence summary is available because the backend is offline and there is no exact local demo match for this input.',
    keyFinding: 'Reconnect the backend to get a real model verdict and exact source retrieval.',
    lastUpdated: 'Offline fallback',
    sources: [],
    explainabilityTokens: [],
    isDemoFallback: true,
    fallbackReason: 'Backend unavailable. No exact offline demo result exists for this input.',
  }
}
