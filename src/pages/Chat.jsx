import React, { useState, useEffect, useRef } from 'react'
import { apiService } from '../services/api'
import { wsService } from '../services/websocket'

// Utility function to extract meaningful error messages
const getErrorMessage = (error) => {
  if (!error) return 'An unknown error occurred'
  if (typeof error === 'string') return error
  if (error.message) return error.message
  if (error.detail) return error.detail
  if (error.error) return error.error
  if (error.response?.data?.detail) return error.response.data.detail
  if (error.response?.data?.message) return error.response.data.message
  if (error.response?.statusText) return `${error.response.status}: ${error.response.statusText}`
  return 'An unexpected error occurred'
}

const Chat = () => {
  const [message, setMessage] = useState('')
  const [messages, setMessages] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [suggestions, setSuggestions] = useState([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [chats, setChats] = useState([
    { id: '1', title: 'New Chat', lastMessage: 'Welcome to Tara AI', timestamp: new Date() },
    { id: '2', title: 'Project Planning', lastMessage: 'Let\'s create a new project', timestamp: new Date() }
  ])
  const [projects, setProjects] = useState([])
  const [tasks, setTasks] = useState([])
  const [milestones, setMilestones] = useState([])
  const [activeChat, setActiveChat] = useState('1')
  const [showSidebar, setShowSidebar] = useState(true)
  const [connectionStatus, setConnectionStatus] = useState('connecting')
  const [apiStatus, setApiStatus] = useState('unknown')
  const messagesEndRef = useRef(null)

  useEffect(() => {
    // Initialize with empty messages
    setMessages([])

    // Test API connection first
    const testApiConnection = async () => {
      try {
        await apiService.getServiceStatus()
        setApiStatus('connected')
        console.log('✅ API connection successful')
      } catch (error) {
        setApiStatus('error')
        console.error('❌ API connection failed:', error)
      }
    }

    // Connect to WebSocket with user ID
    wsService.connect('user_123')
      .then(() => {
        setConnectionStatus('connected')
        console.log('✅ WebSocket connection successful')
      })
      .catch((error) => {
        setConnectionStatus('error')
        console.error('❌ WebSocket connection failed:', error)
      })

    // Test API connection
    testApiConnection()
    
    // Listen for WebSocket messages
    wsService.on('message', (data) => {
      if (data.type === 'chat_response') {
        setMessages(prev => [...prev, {
          id: Date.now(),
          type: 'ai',
          content: data.data.response,
          timestamp: new Date(),
          suggestions: data.data.suggestions || []
        }])
        setIsLoading(false)
      } else if (data.type === 'suggestions') {
        setSuggestions(data.data.suggestions || [])
        setShowSuggestions(true)
      }
    })

    // Listen for real-time project management events
    wsService.on('project_created', (data) => {
      setProjects(prev => [...prev, data.project])
      setMessages(prev => [...prev, {
        id: Date.now(),
        type: 'system',
        content: `📁 New project created: ${data.project.name}`,
        timestamp: new Date()
      }])
    })

    wsService.on('project_updated', (data) => {
      setProjects(prev => prev.map(p => p.id === data.project.id ? data.project : p))
      setMessages(prev => [...prev, {
        id: Date.now(),
        type: 'system',
        content: `📁 Project updated: ${data.project.name}`,
        timestamp: new Date()
      }])
    })

    wsService.on('task_created', (data) => {
      setTasks(prev => [...prev, data.task])
      setMessages(prev => [...prev, {
        id: Date.now(),
        type: 'system',
        content: `📋 New task created: ${data.task.title}`,
        timestamp: new Date()
      }])
    })

    wsService.on('task_updated', (data) => {
      setTasks(prev => prev.map(t => t.id === data.task.id ? data.task : t))
      setMessages(prev => [...prev, {
        id: Date.now(),
        type: 'system',
        content: `📋 Task updated: ${data.task.title}`,
        timestamp: new Date()
      }])
    })

    wsService.on('ai_response', (data) => {
      setMessages(prev => [...prev, {
        id: Date.now(),
        type: 'ai',
        content: data.response,
        timestamp: new Date()
      }])
      setIsLoading(false)
    })

    wsService.on('notification', (data) => {
      setMessages(prev => [...prev, {
        id: Date.now(),
        type: 'notification',
        content: `🔔 ${data.notification.message || 'New notification'}`,
        timestamp: new Date()
      }])
    })

    return () => {
      wsService.off('message')
      wsService.off('project_created')
      wsService.off('project_updated')
      wsService.off('task_created')
      wsService.off('task_updated')
      wsService.off('ai_response')
      wsService.off('notification')
    }
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const createNewChat = () => {
    const newChat = {
      id: Date.now().toString(),
      title: 'New Chat',
      lastMessage: 'Start a new conversation',
      timestamp: new Date()
    }
    setChats(prev => [newChat, ...prev])
    setActiveChat(newChat.id)
    setMessages([])
  }

  const handleSuggestionClick = async (suggestion) => {
    setShowSuggestions(false)
    setSuggestions([])
    
    // Add user message
    const userMessage = {
      id: Date.now(),
      type: 'user',
      content: suggestion.text,
      timestamp: new Date()
    }
    setMessages(prev => [...prev, userMessage])
    setIsLoading(true)

    try {
      // Use unified endpoint with specific action
      const response = await apiService.unifiedAI(suggestion.text, suggestion.action || 'chat', {
        context: 'dashboard',
        user_id: 'default',
        project_id: suggestion.project_id
      })
      
      // Handle project management specific responses
      if (response.projects) {
        setProjects(response.projects)
      }
      if (response.tasks) {
        setTasks(response.tasks)
      }
      if (response.milestones) {
        setMilestones(response.milestones)
      }
      
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        type: 'ai',
        content: response.response || response.message || JSON.stringify(response, null, 2),
        timestamp: new Date(),
        suggestions: response.suggestions || [],
        projects: response.projects || [],
        tasks: response.tasks || [],
        milestones: response.milestones || []
      }])
    } catch (error) {
      console.error('Suggestion error:', error)
      const errorMessage = getErrorMessage(error)
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        type: 'ai',
        content: `Sorry, I encountered an error: ${errorMessage}. Please try again.`,
        timestamp: new Date()
      }])
    } finally {
      setIsLoading(false)
    }
  }

  const handleQuickAction = async (action) => {
    const actionMessages = {
      'Help me plan a project': { message: 'Help me plan a project with detailed roadmap and task breakdown', action: 'create_project' },
      'Create a task list': { message: 'Create a comprehensive task list for my current project', action: 'create_task' },
      'Generate a report': { message: 'Generate a detailed project status report with analytics', action: 'get_analytics' },
      'Show my projects': { message: 'Show me all my projects', action: 'get_projects' },
      'Search knowledge': { message: 'Search my knowledge base', action: 'search_memory' },
      'Get dashboard': { message: 'Show me my dashboard', action: 'get_dashboard' },
      'Create milestone': { message: 'Create a new project milestone', action: 'create_milestone' },
      'Assign task': { message: 'Assign a task to team member', action: 'assign_task' },
      'Set reminder': { message: 'Set a project reminder', action: 'notifications' },
      'Track progress': { message: 'Track project progress and status', action: 'get_analytics' }
    }
    
    const actionData = actionMessages[action] || { message: action, action: 'chat' }
    
    // Add user message
    const userMessage = {
      id: Date.now(),
      type: 'user',
      content: actionData.message,
      timestamp: new Date()
    }
    setMessages(prev => [...prev, userMessage])
    setIsLoading(true)

    try {
      // Use unified endpoint with specific action
      const response = await apiService.unifiedAI(actionData.message, actionData.action, {
        context: 'dashboard',
        user_id: 'default'
      })
      
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        type: 'ai',
        content: response.response || response.message || JSON.stringify(response, null, 2),
        timestamp: new Date(),
        suggestions: response.suggestions || []
      }])
    } catch (error) {
      console.error('Quick action error:', error)
      const errorMessage = getErrorMessage(error)
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        type: 'ai',
        content: `Sorry, I encountered an error: ${errorMessage}. Please try again.`,
        timestamp: new Date()
      }])
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!message.trim() || isLoading) return

    const userMessage = {
      id: Date.now(),
      type: 'user',
      content: message,
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setMessage('')
    setIsLoading(true)

    try {
      // Use unified AI endpoint for all functionality
      const response = await apiService.unifiedAI(message, 'chat', {
        context: 'dashboard',
        user_id: 'default'
      })
      
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        type: 'ai',
        content: response.response || response.message || 'I received your message and processed it successfully.',
        timestamp: new Date()
      }])
    } catch (error) {
      console.error('Chat error:', error)
      const errorMessage = getErrorMessage(error)
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        type: 'ai',
        content: `Sorry, I encountered an error: ${errorMessage}. Please try again.`,
        timestamp: new Date()
      }])
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="h-screen flex bg-gray-50">
      {/* Sidebar */}
      {showSidebar && (
        <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
          {/* Sidebar Header */}
          <div className="p-4 border-b border-gray-200">
            <div className="flex items-center space-x-3 mb-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600">
                <span className="text-white text-2xl">🤖</span>
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Tara Project Manager</h1>
                <p className="text-sm text-gray-500">🚀 Your Autonomous AI Agent</p>
              </div>
            </div>
            <button
              onClick={createNewChat}
              className="w-full px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center justify-center space-x-2"
            >
              <span>+</span>
              <span>New Chat</span>
            </button>
          </div>

          {/* Chat List */}
          <div className="flex-1 overflow-y-auto p-2">
            <div className="space-y-1">
              {chats.map((chat) => (
                <button
                  key={chat.id}
                  onClick={() => setActiveChat(chat.id)}
                  className={`w-full text-left p-3 rounded-lg transition-colors ${
                    activeChat === chat.id
                      ? 'bg-purple-50 border border-purple-200'
                      : 'hover:bg-gray-50'
                  }`}
                >
                  <div className="font-medium text-gray-900 truncate">{chat.title}</div>
                  <div className="text-sm text-gray-500 truncate">{chat.lastMessage}</div>
                  <div className="text-xs text-gray-400 mt-1">
                    {chat.timestamp.toLocaleTimeString()}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="bg-white shadow-sm border-b border-gray-200 px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <button
                onClick={() => setShowSidebar(!showSidebar)}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <span className="text-gray-600">☰</span>
              </button>
              <div>
                <h2 className="font-semibold text-gray-900">
                  {chats.find(c => c.id === activeChat)?.title || 'New Chat'}
                </h2>
                <p className="text-sm text-gray-500">🤖 Tara Project Manager</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${
                  connectionStatus === 'connected' ? 'bg-green-500' : 
                  connectionStatus === 'error' ? 'bg-red-500' : 'bg-yellow-500'
                }`}></div>
                <span className="text-sm text-gray-500">
                  WS: {connectionStatus === 'connected' ? 'Connected' : 
                       connectionStatus === 'error' ? 'Error' : 'Connecting'}
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${
                  apiStatus === 'connected' ? 'bg-green-500' : 
                  apiStatus === 'error' ? 'bg-red-500' : 'bg-yellow-500'
                }`}></div>
                <span className="text-sm text-gray-500">
                  API: {apiStatus === 'connected' ? 'Connected' : 
                        apiStatus === 'error' ? 'Error' : 'Unknown'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="w-16 h-16 bg-gradient-to-r from-purple-100 to-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-3xl">🤖</span>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Welcome to Tara Project Manager</h3>
                <p className="text-sm text-gray-500 mb-2">🚀 Your Autonomous AI Agent</p>
                <p className="text-gray-500 mb-4">Start a conversation by typing a message below</p>
                <div className="flex flex-wrap gap-2 justify-center">
                  <button 
                    onClick={() => handleQuickAction('Help me plan a project')}
                    className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm hover:bg-purple-200 transition-colors"
                  >
                    📋 Plan Project
                  </button>
                  <button 
                    onClick={() => handleQuickAction('Create a task list')}
                    className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm hover:bg-blue-200 transition-colors"
                  >
                    ✅ Create Tasks
                  </button>
                  <button 
                    onClick={() => handleQuickAction('Generate a report')}
                    className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm hover:bg-green-200 transition-colors"
                  >
                    📊 Analytics
                  </button>
                  <button 
                    onClick={() => handleQuickAction('Show my projects')}
                    className="px-3 py-1 bg-orange-100 text-orange-700 rounded-full text-sm hover:bg-orange-200 transition-colors"
                  >
                    📁 My Projects
                  </button>
                  <button 
                    onClick={() => handleQuickAction('Search knowledge')}
                    className="px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-sm hover:bg-indigo-200 transition-colors"
                  >
                    🔍 Search
                  </button>
                  <button 
                    onClick={() => handleQuickAction('Get dashboard')}
                    className="px-3 py-1 bg-pink-100 text-pink-700 rounded-full text-sm hover:bg-pink-200 transition-colors"
                  >
                    🏠 Dashboard
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`flex max-w-2xl ${msg.type === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                    <div className={`flex-shrink-0 ${msg.type === 'user' ? 'ml-3' : 'mr-3'}`}>
                      <div className={`h-8 w-8 rounded-full flex items-center justify-center ${
                        msg.type === 'user' 
                          ? 'bg-purple-600' 
                          : 'bg-gradient-to-r from-purple-600 to-indigo-600'
                      }`}>
                        {msg.type === 'user' ? (
                          <span className="text-white text-sm">👤</span>
                        ) : (
                          <span className="text-white text-sm">🤖</span>
                        )}
                      </div>
                    </div>
                    <div className={`px-4 py-3 rounded-2xl ${
                      msg.type === 'user'
                        ? 'bg-purple-600 text-white'
                        : 'bg-white text-gray-900 border border-gray-200 shadow-sm'
                    }`}>
                      <div className="text-sm leading-relaxed">
                        {msg.content}
                      </div>
                      
                      {/* AI Suggestions */}
                      {msg.type === 'ai' && msg.suggestions && msg.suggestions.length > 0 && (
                        <div className="mt-3 space-y-2">
                          <div className="text-xs text-gray-500 font-medium">Suggested actions:</div>
                          <div className="flex flex-wrap gap-2">
                            {msg.suggestions.map((suggestion, index) => (
                              <button
                                key={index}
                                onClick={() => handleSuggestionClick(suggestion)}
                                className="px-3 py-1.5 bg-purple-50 text-purple-700 rounded-full text-xs hover:bg-purple-100 transition-colors border border-purple-200"
                              >
                                {suggestion.text}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      <div className={`text-xs mt-1 ${
                        msg.type === 'user' ? 'text-purple-100' : 'text-gray-400'
                      }`}>
                        {msg.timestamp.toLocaleTimeString()}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              
              {isLoading && (
                <div className="flex justify-start">
                  <div className="flex max-w-2xl">
                    <div className="flex-shrink-0 mr-3">
                      <div className="h-8 w-8 rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 flex items-center justify-center">
                        <span className="text-white text-sm">🤖</span>
                      </div>
                    </div>
                    <div className="px-4 py-3 rounded-2xl bg-white border border-gray-200 shadow-sm">
                      <div className="flex items-center space-x-1">
                        <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                        <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                        <span className="text-sm text-gray-600 ml-2">🤖 Tara is typing...</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Floating Suggestions Panel */}
        {showSuggestions && suggestions.length > 0 && (
          <div className="absolute bottom-20 left-4 right-4 bg-white border border-gray-200 rounded-2xl shadow-lg p-4 z-10">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-gray-900">🤖 AI Suggestions</h3>
              <button
                onClick={() => setShowSuggestions(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                ✕
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((suggestion, index) => (
                <button
                  key={index}
                  onClick={() => handleSuggestionClick(suggestion)}
                  className="px-3 py-2 bg-purple-50 text-purple-700 rounded-full text-sm hover:bg-purple-100 transition-colors border border-purple-200"
                >
                  {suggestion.text}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input Area */}
        <div className="bg-white border-t border-gray-200 p-4">
          <form onSubmit={handleSubmit} className="flex items-end space-x-3">
            <div className="flex-1 relative">
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Message Tara..."
                className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
                rows="1"
                style={{ minHeight: '48px', maxHeight: '120px' }}
                onInput={(e) => {
                  e.target.style.height = 'auto'
                  e.target.style.height = e.target.scrollHeight + 'px'
                }}
                disabled={isLoading}
              />
              <div className="absolute right-3 bottom-3">
                <button
                  type="button"
                  className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <span className="text-lg">📎</span>
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={!message.trim() || isLoading}
              className="px-4 py-3 bg-purple-600 text-white rounded-2xl hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
            >
              <span className="text-lg">➤</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

export default Chat
