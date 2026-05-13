import type { FeedEntry } from '../types/app'

export const researchFeedEntries: FeedEntry[] = [
  {
    id: 'feed-1',
    claim: 'Updated vaccine schedules continue to reduce severe respiratory outcomes in older adults.',
    verdict: 'verifiable',
    confidence: 92,
    summary:
      'Multiple institutional sources and clinical studies align on risk reduction for hospitalization and severe disease, especially in higher-risk cohorts.',
    sourceLabel: 'WHO + PubMed',
    category: 'Immunization',
    evidenceSummary:
      'Aligned guidance and peer-reviewed records point to reduced severe outcomes, especially among older adults and higher-risk cohorts.',
    sourceNotes: ['WHO respiratory disease guidance', 'PubMed clinical outcome studies'],
    isSample: true,
  },
  {
    id: 'feed-2',
    claim: 'A viral nutrition post claims sugar can eliminate malignant cells without conventional treatment.',
    verdict: 'misleading',
    confidence: 97,
    summary:
      'The claim misuses tumor metabolism research and conflicts with oncology guidance, making the cure framing especially unreliable.',
    sourceLabel: 'NEJM + Mayo Clinic',
    category: 'Oncology misinformation',
    evidenceSummary:
      'Oncology references discuss metabolism as research context, not as support for sugar-elimination cure claims.',
    sourceNotes: ['NEJM oncology commentary', 'Mayo Clinic patient guidance'],
    isSample: true,
  },
  {
    id: 'feed-3',
    claim: 'A new wellness article suggests hot drinks instantly deactivate respiratory viruses in the body.',
    verdict: 'neutral-emerging',
    confidence: 66,
    summary:
      "The article's citations do not yet support the full recommendation, and analysts would need to trace its source chain before a stronger verdict.",
    sourceLabel: 'CDC context review',
    category: 'Respiratory guidance',
    evidenceSummary:
      'Available source context is incomplete, so the finding remains emerging until stronger guidance or study support is retrieved.',
    sourceNotes: ['CDC context review'],
    isSample: true,
  },
  {
    id: 'feed-4',
    claim: 'Insulin remains a core therapeutic tool in diabetes management plans.',
    verdict: 'verifiable',
    confidence: 95,
    summary:
      'Guidelines and patient-care resources consistently position insulin as a clinically established management option where indicated.',
    sourceLabel: 'PubMed + CDC',
    category: 'Endocrinology',
    evidenceSummary:
      'Clinical resources consistently frame insulin as an established diabetes management option when clinically indicated.',
    sourceNotes: ['PubMed guideline review', 'CDC diabetes education'],
    isSample: true,
  },
]
