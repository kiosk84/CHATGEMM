import { useEffect, useMemo, useState } from 'react'

const CHATS_KEY = 'chats_v1'
const CURRENT_CHAT_ID_KEY = 'current_chat_id'

const newChat = (title = 'Новый чат') => ({
  id: 'chat_' + crypto.randomUUID?.() || Date.now().toString(),
  title,
  messages: []
})

export const useChats = () => {
  const [chats, setChats] = useState(() => {
    try {
      const raw = localStorage.getItem(CHATS_KEY)
      const parsed = raw ? JSON.parse(raw) : []
      return Array.isArray(parsed) && parsed.length ? parsed : [newChat('Новый чат')]
    } catch {
      return [newChat('Новый чат')]
    }
  })

  const [currentId, setCurrentId] = useState(() => localStorage.getItem(CURRENT_CHAT_ID_KEY) || chats[0]?.id)

  useEffect(() => {
    localStorage.setItem(CHATS_KEY, JSON.stringify(chats))
  }, [chats])

  useEffect(() => {
    if (!currentId && chats[0]) setCurrentId(chats[0].id)
    localStorage.setItem(CURRENT_CHAT_ID_KEY, currentId || '')
  }, [currentId, chats])

  const current = useMemo(() => chats.find(c => c.id === currentId) || chats[0], [chats, currentId])

  const createChat = (title) => {
    const chat = newChat(title || 'Новый чат')
    setChats(prev => [chat, ...prev])
    setCurrentId(chat.id)
  }

  const deleteChat = (id) => {
    setChats(prev => prev.filter(c => c.id !== id))
    if (currentId === id) {
      setCurrentId((prev) => {
        const rest = chats.filter(c => c.id !== id)
        return rest[0]?.id || ''
      })
    }
  }

  const renameChat = (id, title) => {
    setChats(prev => prev.map(c => c.id === id ? { ...c, title } : c))
  }

  const switchChat = (id) => setCurrentId(id)

  const appendUserAndAssistant = (userText) => {
    const userMsg = { id: Date.now() + '_u', role: 'user', content: userText }
    const asstMsg = { id: Date.now() + '_a', role: 'assistant', content: '' }
    setChats(prev => prev.map(c => c.id === current.id ? { ...c, messages: [...c.messages, userMsg, asstMsg] } : c))
  }

  const updateLastAssistant = (full) => {
    setChats(prev => prev.map(c => {
      if (c.id !== current.id) return c
      const copy = [...c.messages]
      for (let i = copy.length - 1; i >= 0; i--) {
        if (copy[i].role === 'assistant') { copy[i] = { ...copy[i], content: full }; break }
      }
      return { ...c, messages: copy }
    }))
  }

  return {
    chats,
    current,
    currentId,
    createChat,
    deleteChat,
    renameChat,
    switchChat,
    appendUserAndAssistant,
    updateLastAssistant
  }
}
