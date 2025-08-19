import React from 'react'
import ChatList from './ChatList'
import ChatInput from './ChatInput'
import Sidebar from './Sidebar'

const ChatLayout = ({
  // sidebar
  sidebarProps,
  onOpenSettings,
  // chat
  messages,
  onSend,
  onStop,
  streaming,
  canSend,
  error,
  theme,
  onToggleTheme
}) => {
  return (
    <div className="chat-shell">
      {sidebarProps && (
        <Sidebar {...sidebarProps} />
      )}
      <div className="chat-root">
        <header className="chat-header">
          <div className="chat-title">🤖 Chat</div>
          <div className="chat-actions">
            {error && <div className="chat-error" title={error}>⚠️ {error}</div>}
            <button className="theme-toggle" onClick={onToggleTheme}>
              {theme === 'dark' ? '🌙' : '☀️'}
            </button>
            <button className="settings-toggle" onClick={onOpenSettings}>
              ⚙️
            </button>
          </div>
        </header>

        <main className="chat-main">
          <ChatList messages={messages} streaming={streaming} />
        </main>

        <footer className="chat-footer">
          <ChatInput onSend={onSend} onStop={onStop} streaming={streaming} canSend={canSend} />
        </footer>
      </div>
    </div>
  )
}

export default ChatLayout
