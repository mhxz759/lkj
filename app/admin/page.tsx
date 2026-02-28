"use client"

import { useState } from "react"
import { LoginForm } from "@/components/login-form"
import { AdminPanel } from "@/components/admin-panel"

export default function AdminPage() {
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [username, setUsername] = useState("")

  const handleLogin = (user: string) => {
    setUsername(user)
    setIsLoggedIn(true)
  }

  const handleLogout = () => {
    setIsLoggedIn(false)
    setUsername("")
  }

  return isLoggedIn ? <AdminPanel username={username} onLogout={handleLogout} /> : <LoginForm onLogin={handleLogin} />
}
