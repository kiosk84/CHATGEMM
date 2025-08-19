import React, { useEffect, useMemo, useState } from 'react'
import './styles/App.css'
import './styles/chat.css'
import 'highlight.js/styles/github.css'
import ChatLayout from './components/ChatLayout'
import SettingsModal from './components/SettingsModal'
import { useStream } from './hooks/useStream'
import { useChats } from './hooks/useChats'
import { getApiBase } from './utils/settings'

const THEME_KEY = 'chat_theme'

function App() {
  const [userId] = useState(() => {
    const saved = localStorage.getItem('tg_user_id')
    return saved || 'user_' + Date.now()
  })

  useEffect(() => {
    localStorage.setItem('tg_user_id', userId)
  }, [userId])

  const [theme, setTheme] = useState(() => localStorage.getItem(THEME_KEY) || 'dark')
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem(THEME_KEY, theme)
  }, [theme])

  const { chats, current, currentId, createChat, deleteChat, renameChat, switchChat, appendUserAndAssistant, updateLastAssistant } = useChats()

  const { start, stop, streaming, error } = useStream(userId)
  const canSend = useMemo(() => !streaming, [streaming])

  const handleSend = async (text) => {
    if (!text?.trim() || streaming) return
    appendUserAndAssistant(text)
    await start(text, (chunk, full) => {
      updateLastAssistant(full)
    })
  }

  const handleStop = () => stop()
  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))

  const [settingsOpen, setSettingsOpen] = useState(false)
  const openSettings = () => setSettingsOpen(true)
  const closeSettings = () => setSettingsOpen(false)

  const testConnection = async () => {
    try {
      const base = getApiBase() || ''
      const r = await fetch(`${base}/health`)
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      alert('OK: backend health')
    } catch (e) {
      alert('Не удалось подключиться: ' + (e?.message || 'error'))
    }
  }

  return (
    <>
      <ChatLayout
        sidebarProps={{
          chats,
          currentId,
          onCreate: () => createChat(),
          onSwitch: switchChat,
          onRename: renameChat,
          onDelete: deleteChat,
          onOpenSettings: openSettings,
        }}
        messages={current?.messages || []}
        onSend={handleSend}
        onStop={handleStop}
        streaming={streaming}
        canSend={canSend}
        error={error}
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenSettings={openSettings}
      />
      <SettingsModal
        open={settingsOpen}
        onClose={closeSettings}
        theme={theme}
        onToggleTheme={toggleTheme}
        onTest={testConnection}
      />
    </>
  )
}

export default App
