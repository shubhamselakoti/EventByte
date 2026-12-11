/**
 * The event categories, with the names people see. The keys match the API's category values.
 */
export const CATEGORY_LABELS = {
  concert: 'Concert',
  conference: 'Conference',
  sports: 'Sports',
  theatre: 'Theatre',
};

/** Categories as [value, label] pairs, in display order (for dropdowns). */
export const CATEGORY_OPTIONS = Object.entries(CATEGORY_LABELS);