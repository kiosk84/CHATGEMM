const LS_KEY = 'app_settings_v1'

export const getSettings = () => {
  try {
    const raw = localStorage.getItem(LS_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

export const saveSettings = (patch) => {
  const prev = getSettings()
  const next = { ...prev, ...patch }
  localStorage.setItem(LS_KEY, JSON.stringify(next))
  return next
}

export const getApiBase = () => {
  const s = getSettings()
  return s.apiBase || import.meta.env.VITE_API_BASE || ''
}

export const getApiCreds = () => {
  const s = getSettings()
  return {
    username: s.apiUsername || import.meta.env.VITE_API_USERNAME || 'admin',
    password: s.apiPassword || import.meta.env.VITE_API_PASSWORD || 'change-this-password'
  }
}
