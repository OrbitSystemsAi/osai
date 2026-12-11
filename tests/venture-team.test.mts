import test from 'node:test'
import assert from 'node:assert/strict'
import { isTeamDecisionAuthority, isTeamIpTreatment, isVentureTeamRole, teamDecisionAuthorityLabels, teamIpTreatmentLabels, teamRoleLabels } from '../src/lib/venture-team.ts'

test('accepts the supported ownership and participation roles', () => {
  assert.equal(isVentureTeamRole('primary_owner'), true)
  assert.equal(isVentureTeamRole('co_creator'), true)
  assert.equal(isVentureTeamRole('client'), false)
  assert.equal(teamRoleLabels.co_creator, 'Co-creator')
})

test('keeps decision authority and proposed IP treatment constrained', () => {
  assert.equal(isTeamDecisionAuthority('shared_approval'), true)
  assert.equal(isTeamDecisionAuthority('owner'), false)
  assert.equal(isTeamIpTreatment('assignment_to_venture_proposed'), true)
  assert.equal(isTeamIpTreatment('assigned'), false)
  assert.equal(teamDecisionAuthorityLabels.final_approval, 'Final approval')
  assert.match(teamIpTreatmentLabels.assignment_to_venture_proposed, /proposed/)
})
