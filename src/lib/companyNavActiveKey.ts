/** Internal routes stay under their user-facing workspace section. */
export function companyNavActiveKey(tab: string): string {
  if (tab === 'locations' || tab === 'representatives') return 'company';
  if (['create', 'courses', 'products', 'events'].includes(tab)) return 'listings';
  return tab;
}
