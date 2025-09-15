/**
 * Enhanced WebSocket Service for Real-time Project Management
 * Handles connection to Tara AI backend Socket.IO server
 */

import { io } from 'socket.io-client'

class WebSocketService {
  constructor() {
    this.socket = null
    this.listeners = new Map()
    this.reconnectAttempts = 0
    this.maxReconnectAttempts = 5
    this.reconnectDelay = 1000
    this.userId = 'default'
    this.currentProject = null
  }

  connect(userId = 'default') {
    if (this.socket && this.socket.connected) {
      return Promise.resolve()
    }

    return new Promise((resolve, reject) => {
      try {
        this.userId = userId
        this.socket = io('http://localhost:8000', {
          auth: { user_id: userId },
          transports: ['websocket', 'polling'],
          timeout: 20000,
          forceNew: true,
          reconnection: true,
          reconnectionDelay: 1000,
          reconnectionAttempts: 5,
          maxReconnectionAttempts: 5
        })
        
        this.socket.on('connect', () => {
          console.log('🔌 Socket.IO connected')
          this.reconnectAttempts = 0
          this.emit('connected')
          resolve()
        })

        this.socket.on('disconnect', (reason) => {
          console.log('🔌 Socket.IO disconnected:', reason)
          this.emit('disconnected')
          this.handleReconnect()
        })

        this.socket.on('connect_error', (error) => {
          console.error('🔌 Socket.IO connection error:', error)
          const errorMessage = error?.message || error?.description || 'WebSocket connection failed'
          this.emit('error', { message: errorMessage, originalError: error })
          reject(new Error(errorMessage))
        })

        // Real-time project management events
        this.socket.on('project_created', (data) => {
          console.log('📁 Project created:', data)
          this.emit('project_created', data)
        })

        this.socket.on('project_updated', (data) => {
          console.log('📁 Project updated:', data)
          this.emit('project_updated', data)
        })

        this.socket.on('task_created', (data) => {
          console.log('📋 Task created:', data)
          this.emit('task_created', data)
        })

        this.socket.on('task_updated', (data) => {
          console.log('📋 Task updated:', data)
          this.emit('task_updated', data)
        })

        this.socket.on('ai_response', (data) => {
          console.log('🤖 AI response:', data)
          this.emit('ai_response', data)
        })

        this.socket.on('notification', (data) => {
          console.log('🔔 Notification:', data)
          this.emit('notification', data)
        })

        this.socket.on('typing_start', (data) => {
          this.emit('typing_start', data)
        })

        this.socket.on('typing_stop', (data) => {
          this.emit('typing_stop', data)
        })

        this.socket.on('dashboard_update', (data) => {
          this.emit('dashboard_update', data)
        })

        this.socket.on('project_list', (data) => {
          this.emit('project_list', data)
        })

        // Legacy message handling
        this.socket.on('message', (data) => {
          this.emit('message', data)
        })

        this.socket.on('broadcast', (data) => {
          this.emit('broadcast', data)
        })

      } catch (error) {
        reject(error)
      }
    })
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect()
      this.socket = null
    }
  }

  handleReconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++
      const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1)
      
      console.log(`🔄 Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`)
      
      setTimeout(() => {
        this.connect().catch(console.error)
      }, delay)
    } else {
      console.error('❌ Max reconnection attempts reached')
      this.emit('reconnect_failed')
    }
  }

  send(type, data, userId = null) {
    if (this.socket && this.socket.connected) {
      const message = {
        ...data,
        user_id: userId || this.userId,
        timestamp: new Date().toISOString()
      }
      this.socket.emit(type, message)
    } else {
      console.warn('Socket.IO not connected, message not sent:', { type, data })
    }
  }

  // Event system
  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, [])
    }
    this.listeners.get(event).push(callback)
  }

  off(event, callback) {
    if (this.listeners.has(event)) {
      const callbacks = this.listeners.get(event)
      const index = callbacks.indexOf(callback)
      if (index > -1) {
        callbacks.splice(index, 1)
      }
    }
  }

  emit(event, data) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).forEach(callback => {
        try {
          callback(data)
        } catch (error) {
          console.error('WebSocket listener error:', error)
        }
      })
    }
  }

  // Convenience methods for project management
  sendChatMessage(message, userId = null) {
    this.send('send_message', { message }, userId)
  }

  joinProject(projectId, userId = null) {
    this.send('join_project', { project_id: projectId }, userId)
    this.currentProject = projectId
  }

  leaveProject(projectId, userId = null) {
    this.send('leave_project', { project_id: projectId }, userId)
    if (this.currentProject === projectId) {
      this.currentProject = null
    }
  }

  sendProjectUpdate(projectId, update, userId = null) {
    this.send('project_update', { project_id: projectId, update }, userId)
  }

  sendTaskUpdate(taskId, update, userId = null) {
    this.send('task_update', { task_id: taskId, update }, userId)
  }

  requestDashboardUpdate(userId = null) {
    this.send('request_dashboard_update', {}, userId)
  }

  requestProjectList(userId = null) {
    this.send('request_project_list', {}, userId)
  }

  startTyping(roomId, userId = null) {
    this.send('typing_start', { room_id: roomId }, userId)
  }

  stopTyping(roomId, userId = null) {
    this.send('typing_stop', { room_id: roomId }, userId)
  }

  ping() {
    this.send('ping', {})
  }
}

// Create and export singleton instance
export const wsService = new WebSocketService()
export default wsService
