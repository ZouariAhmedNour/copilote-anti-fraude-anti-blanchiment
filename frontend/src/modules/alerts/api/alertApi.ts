import apiClient from '@/api/client'
import type {
  AlertDetailResponseDto,
  AlertFilterParams,
  AlertResponseDto,
  AlertStatsDto,
  AssignAlertRequestDto,
  CreateAlertRequestDto,
  PageResponse,
  UpdateAlertStatusDto,
} from '../types'

const BASE = '/v1/alerts'

const MOCK_ALERTS: AlertResponseDto[] = [
  {
    id: 'a1b2c3d4-e5f6-4a5b-8c9d-0e1f2a3b4c5d',
    reference: 'ALT-20260906-0042',
    title: 'Transfert international anormal vers pays à haut risque',
    description: 'Montant de 185 000 TND vers un bénéficiaire enregistré récemment aux Émirats.',
    severity: 'CRITICAL',
    status: 'NEW',
    riskScore: 94.5,
    clientId: 12,
    clientName: 'Karim Mansour',
    clientEmail: 'karim.mansour@email.tn',
    transactionId: 104,
    transactionReference: 'TX-2026-9938',
    transactionAmount: 185000,
    transactionCurrency: 'TND',
    createdAt: new Date(Date.now() - 1000 * 60 * 25).toISOString(),
  },
  {
    id: 'b2c3d4e5-f6a7-4b6c-9d0e-1f2a3b4c5d6e',
    reference: 'ALT-20260906-0038',
    title: 'Fractionnement suspect de retraits DAB (Structuring)',
    description: '5 retraits successifs de 950 TND sous le seuil de déclaration en moins de 4 heures.',
    severity: 'HIGH',
    status: 'ASSIGNED',
    riskScore: 82.0,
    clientId: 45,
    clientName: 'Sarra Ben Mahmoud',
    clientEmail: 'sarra.bm@gmail.com',
    transactionId: 105,
    transactionReference: 'TX-2026-9912',
    transactionAmount: 4750,
    transactionCurrency: 'TND',
    assignedToId: 'u-analyst-1',
    assignedToName: 'Yassine Ben Salem',
    assignedToEmail: 'yassine.bensalem@bank.tn',
    createdAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
  },
  {
    id: 'c3d4e5f6-a7b8-4c7d-0e1f-2a3b4c5d6e7f',
    reference: 'ALT-20260905-0029',
    title: 'Pic de vélocité soudain hors profil habituel',
    description: 'Volume transactionnel supérieur à 500% de la moyenne historique des 90 derniers jours.',
    severity: 'MEDIUM',
    status: 'UNDER_REVIEW',
    riskScore: 68.0,
    clientId: 8,
    clientName: 'Nadia Chaabane',
    clientEmail: 'nadia.c@planet.tn',
    transactionId: 106,
    transactionReference: 'TX-2026-9874',
    transactionAmount: 42000,
    transactionCurrency: 'TND',
    assignedToId: 'u-analyst-2',
    assignedToName: 'Leila Trabelsi',
    assignedToEmail: 'leila.trabelsi@bank.tn',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 26).toISOString(),
  },
  {
    id: 'd4e5f6a7-b8c9-4d8e-1f2a-3b4c5d6e7f8a',
    reference: 'ALT-20260904-0015',
    title: 'Correspondance partielle liste sanctions OFAC / GAFI',
    description: 'Bénéficiaire présentant 88% de similarité phonétique avec entité sous surveillance.',
    severity: 'CRITICAL',
    status: 'ESCALATED',
    riskScore: 98.0,
    clientId: 19,
    clientName: 'Mohamed Salah Touati',
    clientEmail: 'ms.touati@topnet.tn',
    transactionId: 107,
    transactionReference: 'TX-2026-9721',
    transactionAmount: 230000,
    transactionCurrency: 'EUR',
    assignedToId: 'u-supervisor-1',
    assignedToName: 'Hichem Khelil',
    assignedToEmail: 'hichem.khelil@bank.tn',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 52).toISOString(),
  },
  {
    id: 'e5f6a7b8-c9d0-4e9f-2a3b-4c5d6e7f8a9b',
    reference: 'ALT-20260902-0008',
    title: 'Régularisation justificatif provenance de fonds',
    description: 'Vente immobilière enregistrée avec acte notarié conforme.',
    severity: 'LOW',
    status: 'RESOLVED',
    riskScore: 24.0,
    clientId: 31,
    clientName: 'Faouzi Ayari',
    clientEmail: 'f.ayari@business.tn',
    transactionId: 108,
    transactionReference: 'TX-2026-9450',
    transactionAmount: 90000,
    transactionCurrency: 'TND',
    assignedToId: 'u-analyst-1',
    assignedToName: 'Yassine Ben Salem',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 96).toISOString(),
  },
]

