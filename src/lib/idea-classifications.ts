export type IdeaClassification = { classification_type: "category" | "subcategory"; name: string; parent_name: string };
export type IdeaClassificationCatalog = { industries: { name: string }[]; classifications: IdeaClassification[] };

export function ideaClassificationOptions(catalog: IdeaClassificationCatalog, type: "industry" | "category" | "subcategory", parents: string | string[]): string[] {
  if (type === "industry") return catalog.industries.map((item) => item.name);
  const normalizedParents = (Array.isArray(parents) ? parents : [parents]).map((parent) => parent.trim().toLocaleLowerCase()).filter(Boolean);
  return catalog.classifications
    .filter((item) => item.classification_type === type && (!normalizedParents.length || normalizedParents.includes(item.parent_name.trim().toLocaleLowerCase())))
    .map((item) => item.name);
}

export function normalizeIdeaLabels(value: unknown): string[] | null {
  if (!Array.isArray(value) || value.length > 20) return null;
  const labels: string[] = [];
  for (const entry of value) {
    if (typeof entry !== "string") return null;
    const label = entry.trim();
    if (!label || label.length > 80) return null;
    if (!labels.some((saved) => saved.toLocaleLowerCase() === label.toLocaleLowerCase())) labels.push(label);
  }
  return labels;
}
