export type IdeaClassification = { classification_type: "category" | "subcategory"; name: string; parent_name: string };
export type IdeaClassificationCatalog = { industries: { name: string }[]; classifications: IdeaClassification[] };

export function ideaClassificationOptions(catalog: IdeaClassificationCatalog, type: "industry" | "category" | "subcategory", parent: string): string[] {
  if (type === "industry") return catalog.industries.map((item) => item.name);
  const normalizedParent = parent.trim().toLocaleLowerCase();
  return catalog.classifications
    .filter((item) => item.classification_type === type && (!normalizedParent || item.parent_name.trim().toLocaleLowerCase() === normalizedParent))
    .map((item) => item.name);
}
