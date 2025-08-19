import React, { useEffect, useRef } from 'react'
import MessageBubble from './MessageBubble'

const ChatList = ({ messages, streaming }) => {
  const endRef = useRef(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, streaming])

  return (
    <div className="chat-list">
      {messages.map((m) => (
        <MessageBubble key={m.id} role={m.role} content={m.content} />
      ))}
      <div ref={endRef} />
    </div>
  )}

export default ChatList
