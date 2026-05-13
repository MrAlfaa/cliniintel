import type {
  ActivityItem,
  AnalysisReport,
  AnalysisSummary,
  DashboardStat,
  FeatureHighlight,
  NotificationItem,
  ResearchFeedItem,
  ResearchSuggestion,
  User,
  VerifiedSource,
} from '../types/models'

export const demoUser: User = {
  id: 'u-001',
  name: 'Dr. Aris Thorne',
  email: 'aris.thorne@clinicalintel.ai',
  institution: 'Clinical Intelligence Lab',
  role: 'Research Lead',
  initials: 'AT',
}

export const authHighlights: FeatureHighlight[] = [
  {
    id: 'bio-bert',
    title: 'BioBERT Analysis Engine',
    description: 'Deep language models fine-tuned on biomedical corpora for nuanced claim interpretation.',
  },
  {
    id: 'evidence',
    title: 'Verified Evidence Sources',
    description: 'Cross-reference claims against PubMed, WHO, and institutional clinical guidance.',
  },
  {
    id: 'xai',
    title: 'Explainable AI Verdicts',
    description: 'Transparent reasoning signals show why a claim is flagged, neutral, or verifiable.',
  },
]

export const dashboardStats: DashboardStat[] = [
  { id: 'consensus', label: 'Source Consensus', value: '1.2M', tone: 'success' },
  { id: 'audited', label: 'Claims Audited', value: '42k', tone: 'neutral' },
  { id: 'nodes', label: 'Active Nodes', value: '128', tone: 'neutral' },
  { id: 'precision', label: 'Accuracy Rating', value: '99.8%', tone: 'success' },
]

export const recentAnalyses: AnalysisSummary[] = [
  {
    id: 'a-001',
    title: 'Dietary supplement X cures Type 2 diabetes permanently',
    status: 'misleading',
    confidence: 98,
    sourceCount: 12,
    updatedAt: '2 mins ago',
    summary: 'Strong contradiction from guideline evidence and peer-reviewed metabolic studies.',
  },
  {
    id: 'a-002',
    title: 'Vitamin D3 synthesis improves in low-light urban winter conditions',
    status: 'verifiable',
    confidence: 92,
    sourceCount: 4,
    updatedAt: '12 mins ago',
    summary: 'Consensus achieved across population-scale and clinical review literature.',
  },
  {
    id: 'a-003',
    title: 'Hydration alone prevents autoimmune flare-ups',
    status: 'neutral',
    confidence: 68,
    sourceCount: 6,
    updatedAt: '31 mins ago',
    summary: 'Current evidence is mixed and context-sensitive, without a strong universal recommendation.',
  },
]

export const liveActivity: ActivityItem[] = [
  {
    id: 'l-001',
    title: 'Unverified Claim: Rapid Metabolism Pills',
    description: 'Cross-referencing PubMed and FDA databases. Initial confidence: 12%.',
    timestamp: '2 mins ago',
    status: 'warning',
  },
  {
    id: 'l-002',
    title: 'Verified Research: Vitamin D3 Synthesis',
    description: 'Matched with 4 peer-reviewed journals. Consensus achieved.',
    timestamp: '12 mins ago',
    status: 'verified',
  },
  {
    id: 'l-003',
    title: "In Progress: Alzheimer's Breakthrough URL",
    description: 'Agentic source screening and credential verification in progress.',
    timestamp: 'Just now',
    status: 'syncing',
  },
]

export const researchSuggestions: ResearchSuggestion[] = [
  {
    id: 'r-001',
    category: 'Epidemiology',
    title: 'Viral variants analysis in dense urban environments',
    score: 'High stability',
  },
  {
    id: 'r-002',
    category: 'Pharmacology',
    title: 'Bioavailability of synthetic micronutrients',
    score: 'Trending',
  },
  {
    id: 'r-003',
    category: 'Policy',
    title: 'Risk communication patterns in regional public health advisories',
    score: 'Priority',
  },
]

