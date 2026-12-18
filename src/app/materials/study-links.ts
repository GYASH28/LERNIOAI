// Only carry catalog filters between pages. Never accept a return destination.
type Filters = Pick<URLSearchParams, 'get'>

export function studyLink(path: string, filters: Filters, mode?: string, subject?: string) {
  const result = new URLSearchParams()
  if (mode && mode !== 'read') result.set('mode', mode)
  if (subject) result.set('subject', subject)
  for (const key of ['q', 'semester', 'kind']) {
    const value = filters.get(key)
    if (value) result.set(key, value)
  }
  return result.size ? path + '?' + result : path
}

export function libraryFilters(query: Record<string, string | string[] | undefined>) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (typeof value === 'string') params.set(key, value)
  }
  return params
}
