ALTER TABLE member_ideas DROP CONSTRAINT IF EXISTS member_ideas_visibility_check;
ALTER TABLE member_ideas ADD CONSTRAINT member_ideas_visibility_check
  CHECK (visibility IN ('private', 'private_requested', 'public_requested', 'public', 'public_declined'));

ALTER TABLE member_idea_requests DROP CONSTRAINT IF EXISTS member_idea_requests_request_type_check;
ALTER TABLE member_idea_requests ADD CONSTRAINT member_idea_requests_request_type_check
  CHECK (request_type IN ('public_visibility', 'private_visibility', 'project_conversion', 'investment_readiness'));
