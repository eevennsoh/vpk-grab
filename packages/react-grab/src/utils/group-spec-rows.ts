import type { ElementSpecRow, ElementSpecSection } from "../types.js";

// While pinned, keep the same rows in the same order so edited values never
// move the controls under the pointer. Overrides retain rows switched off.
export const groupSpecRows = (
  sections: ElementSpecSection[],
  frozenAppliedProperties: string[] | null,
): ElementSpecRow[] => {
  const allRows = sections.flatMap((section) => section.rows);
  return frozenAppliedProperties
    ? frozenAppliedProperties.flatMap((property) => {
        const row = allRows.find((candidateRow) => candidateRow.property === property);
        return row ? [row] : [];
      })
    : allRows.filter((row) => row.isApplied);
};