export const researchFeed: ResearchFeedItem[] = [
  {
    id: 'f-001',
    title: 'The Lancet review on respiratory misinformation drift',
    topic: 'Verifiable',
    source: 'The Lancet: Public Health',
    confidence: 94.2,
    verdict: 'verifiable',
    priority: 'high',
    summary: 'A high-confidence evidence map links false respiratory claims with gaps in primary source literacy.',
  },
  {
    id: 'f-002',
    title: 'Viral claim alert on instant metabolic resets',
    topic: 'Misleading',
    source: 'NEJM Context Review',
    confidence: 12,
    verdict: 'misleading',
    priority: 'critical',
    summary: 'Preliminary synthesis contradicts the claim across review articles and endocrine guidelines.',
  },
  {
    id: 'f-003',
    title: 'Developing evidence for autoimmune hydration narratives',
    topic: 'Neutral / Developing',
    source: 'Psychology Today Archive',
    confidence: 68,
    verdict: 'neutral',
    priority: 'routine',
    summary: 'The claim is oversimplified and lacks robust clinical consensus despite some anecdotal overlap.',
  },
]

export const verifiedSources: VerifiedSource[] = [
  {
    id: 's-001',
    name: 'PubMed Central',
    category: 'Medical Literature',
    trustScore: 99.8,
    lastSync: '2m ago',
    status: 'active',
    notes: 'Indexed for primary biomedical literature and abstract resolution.',
  },
  {
    id: 's-002',
    name: 'World Health Organization',
    category: 'Public Health',
    trustScore: 98.2,
    lastSync: '14m ago',
    status: 'active',
    notes: 'Used for global health advisories and clinical misinformation clarifications.',
  },
  {
    id: 's-003',
    name: 'CDC Data Portal',
    category: 'Government Source',
    trustScore: 99.1,
    lastSync: 'Updating cache...',
    status: 'syncing',
    notes: 'Regional guidance validation and outbreak metrics sync.',
  },
  {
    id: 's-004',
    name: 'The Lancet',
    category: 'Journal',
    trustScore: 99.9,
    lastSync: '1h ago',
    status: 'active',
    notes: 'Evidence weight boosted for peer-reviewed synthesis and landmark clinical studies.',
  },
  {
    id: 's-005',
    name: 'Mayo Clinic Proceedings',
    category: 'Clinical Practice',
    trustScore: 97.5,
    lastSync: '3h ago',
    status: 'active',
    notes: 'Clinical interpretation layer for patient-facing health questions.',
  },
  {
    id: 's-006',
    name: 'NEJM Digital',
    category: 'Journal',
    trustScore: 99.5,
    lastSync: '5h ago',
    status: 'active',
    notes: 'High-trust evidence node for emerging therapeutic claims.',
  },
]

export const analysisReports: AnalysisReport[] = [
  {
    id: 'CI-9823-RX',
    claim: 'New study suggests dietary supplement X cures Type 2 diabetes permanently.',
    generatedAt: 'Oct 24, 2024 · 14:32 UTC',
    verdict: 'misleading',
    confidence: 98,
  },
  {
    id: 'CI-9844-AB',
    claim: 'Peer-reviewed analysis confirms vaccine efficacy in pediatric oncology patients.',
    generatedAt: 'Oct 22, 2024 · 09:15 UTC',
    verdict: 'verified',
    confidence: 92,
  },
  {
    id: 'CI-9851-ZX',
    claim: 'Recent social media post claiming hydration prevents autoimmune flare-ups.',
    generatedAt: 'Oct 21, 2024 · 18:40 UTC',
    verdict: 'neutral',
    confidence: 85,
  },
  {
    id: 'CI-9859-PL',
    claim: 'Hot drinks deactivate respiratory viruses in the upper airway instantly.',
    generatedAt: 'Oct 20, 2024 · 11:05 UTC',
    verdict: 'misleading',
    confidence: 96,
  },
]

export const notifications: NotificationItem[] = [
  {
    id: 'n-001',
    title: 'Verification engine stable',
    detail: 'Latency is holding at 99.4% target compliance.',
  },
  {
    id: 'n-002',
    title: 'PubMed node refreshed',
    detail: 'Latest abstract index synced 2 minutes ago.',
  },
]
