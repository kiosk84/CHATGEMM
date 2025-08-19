import React, { useState } from 'react'

const ChatInput = ({ onSend, onStop, streaming, canSend }) => {
  const [value, setValue] = useState('')

  const handleSend = () => {
    const text = value.trim()
    if (!text || !canSend) return
    onSend(text)
    setValue('')
  }

  const onKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="chat-input">
      <textarea
        className="chat-textarea"
        placeholder="Введите сообщение... (Ctrl+Enter чтобы отправить)"
        rows={3}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={onKeyDown}
        disabled={streaming}
      />
      <div className="chat-input-actions">
        <button className="btn" onClick={handleSend} disabled={!canSend}>
          Отправить
        </button>
        <button className="btn btn-outline" onClick={onStop} disabled={!streaming}>
          Стоп
        </button>
      </div>
    </div>
  )
}

export default ChatInput
