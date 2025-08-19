import { useState, useCallback } from 'react'
import { getAuthHeader } from '../utils/auth'

// Базовый URL API: берём из Vite переменной или по умолчанию localhost
const API_BASE_URL = import.meta.env.VITE_API_BASE || 'http://localhost:5000'
// Пример на ngrok:
// const API_BASE_URL = 'https://ваш-ngrok-url.ngrok-free.app'

export const useApi = (userId) => {
  const [isSending, setIsSending] = useState(false)
  const [status, setStatus] = useState(null)
  const [response, setResponse] = useState(null)
  const [hasResponse, setHasResponse] = useState(false)

  const sendMessage = useCallback(async (message) => {
    setIsSending(true)
    try {
      const response = await fetch(`${API_BASE_URL}/api/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': getAuthHeader()
        },
        body: JSON.stringify({ message, user_id: userId })
      })

      const data = await response.json().catch(() => ({}))

      if (response.ok) {
        // Ожидаем новый ответ — сбрасываем флаг наличия ответа
        setHasResponse(false)
        return true
      } else {
        setStatus({ type: 'error', message: `Ошибка: ${data.error || response.status}` })
        return false
      }
    } catch (error) {
      setStatus({ type: 'error', message: `Ошибка сети: ${error.message}` })
      return false
    } finally {
      setIsSending(false)
    }
  }, [userId])

  const pollResponse = useCallback(async () => {
    try {
      const resp = await fetch(`${API_BASE_URL}/api/messages/${userId}`, {
        headers: {
          'Authorization': getAuthHeader()
        }
      })

      if (resp.ok) {
        const data = await resp.json()
        // Бэкенд возвращает: { status, count, messages: [ {id, user_id, message, response, timestamp}, ... ] }
        const items = Array.isArray(data?.messages) ? data.messages : []
        if (items.length > 0) {
          const latest = items[0]
          setResponse(latest)
          setHasResponse(true)
        }
      } else {
        // Неудачный ответ от сервера
        setStatus({ type: 'error', message: `Ошибка опроса: ${resp.status}` })
      }
    } catch (error) {
      console.error('Ошибка опроса:', error)
    }
  }, [userId])

  return {
    sendMessage,
    pollResponse,
    isSending,
    status,
    setStatus,
    response,
    hasResponse,
    setHasResponse
  }
}
