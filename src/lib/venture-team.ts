export const teamDecisionAuthorityValues = ['final_approval', 'shared_approval', 'recommend', 'consult', 'inform'] as const
export type TeamDecisionAuthority = typeof teamDecisionAuthorityValues[number]
export const teamDecisionAuthorityLabels: Record<TeamDecisionAuthority, string> = { final_approval: 'Final approval', shared_approval: 'Shared approval', recommend: 'Recommend', consult: 'Consult', inform: 'Inform' }

export const teamIpTreatmentValues = ['to_be_determined', 'assignment_to_venture_proposed', 'joint_ownership_proposed', 'license_to_venture_proposed', 'retained_by_contributor_proposed', 'work_for_hire_review'] as const
export type TeamIpTreatment = typeof teamIpTreatmentValues[number]
export const teamIpTreatmentLabels: Record<TeamIpTreatment, string> = { to_be_determined: 'To be determined', assignment_to_venture_proposed: 'Assignment to venture proposed', joint_ownership_proposed: 'Joint ownership proposed', license_to_venture_proposed: 'License to venture proposed', retained_by_contributor_proposed: 'Retained by contributor proposed', work_for_hire_review: 'Work-for-hire review needed' }

export const teamRoleValues = ['primary_owner', 'co_owner', 'co_creator', 'venture_partner', 'sales_affiliate', 'project_lead', 'client_sponsor', 'subject_matter_expert', 'contributor', 'advisor', 'participant'] as const
export type VentureTeamRole = typeof teamRoleValues[number]
export const teamRoleLabels: Record<VentureTeamRole, string> = { primary_owner: 'Primary Owner', co_owner: 'Co-owner', co_creator: 'Co-creator', venture_partner: 'Venture Partner', sales_affiliate: 'Sales Affiliate', project_lead: 'Project Lead', client_sponsor: 'Client Sponsor', subject_matter_expert: 'Subject Matter Expert', contributor: 'Contributor', advisor: 'Advisor', participant: 'Participant' }

export function isTeamDecisionAuthority(value: unknown): value is TeamDecisionAuthority { return typeof value === 'string' && teamDecisionAuthorityValues.includes(value as TeamDecisionAuthority) }
export function isTeamIpTreatment(value: unknown): value is TeamIpTreatment { return typeof value === 'string' && teamIpTreatmentValues.includes(value as TeamIpTreatment) }
export function isVentureTeamRole(value: unknown): value is VentureTeamRole { return typeof value === 'string' && teamRoleValues.includes(value as VentureTeamRole) }
