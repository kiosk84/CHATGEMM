import React, { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeHighlight from 'rehype-highlight'

const MessageBubble = ({ role, content }) => {
  const isUser = role === 'user'
  const [copied, setCopied] = useState(false)

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(content || '')
      setCopied(true)
      setTimeout(() => setCopied(false), 1200)
    } catch {}
  }

  return (
    <div className={`bubble ${isUser ? 'bubble-user' : 'bubble-bot'}`}>
      <div className="bubble-header">
        <span className="bubble-role">{isUser ? 'Вы' : 'Бот'}</span>
        {!isUser && (
          <button className="copy-btn" onClick={onCopy} title="Скопировать ответ">
            {copied ? '✓' : '⧉'}
          </button>
        )}
      </div>
      <div className="bubble-content markdown-body">
        <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]}>
          {content || ''}
        </ReactMarkdown>
      </div>
    </div>
  )
}

export default MessageBubble
