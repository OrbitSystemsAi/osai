export const prospectTeamFunctionValues = ['internal_team', 'sales_affiliate', 'venture_partner', 'advisor', 'delivery_partner', 'other'] as const

export type ProspectTeamFunction = '' | typeof prospectTeamFunctionValues[number]

export const prospectTeamFunctionLabels: Record<Exclude<ProspectTeamFunction, ''>, string> = {
  internal_team: 'Internal Team',
  sales_affiliate: 'Sales Affiliate',
  venture_partner: 'Venture Partner',
  advisor: 'Advisor',
  delivery_partner: 'Delivery Partner',
  other: 'Other',
}

export function parseProspectTeamFunction(value: unknown): ProspectTeamFunction | null {
  if (value === undefined || value === null || value === '') return ''
  return typeof value === 'string' && prospectTeamFunctionValues.includes(value as typeof prospectTeamFunctionValues[number])
    ? value as ProspectTeamFunction
    : null
}
