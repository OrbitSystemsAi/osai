import assert from 'node:assert/strict'
import test from 'node:test'

import { parseProspectTeamFunction, prospectTeamFunctionLabels } from '../src/lib/prospect-team.ts'

test('accepts supported team functions and an unassigned contact', () => {
  assert.equal(parseProspectTeamFunction('sales_affiliate'), 'sales_affiliate')
  assert.equal(parseProspectTeamFunction('venture_partner'), 'venture_partner')
  assert.equal(parseProspectTeamFunction(''), '')
})

test('rejects unsupported team functions', () => {
  assert.equal(parseProspectTeamFunction('affiliate'), null)
  assert.equal(prospectTeamFunctionLabels.delivery_partner, 'Delivery Partner')
})
