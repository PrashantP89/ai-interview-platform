// Only accept the local catalog as a return destination.
export function getCatalogReturnTo(value: string | null): string {
  return value === '/practice' || value?.startsWith('/practice?')
    ? value
    : '/practice'
}
