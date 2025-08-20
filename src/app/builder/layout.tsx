import { type ReactNode } from 'react'

interface BuilderLayoutProps {
  children: ReactNode
}

export default function BuilderLayout({ children }: BuilderLayoutProps) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-indigo-50 to-blue-50">
      {/* Main Content */}
      <main className="relative">
        {children}
      </main>
    </div>
  )
} 