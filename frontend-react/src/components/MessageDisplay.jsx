import React, { useEffect, useState } from 'react'

const MessageDisplay = ({ response, hasResponse, pollResponse }) => {
  const [isPolling, setIsPolling] = useState(false)

  useEffect(() => {
    if (hasResponse) {
      setIsPolling(false)
    }
  }, [hasResponse])

  useEffect(() => {
    let interval
    if (isPolling) {
      interval = setInterval(() => {
        pollResponse()
      }, 2000)
    }
    return () => {
      if (interval) clearInterval(interval)
    }
  }, [isPolling, pollResponse])

  const startPolling = () => {
    setIsPolling(true)
    pollResponse()
  }

  return (
    <div className="message-display">
      <h3>Ответ от бота:</h3>
      <div className="response-box">
        {hasResponse ? (
          <div className="response-content">
            <div className="message-text">
              <strong>Сообщение:</strong> {response?.message}
            </div>
            <div className="response-text">
              <strong>Ответ:</strong> {response?.response}
            </div>
            <div className="timestamp">
              <small>Получено: {new Date().toLocaleTimeString()}</small>
            </div>
          </div>
        ) : isPolling ? (
          <div className="loading">
            <p>Ожидаем ответ от бота...</p>
            <div className="spinner"></div>
          </div>
        ) : (
          <div className="no-response">
            <p>Здесь появится ответ от бота</p>
            <button 
              onClick={startPolling}
              className="poll-button"
            >
              Проверить ответы
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default MessageDisplay
