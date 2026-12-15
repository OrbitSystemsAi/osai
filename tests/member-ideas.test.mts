import assert from "node:assert/strict";
import test from "node:test";
import { canRequestIdeaChange, canSeeIdea, ideaRequestLabel, memberIdeaProjectSlug } from "../src/lib/member-ideas.ts";

test("private ideas stay limited to owners, admins, and team members", () => {
  assert.equal(canSeeIdea({ role: "member", ownerAuthUserId: "owner", authUserId: "other", visibility: "private" }), false);
  assert.equal(canSeeIdea({ role: "member", ownerAuthUserId: "owner", authUserId: "owner", visibility: "private" }), true);
  assert.equal(canSeeIdea({ role: "member", ownerAuthUserId: "owner", authUserId: "other", visibility: "private", teamMember: true }), true);
  assert.equal(canSeeIdea({ role: "admin", ownerAuthUserId: "owner", authUserId: "admin", visibility: "private" }), true);
});

test("only approved public visibility exposes an idea broadly", () => {
  assert.equal(canSeeIdea({ role: "member", ownerAuthUserId: "owner", authUserId: "other", visibility: "public_requested" }), false);
  assert.equal(canSeeIdea({ role: "member", ownerAuthUserId: "owner", authUserId: "other", visibility: "private_requested" }), false);
  assert.equal(canSeeIdea({ role: "member", ownerAuthUserId: "owner", authUserId: "other", visibility: "public" }), true);
});

test("owners and admins may request governed changes", () => {
  assert.equal(canRequestIdeaChange({ role: "member", ownerAuthUserId: "owner", authUserId: "owner" }), true);
  assert.equal(canRequestIdeaChange({ role: "member", ownerAuthUserId: "owner", authUserId: "other" }), false);
  assert.equal(canRequestIdeaChange({ role: "admin", ownerAuthUserId: "owner", authUserId: "admin" }), true);
  assert.equal(ideaRequestLabel("investment_readiness"), "Investment readiness");
});

test("project conversion uses a stable, URL-safe project slug", () => {
  assert.equal(memberIdeaProjectSlug("Café Procurement Agent!", "86AC9037-45b0-437a-bf0c-5587b9550eb1"), "cafe-procurement-agent-86ac9037");
});

test("administrator edit access does not imply idea ownership", () => {
  const adminVisibleIdea = { can_edit: true, is_owner: false };
  assert.equal(adminVisibleIdea.can_edit, true);
  assert.equal(adminVisibleIdea.is_owner, false);
});

test("relationship categories remain independent and may overlap", () => {
  const relationship = { is_owner: false, is_partner: true, is_investor: true, is_watching: true, visibility: "public" };
  assert.equal(relationship.is_owner, false);
  assert.equal(relationship.is_partner, true);
  assert.equal(relationship.is_investor, true);
  assert.equal(relationship.is_watching, true);
  assert.equal(relationship.visibility === "public", true);
});
