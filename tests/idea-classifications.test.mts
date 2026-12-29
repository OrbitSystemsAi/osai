import assert from "node:assert/strict";
import test from "node:test";
import { ideaClassificationOptions } from "../src/lib/idea-classifications.ts";

const catalog = {
  industries: [{ name: "Government" }, { name: "Health" }],
  classifications: [
    { classification_type: "category" as const, name: "Procurement", parent_name: "Government" },
    { classification_type: "category" as const, name: "Clinical", parent_name: "Health" },
    { classification_type: "subcategory" as const, name: "Registration", parent_name: "Procurement" },
    { classification_type: "subcategory" as const, name: "Diagnostics", parent_name: "Clinical" },
  ],
};

test("industry suggestions use the shared site catalog", () => {
  assert.deepEqual(ideaClassificationOptions(catalog, "industry", ""), ["Government", "Health"]);
});

test("category and subcategory suggestions follow the current parent", () => {
  assert.deepEqual(ideaClassificationOptions(catalog, "category", " government "), ["Procurement"]);
  assert.deepEqual(ideaClassificationOptions(catalog, "subcategory", "PROCUREMENT"), ["Registration"]);
  assert.deepEqual(ideaClassificationOptions(catalog, "category", ""), ["Procurement", "Clinical"]);
  assert.deepEqual(ideaClassificationOptions(catalog, "subcategory", "Custom category"), []);
});
