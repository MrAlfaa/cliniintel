import type { VerifiedSourceEntry } from '../types/app'

export const verifiedSourceEntries: VerifiedSourceEntry[] = [
  {
    id: 'source-pubmed',
    name: 'PubMed Central',
    icon: 'pubmed',
    description: 'Biomedical literature index and abstract repository used for primary study and review retrieval.',
    syncStatus: 'active',
    trustScore: 99,
  },
  {
    id: 'source-who',
    name: 'WHO',
    icon: 'who',
    description: 'Global public-health guidance and myth clarification source for population-facing health claims.',
    syncStatus: 'active',
    trustScore: 98,
  },
  {
    id: 'source-cdc',
    name: 'CDC',
    icon: 'cdc',
    description: 'Surveillance, prevention, and educational guidance used to contextualize US-centered health messaging.',
    syncStatus: 'syncing',
    trustScore: 97,
  },
  {
    id: 'source-lancet',
    name: 'The Lancet',
    icon: 'lancet',
    description: 'High-trust peer-reviewed journal source for clinical reviews and public-health analysis.',
    syncStatus: 'active',
    trustScore: 99,
  },
  {
    id: 'source-mayo',
    name: 'Mayo Clinic',
    icon: 'mayo',
    description: 'Clinically grounded patient guidance and condition explainers that support interpretability.',
    syncStatus: 'active',
    trustScore: 96,
  },
  {
    id: 'source-nejm',
    name: 'NEJM',
    icon: 'nejm',
    description: 'Editorial and clinical literature source used for emerging therapeutic and policy claims.',
    syncStatus: 'delayed',
    trustScore: 98,
  },
]
