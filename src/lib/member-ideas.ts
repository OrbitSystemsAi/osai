export const ideaRequestTypes = ["public_visibility", "private_visibility", "project_conversion", "investment_readiness"] as const;
export type IdeaRequestType = (typeof ideaRequestTypes)[number];

export const businessPlanSections = [
  ["problem", "Problem"], ["solution", "Solution"], ["customer", "Customer & Market"],
  ["competition", "Competition"], ["businessModel", "Business Model"], ["goToMarket", "Go to Market"],
  ["operations", "Operations"], ["team", "Team"], ["risks", "Risks & Validation"], ["funding", "Funding Strategy"],
] as const;

export const financialPlanSections = [
  ["assumptions", "Assumptions & Sources"], ["developmentBudget", "Development Budget"],
  ["unitEconomics", "Unit Economics"], ["operatingForecast", "Operating Forecast"],
  ["scenarios", "Scenarios"], ["fundingPlan", "Funding Plan & Use of Funds"],
] as const;

export function ideaRequestLabel(type: IdeaRequestType) {
  return type === "public_visibility" ? "Public visibility" : type === "private_visibility" ? "Private visibility" : type === "project_conversion" ? "Project conversion" : "Investment readiness";
}

export function canRequestIdeaChange(input: { role: string; ownerAuthUserId: string; authUserId: string }) {
  return input.role === "admin" || input.ownerAuthUserId === input.authUserId;
}

export function canSeeIdea(input: { role: string; ownerAuthUserId: string; authUserId: string; visibility: string; teamMember?: boolean }) {
  return input.role === "admin" || input.ownerAuthUserId === input.authUserId || input.teamMember === true || input.visibility === "public";
}

export function memberIdeaProjectSlug(title: string, ideaId: string) {
  const stem = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72) || "member-project";
  return `${stem}-${ideaId.slice(0, 8).toLowerCase()}`;
}
