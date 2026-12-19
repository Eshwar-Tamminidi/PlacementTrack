export async function api(path, method = 'GET', body) {
  const response = await fetch('/api' + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'X-PlacementTrack': '1',
      'X-Time-Zone': Intl.DateTimeFormat().resolvedOptions().timeZone,
    },
    body: JSON.stringify(body),
  })
  if (response.status === 401 && !path.startsWith('/auth/'))
    window.dispatchEvent(new Event('expired'))
  const json = await response.json().catch(() => ({}))
  if (!response.ok) throw Error(json.error || 'Unable to reach the server')
  return json.data
}
export async function loadRecords() {
  const { items, pages } = await api('/applications?limit=100')
  for (let page = 2; page <= pages; page++)
    items.push(...(await api('/applications?limit=100&page=' + page)).items)
  return items
}
