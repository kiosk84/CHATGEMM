import { useState, useRef, useCallback } from 'react'
import { getAuthHeader } from '../utils/auth'
import { getApiBase } from '../utils/settings'

const API_BASE_URL = getApiBase() || import.meta.env.VITE_API_BASE || ''

export const useStream = (userId) => {
  const [streaming, setStreaming] = useState(false)
  const [error, setError] = useState(null)
  const controllerRef = useRef(null)

  const stop = useCallback(() => {
    if (controllerRef.current) {
      controllerRef.current.abort()
      controllerRef.current = null
      setStreaming(false)
    }
  }, [])

  const start = useCallback(async (message, onChunk) => {
    setError(null)
    setStreaming(true)
    controllerRef.current = new AbortController()
    try {
      const resp = await fetch(`${API_BASE_URL}/api/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': getAuthHeader()
        },
        body: JSON.stringify({ message, user_id: userId }),
        signal: controllerRef.current.signal
      })
      if (!resp.ok || !resp.body) {
        setError(`Stream failed: ${resp.status}`)
        setStreaming(false)
        return null
      }
      const reader = resp.body.getReader()
      const decoder = new TextDecoder('utf-8')
      let full = ''
      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        const chunk = decoder.decode(value, { stream: true })
        full += chunk
        onChunk?.(chunk, full)
      }
      setStreaming(false)
      return full
    } catch (e) {
      if (e?.name !== 'AbortError') {
        setError(e.message || 'Stream error')
      }
      setStreaming(false)
      return null
    } finally {
      controllerRef.current = null
    }
  }, [userId])

  return { start, stop, streaming, error }
}
