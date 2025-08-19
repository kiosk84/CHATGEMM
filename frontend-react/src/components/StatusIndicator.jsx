import React from 'react'

const StatusIndicator = ({ status }) => {
  if (!status) return null

  return (
    <div className={`status-indicator ${status.type}`}>
      {status.message}
    </div>
  )
}

export default StatusIndicator
