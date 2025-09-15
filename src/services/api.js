/**
 * Centralized API Service for Tara AI Project Manager
 * Handles all backend communication with proper error handling
 */

const API_BASE_URL = 'http://localhost:8000/api'

class ApiService {
  constructor() {
    this.baseURL = API_BASE_URL
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    }

    try {
      console.log(`🔄 API Request [${endpoint}]:`, {
        url,
        method: config.method || 'GET',
        body: config.body ? JSON.parse(config.body) : undefined
      })

      const response = await fetch(url, config)
      
      console.log(`📡 API Response [${endpoint}]:`, {
        status: response.status,
        statusText: response.statusText,
        ok: response.ok
      })
      
      if (!response.ok) {
        let errorData = {}
        try {
          errorData = await response.json()
        } catch (e) {
          console.warn('Could not parse error response as JSON')
        }
        
        const errorMessage = errorData.detail || errorData.message || errorData.error || `HTTP ${response.status}: ${response.statusText}`
        console.error(`❌ API Error [${endpoint}]:`, errorMessage, errorData)
        throw new Error(errorMessage)
      }

      const responseData = await response.json()
      console.log(`✅ API Success [${endpoint}]:`, responseData)
      return responseData
    } catch (error) {
      console.error(`💥 API Error [${endpoint}]:`, error)
      
      // Ensure we always have a proper error message
      if (error instanceof Error) {
        throw error
      } else if (typeof error === 'string') {
        throw new Error(error)
      } else if (error && typeof error === 'object') {
        const message = error.message || error.detail || error.error || JSON.stringify(error)
        throw new Error(message)
      } else {
        throw new Error('An unknown error occurred')
      }
    }
  }

  // Core API
  async getServiceStatus() {
    return this.request('/')
  }

  async getHealthStatus() {
    return this.request('/health')
  }

  async getDashboard() {
    return this.request('/dashboard')
  }

  async chatWithAI(message, context = 'dashboard', userId = 'default') {
    return this.request('/unified', {
      method: 'POST',
      body: JSON.stringify({
        message,
        action: 'chat',
        context,
        user_id: userId,
        response_format: 'json'
      })
    })
  }

  // 🚀 UNIFIED AI ENDPOINT - Single endpoint for all functionality
  async unifiedAI(message, action = 'chat', options = {}) {
    const {
      context = 'dashboard',
      user_id = 'default',
      project_id = null,
      task_data = null,
      memory_data = null,
      tool_action = null,
      workflow_type = 'semantic_router'
    } = options

    const requestBody = {
      message: message || '',
      action: action || 'chat',
      context: context || 'dashboard',
      user_id: user_id || 'default'
    }

    // Only add optional fields if they have values
    if (project_id) requestBody.project_id = project_id
    if (task_data) requestBody.task_data = task_data
    if (memory_data) requestBody.memory_data = memory_data
    if (tool_action) requestBody.tool_action = tool_action
    if (workflow_type) requestBody.workflow_type = workflow_type

    return this.request('/unified', {
      method: 'POST',
      body: JSON.stringify(requestBody)
    })
  }

  // Projects API - Using Unified Endpoint
  async createProject(projectData) {
    return this.request('/unified', {
      method: 'POST',
      body: JSON.stringify({
        message: projectData.name || 'Create new project',
        action: 'create_project',
        user_id: projectData.user_id || 'default',
        task_data: projectData,
        response_format: 'json'
      })
    })
  }

  async getProject(projectId) {
    return this.request('/unified', {
      method: 'POST',
      body: JSON.stringify({
        message: `Get project ${projectId}`,
        action: 'get_project',
        project_id: projectId,
        response_format: 'json'
      })
    })
  }

  async listProjects(userId = null, status = null) {
    return this.request('/unified', {
      method: 'POST',
      body: JSON.stringify({
        message: 'List all projects',
        action: 'get_projects',
        user_id: userId || 'default',
        response_format: 'json'
      })
    })
  }

  async getProjectStats(projectId) {
    return this.request('/unified', {
      method: 'POST',
      body: JSON.stringify({
        message: `Get stats for project ${projectId}`,
        action: 'get_project_stats',
        project_id: projectId,
        response_format: 'json'
      })
    })
  }

  async getProjectTasks(projectId) {
    return this.request('/unified', {
      method: 'POST',
      body: JSON.stringify({
        message: `Get tasks for project ${projectId}`,
        action: 'get_tasks',
        project_id: projectId,
        response_format: 'json'
      })
    })
  }

  async getUserDashboard(userId) {
    return this.request('/unified', {
      method: 'POST',
      body: JSON.stringify({
        message: `Get dashboard for user ${userId}`,
        action: 'get_user_dashboard',
        user_id: userId,
        response_format: 'json'
      })
    })
  }

  // Tasks API - Using Unified Endpoint
  async createTask(taskData) {
    return this.request('/unified', {
      method: 'POST',
      body: JSON.stringify({
        message: taskData.title || taskData.description || 'Create new task',
        action: 'create_task',
        user_id: taskData.user_id || 'default',
        project_id: taskData.project_id,
        task_data: taskData,
        response_format: 'json'
      })
    })
  }

  // Agents API
  async sendAgentMessage(agentType, message, userId = 'default') {
    return this.request(`/agents/${agentType}`, {
      method: 'POST',
      body: JSON.stringify({
        message,
        user_id: userId,
        agent_type: agentType
      })
    })
  }

  async semanticRouting(message, userId = 'default') {
    return this.request('/agents/routing/semantic', {
      method: 'POST',
      body: JSON.stringify({
        message,
        user_id: userId
      })
    })
  }

  async createTasksFromDescription(description) {
    return this.request('/agents/task/create', {
      method: 'POST',
      body: JSON.stringify({ project_description: description })
    })
  }

  async prioritizeTasks(tasks) {
    return this.request('/agents/task/prioritize', {
      method: 'POST',
      body: JSON.stringify({ tasks })
    })
  }

  async createStatusReport(projectData) {
    return this.request('/agents/communication/status-report', {
      method: 'POST',
      body: JSON.stringify(projectData)
    })
  }

  // Memory API
  async searchMemories(query, limit = 5, category = null) {
    return this.request('/memory/search', {
      method: 'POST',
      body: JSON.stringify({ query, limit, category })
    })
  }

  async addMemory(content, category = 'general', tags = []) {
    return this.request('/memory/add', {
      method: 'POST',
      body: JSON.stringify({ content, category, tags })
    })
  }

  async getMemoryStats() {
    return this.request('/memory/stats')
  }

  // Tool Integration API
  async getToolStatus() {
    return this.request('/agents/tools/status')
  }

  async sendSlackUpdate(channel, projectName, updateData) {
    return this.request('/agents/tools/slack/send-update', {
      method: 'POST',
      body: JSON.stringify({
        channel,
        project_name: projectName,
        update_data: updateData
      })
    })
  }

  async createTrelloBoard(projectName) {
    return this.request('/agents/tools/trello/create-board', {
      method: 'POST',
      body: JSON.stringify({ project_name: projectName })
    })
  }

  async createGoogleTracker(projectName) {
    return this.request('/agents/tools/google-docs/create-tracker', {
      method: 'POST',
      body: JSON.stringify({ project_name: projectName })
    })
  }

  // Integrations API
  async getIntegrations() {
    return this.request('/integrations')
  }
}

// Create and export singleton instance
export const apiService = new ApiService()
export default apiService