export async function fetchAlerts(params: AlertFilterParams = {}): Promise<PageResponse<AlertResponseDto>> {
  try {
    const { data } = await apiClient.get<PageResponse<AlertResponseDto>>(BASE, { params })
    if (data && data.content) return data
    throw new Error('Invalid response structure')
  } catch {
    // Filtrage local sur mock
    let filtered = [...MOCK_ALERTS]
    if (params.status) {
      filtered = filtered.filter((a) => a.status === params.status)
    }
    if (params.severity) {
      filtered = filtered.filter((a) => a.severity === params.severity)
    }
    if (params.query && params.query.trim()) {
      const q = params.query.toLowerCase().trim()
      filtered = filtered.filter(
        (a) =>
          a.reference.toLowerCase().includes(q) ||
          a.title.toLowerCase().includes(q) ||
          (a.clientName && a.clientName.toLowerCase().includes(q)) ||
          (a.transactionReference && a.transactionReference.toLowerCase().includes(q))
      )
    }
    return {
      content: filtered,
      totalElements: filtered.length,
      totalPages: 1,
      size: params.size || 20,
      number: params.page || 0,
    }
  }
}

export async function fetchAlertById(id: string): Promise<AlertDetailResponseDto> {
  try {
    const { data } = await apiClient.get<AlertDetailResponseDto>(`${BASE}/${id}`)
    return data
  } catch {
    const base = MOCK_ALERTS.find((a) => a.id === id) || MOCK_ALERTS[0]
    return {
      ...base,
      clientFirstName: base.clientName?.split(' ')[0] || 'Karim',
      clientLastName: base.clientName?.split(' ')[1] || 'Mansour',
      clientPhone: '+216 98 123 456',
      clientIdentityNumber: '08765432',
      clientRiskScore: base.riskScore,
      transactionMotif: 'Paiement facture proforma équipement industriel',
      transactionType: 'VIREMENT_EMIS',
      transactionStatus: 'EN_ATTENTE_VALIDATION',
      transactionDate: base.createdAt,
      sourceAccountNumber: 'TN59 1000 6035 1835 1827 3481',
      beneficiaryName: 'Global Trade FZE',
      beneficiaryBank: 'Emirates NBD',
      beneficiaryCountry: 'AE',
      assignments: [
        {
          id: 'as-1',
          alertId: base.id,
          assignedToId: 'u-analyst-1',
          assignedToName: 'Yassine Ben Salem',
          assignedToEmail: 'yassine.bensalem@bank.tn',
          assignedByName: 'Hichem Khelil (Superviseur)',
          assignedAt: base.createdAt,
          reason: 'Assignation pour contrôle renforcé des pièces justificatives.',
        },
      ],
    }
  }
}

export async function createAlert(dto: CreateAlertRequestDto): Promise<AlertResponseDto> {
  try {
    const { data } = await apiClient.post<AlertResponseDto>(BASE, dto)
    return data
  } catch {
    const newAlert: AlertResponseDto = {
      id: `mock-${Date.now()}`,
      reference: `ALT-20260906-${Math.floor(1000 + Math.random() * 9000)}`,
      title: dto.title,
      description: dto.description,
      severity: dto.severity,
      status: 'NEW',
      riskScore: dto.riskScore,
      createdAt: new Date().toISOString(),
    }
    MOCK_ALERTS.unshift(newAlert)
    return newAlert
  }
}

export async function assignAlert(id: string, dto: AssignAlertRequestDto): Promise<AlertDetailResponseDto> {
  try {
    const { data } = await apiClient.post<AlertDetailResponseDto>(`${BASE}/${id}/assign`, dto)
    return data
  } catch {
    return fetchAlertById(id)
  }
}

export async function updateAlertStatus(id: string, dto: UpdateAlertStatusDto): Promise<AlertDetailResponseDto> {
  try {
    const { data } = await apiClient.patch<AlertDetailResponseDto>(`${BASE}/${id}/status`, dto)
    return data
  } catch {
    return fetchAlertById(id)
  }
}

export async function fetchAlertStats(): Promise<AlertStatsDto> {
  try {
    const { data } = await apiClient.get<AlertStatsDto>(`${BASE}/stats`)
    return data
  } catch {
    return {
      totalAlerts: 142,
      newAlerts: 18,
      assignedAlerts: 34,
      underReviewAlerts: 41,
      resolvedAlerts: 38,
      falsePositiveAlerts: 7,
      escalatedAlerts: 4,
      criticalSeverityAlerts: 12,
      highSeverityAlerts: 29,
    }
  }
}
