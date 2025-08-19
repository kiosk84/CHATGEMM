import React, { useState } from 'react'

const MessageForm = ({ onSendMessage, isSending }) => {
  const [message, setMessage] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (message.trim() && !isSending) {
      onSendMessage(message.trim())
      setMessage('')
    }
  }

  return (
    <form className="message-form" onSubmit={handleSubmit}>
      <div className="input-group">
        <input
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Введите ваше сообщение..."
          disabled={isSending}
          className="message-input"
        />
        <button 
          type="submit" 
          disabled={isSending || !message.trim()}
          className="send-button"
        >
          {isSending ? 'Отправка...' : 'Отправить'}
        </button>
      </div>
    </form>
  )
}

export default MessageForm
