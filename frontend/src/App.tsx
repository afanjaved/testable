import { useState } from 'react'

function App() {
  const [count, setCount] = useState(0)

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
      <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full mx-4">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">
            Testable Platform
          </h1>
          <p className="text-gray-600 mb-6">
            AI-Powered Job Assessment System
          </p>
          
          <div className="bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg p-6 mb-6">
            <div className="text-2xl font-bold mb-2">
              Count: {count}
            </div>
            <button 
              onClick={() => setCount(count + 1)}
              className="bg-white text-blue-600 px-6 py-2 rounded-lg font-semibold hover:bg-gray-100 transition-colors"
            >
              Click Me!
            </button>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-green-100 p-4 rounded-lg">
              <div className="text-green-800 font-semibold">Backend</div>
              <div className="text-sm text-green-600">FastAPI + PostgreSQL</div>
            </div>
            <div className="bg-purple-100 p-4 rounded-lg">
              <div className="text-purple-800 font-semibold">AI</div>
              <div className="text-sm text-purple-600">LangChain + Groq</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default App
