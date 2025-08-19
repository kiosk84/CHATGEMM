import React, { useEffect, useState } from 'react'
import { getSettings, saveSettings } from '../utils/settings'

const SettingsModal = ({ open, onClose, theme, onToggleTheme, onTest }) => {
  const [apiBase, setApiBase] = useState('')
  const [apiUsername, setApiUsername] = useState('')
  const [apiPassword, setApiPassword] = useState('')

  useEffect(() => {
    if (open) {
      const s = getSettings()
      setApiBase(s.apiBase || '')
      setApiUsername(s.apiUsername || '')
      setApiPassword(s.apiPassword || '')
    }
  }, [open])

  const save = () => {
    saveSettings({ apiBase: apiBase.trim(), apiUsername: apiUsername.trim(), apiPassword })
    onClose?.()
  }

  if (!open) return null
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e)=>e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">Настройки</div>
          <button className="icon-btn" onClick={onClose}>✖</button>
        </div>
        <div className="modal-body settings-grid">
          <label>
            <span>API Base URL</span>
            <input placeholder="https://api.example.com" value={apiBase} onChange={(e)=>setApiBase(e.target.value)} />
          </label>
          <label>
            <span>API Username</span>
            <input placeholder="admin" value={apiUsername} onChange={(e)=>setApiUsername(e.target.value)} />
          </label>
          <label>
            <span>API Password</span>
            <input type="password" placeholder="••••••" value={apiPassword} onChange={(e)=>setApiPassword(e.target.value)} />
          </label>
          <div className="settings-row">
            <span>Тема</span>
            <button className="btn btn-outline" onClick={onToggleTheme}>{theme === 'dark' ? 'Темная' : 'Светлая'}</button>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-outline" onClick={onTest}>Проверить соединение</button>
          <div style={{ flex: 1 }} />
          <button className="btn btn-outline" onClick={onClose}>Отмена</button>
          <button className="btn" onClick={save}>Сохранить</button>
        </div>
      </div>
    </div>
  )
}

export default SettingsModal
