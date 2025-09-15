# Tara AI Project Manager - Frontend

A streamlined, chat-focused frontend for the Tara AI Project Manager built with React, Vite, and Tailwind CSS.

## 🚀 Features

- **AI-Powered Chat Interface** - Single, full-screen chat experience with Tara AI
- **Intelligent Workflows** - 5 different AI workflow modes (Smart Routing, Parallel Analysis, Quality Loop, Deep Research, Project Execution)
- **Tool Integrations** - Direct integration with Slack, Trello, and Google Docs
- **Real-time Communication** - WebSocket integration for live updates
- **Quick Actions** - One-click project management tasks
- **Voice Input** - Hands-free interaction with voice commands
- **Modern UI** - Clean, responsive design with smooth animations

## 🛠️ Tech Stack

- **React 18** - Modern React with hooks
- **Vite** - Fast build tool and dev server
- **Tailwind CSS** - Utility-first CSS framework
- **Framer Motion** - Smooth animations and transitions
- **React Query** - Server state management
- **Socket.IO Client** - Real-time communication
- **Lucide React** - Beautiful icons

## 📁 Project Structure

```
frontend/
├── src/
│   ├── pages/
│   │   └── Chat.jsx        # Main AI chat interface (full-screen)
│   ├── services/           # API and external services
│   │   ├── api.js         # Backend API client
│   │   └── websocket.js   # Real-time communication
│   ├── App.jsx            # Main app component (Chat only)
│   ├── main.jsx           # App entry point
│   └── index.css          # Global styles
├── index.html             # HTML template
├── package.json           # Dependencies
├── tailwind.config.js     # Tailwind configuration
├── vite.config.js         # Vite configuration
└── postcss.config.js      # PostCSS configuration
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start development server:**
   ```bash
   npm run dev
   ```

3. **Open in browser:**
   ```
   http://localhost:3000
   ```

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## 💬 Chat Interface Features

### Workflow Selection
- **Smart Routing** - Intelligent semantic analysis
- **Parallel Analysis** - Multi-agent comprehensive analysis
- **Quality Loop** - Iterative quality enhancement
- **Deep Research** - Modular research pipeline
- **Project Execution** - Conditional project workflows

### Tool Integrations
- **Slack** - Send project updates and team notifications
- **Trello** - Create project boards and manage tasks
- **Google Docs** - Create project trackers and status reports

### Quick Actions
- Create Project
- Add Task
- Generate Report
- AI Analysis
- Sync Team
- Schedule Meeting

## 🎨 Design System

### Colors
- **Primary:** Tara brand gradient (Indigo to Purple)
- **Background:** Clean white with subtle gradients
- **Accessibility:** WCAG compliant color contrast

### Components
- **Full-Screen Chat** - Immersive conversation experience
- **Responsive** - Mobile-first approach
- **Accessible** - Screen reader friendly
- **Animated** - Smooth transitions with Framer Motion
- **Modern UI** - Clean, minimalist design

## 🔌 API Integration

The frontend connects to the Tara backend API:

- **Base URL:** `http://localhost:8000/api`
- **WebSocket:** `ws://localhost:8000/socket.io`
- **Tool APIs:** Direct integration with Slack, Trello, Google Docs
- **Real-time:** Socket.IO for live updates

## 📱 Responsive Design

- **Mobile:** 320px - 768px
- **Tablet:** 768px - 1024px  
- **Desktop:** 1024px+

## 🚀 Deployment

### Production Build

```bash
npm run build
```

### Environment Variables

Create `.env.local` for local development:

```env
VITE_API_URL=http://localhost:8000/api
VITE_WS_URL=ws://localhost:8000/socket.io
```

## 🎯 Usage

1. **Start a Conversation** - Type naturally to interact with Tara AI
2. **Select Workflow** - Choose the appropriate AI workflow for your task
3. **Enable Tools** - Connect Slack, Trello, or Google Docs for seamless integration
4. **Use Quick Actions** - Click predefined actions for common tasks
5. **Voice Input** - Use voice commands for hands-free interaction

## 🤝 Contributing

1. Follow the existing code style
2. Use meaningful commit messages
3. Test your changes thoroughly
4. Update documentation as needed

## 📄 License

This project is part of the Tara AI Project Manager system.

---

**Built with ❤️ for autonomous project management through conversation**