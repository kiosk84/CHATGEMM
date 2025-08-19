// Должны совпадать с .env сервера
const API_USERNAME = import.meta.env.VITE_API_USERNAME || 'admin'
const API_PASSWORD = import.meta.env.VITE_API_PASSWORD || 'change-this-password'

export const getAuthHeader = () => {
  const token = btoa(`${API_USERNAME}:${API_PASSWORD}`)
  return `Basic ${token}`
}
