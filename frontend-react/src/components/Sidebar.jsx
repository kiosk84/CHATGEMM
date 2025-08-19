import React, { useState } from 'react'

const Sidebar = ({ chats, currentId, onCreate, onSwitch, onRename, onDelete, onOpenSettings }) => {
  const [editingId, setEditingId] = useState(null)
  const [tempTitle, setTempTitle] = useState('')

  const startEdit = (chat) => { setEditingId(chat.id); setTempTitle(chat.title) }
  const confirmEdit = (id) => { onRename(id, tempTitle.trim() || 'Без названия'); setEditingId(null) }

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-title">Диалоги</div>
        <div className="sidebar-actions">
          <button className="btn btn-outline" onClick={() => onCreate()}>Новый</button>
          <button className="btn btn-outline" onClick={onOpenSettings}>⚙️</button>
        </div>
      </div>
      <div className="sidebar-list">
        {chats.map(chat => (
          <div key={chat.id} className={`sidebar-item ${chat.id === currentId ? 'active' : ''}`}
               onClick={() => onSwitch(chat.id)}>
            {editingId === chat.id ? (
              <div className="sidebar-edit" onClick={e => e.stopPropagation()}>
                <input value={tempTitle} onChange={(e)=>setTempTitle(e.target.value)} onKeyDown={(e)=>{ if(e.key==='Enter') confirmEdit(chat.id) }} />
                <button className="btn" onClick={() => confirmEdit(chat.id)}>OK</button>
                <button className="btn btn-outline" onClick={() => setEditingId(null)}>Отмена</button>
              </div>
            ) : (
              <div className="sidebar-row">
                <span className="sidebar-name">{chat.title}</span>
                <span className="sidebar-row-actions" onClick={(e)=>e.stopPropagation()}>
                  <button className="icon-btn" title="Переименовать" onClick={()=>startEdit(chat)}>✏️</button>
                  <button className="icon-btn" title="Удалить" onClick={()=>onDelete(chat.id)}>🗑️</button>
                </span>
              </div>
            )}
          </div>
        ))}
      </div>
    </aside>
  )
}

export default Sidebar
