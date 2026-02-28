"use client"

import { useState, useEffect } from "react"
import { CardGenerator } from "@/components/card-generator"
import { CardChecker } from "@/components/card-checker"
import { CreditCard, X, AlertTriangle, LogOut, Clock } from "lucide-react"
import { Button } from "@/components/ui/button"

export default function Home() {
  const [showGenerator, setShowGenerator] = useState(false)
  const [generatedCards, setGeneratedCards] = useState<string[]>([])
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)
  const [timeRemaining, setTimeRemaining] = useState<number>(0)
  const [showExpiryModal, setShowExpiryModal] = useState(false)
  const [authKey, setAuthKey] = useState<string>("")
  const [userIp, setUserIp] = useState<string>("")

  useEffect(() => {
    const fetchIp = async () => {
      try {
        const response = await fetch("https://api.ipify.org?format=json")
        const data = await response.json()
        setUserIp(data.ip)
      } catch (error) {
        console.log("[v0] Failed to fetch IP, using random", error)
        setUserIp(Math.random().toString(36).substring(7))
      }
    }
    fetchIp()
  }, [])

  useEffect(() => {
    const checkAuth = () => {
      const storedKey = localStorage.getItem("authKey")
      const storedExpiry = localStorage.getItem("keyExpiry")
      const storedIp = localStorage.getItem("keyIp")
      const validKeys = JSON.parse(localStorage.getItem("adminKeys") || "[]")

      if (storedKey && storedExpiry) {
        const keyExists = validKeys.some((k: any) => k.id === storedKey)
        if (!keyExists) {
          localStorage.removeItem("authKey")
          localStorage.removeItem("keyExpiry")
          localStorage.removeItem("keyIp")
          setAuthError("Chave inválida. Solicite uma chave válida ao administrador.")
          setIsAuthenticated(false)
          return
        }

        const expiryDate = new Date(storedExpiry)
        const now = new Date()
        const timeDiff = expiryDate.getTime() - now.getTime()

        if (storedIp && storedIp !== userIp) {
          setAuthError("Esta chave já está sendo usada em outro dispositivo/IP. Apenas um login por chave é permitido.")
          setIsAuthenticated(false)
          setShowExpiryModal(true)
          return
        }

        if (timeDiff <= 0) {
          setShowExpiryModal(true)
          setAuthError("Sua chave de acesso expirou. Solicite uma renovação ao administrador.")
          setIsAuthenticated(false)
        } else {
          setTimeRemaining(timeDiff)
          setIsAuthenticated(true)
          setAuthError(null)
          setAuthKey(storedKey)
        }
      }
    }

    checkAuth()
    const interval = setInterval(checkAuth, 1000)
    return () => clearInterval(interval)
  }, [userIp])

  const formatTime = (ms: number) => {
    const days = Math.floor(ms / (1000 * 60 * 60 * 24))
    const hours = Math.floor((ms % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
    const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60))
    const seconds = Math.floor((ms % (1000 * 60)) / 1000)

    if (days > 0) return `${days}d ${hours}h ${minutes}m`
    if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`
    return `${minutes}m ${seconds}s`
  }

  const handleLogout = () => {
    localStorage.removeItem("authKey")
    localStorage.removeItem("keyExpiry")
    localStorage.removeItem("keyIp")
    setIsAuthenticated(false)
    setAuthKey("")
    setTimeRemaining(0)
  }

  if (showExpiryModal) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-primary/5 p-4">
        <div className="max-w-md rounded-xl border-2 border-destructive bg-card p-6 shadow-2xl text-center">
          <AlertTriangle className="mx-auto mb-4 h-16 w-16 text-destructive animate-pulse" />
          <h2 className="mb-2 text-2xl font-bold text-foreground">Acesso Bloqueado</h2>
          <p className="text-muted-foreground mb-6">{authError}</p>
          <div className="rounded-lg bg-muted/50 p-4 text-sm text-muted-foreground">
            Entre em contato com o administrador para renovar seu acesso.
          </div>
        </div>
      </main>
    )
  }

  if (!isAuthenticated) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-primary/5 p-4">
        <div className="max-w-md rounded-xl border border-border/50 bg-card/50 p-6 shadow-lg backdrop-blur-sm">
          <h2 className="mb-4 text-center text-xl font-bold text-foreground">Digite Sua Chave</h2>
          <input
            type="text"
            placeholder="Cole a chave aqui"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                const key = (e.target as HTMLInputElement).value
                const validKeys = JSON.parse(localStorage.getItem("adminKeys") || "[]")
                const keyData = validKeys.find((k: any) => k.id === key)

                if (!keyData) {
                  setAuthError("Chave inválida. Solicite uma chave válida ao administrador.")
                  return
                }

                const expiryDate = new Date(keyData.expiresAt)
                if (new Date() > expiryDate) {
                  setAuthError("Esta chave já expirou. Solicite uma nova ao administrador.")
                  return
                }

                const storedIp = localStorage.getItem(`key_${key}_ip`)
                if (storedIp && storedIp !== userIp) {
                  setAuthError("Esta chave já está sendo usada em outro dispositivo/IP.")
                  setShowExpiryModal(true)
                  return
                }

                localStorage.setItem("authKey", key)
                localStorage.setItem("keyExpiry", keyData.expiresAt)
                localStorage.setItem("keyIp", userIp)
                localStorage.setItem(`key_${key}_ip`, userIp)
                setIsAuthenticated(true)
              }
            }}
            className="mb-4 w-full rounded-lg border border-border/50 bg-background/50 px-4 py-2 text-foreground placeholder-muted-foreground"
          />
          <p className="text-center text-xs text-muted-foreground">Pressione Enter para validar</p>
          {authError && !showExpiryModal && (
            <div className="mt-4 rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
              {authError}
            </div>
          )}
        </div>
      </main>
    )
  }

  const handleGenerate = (cards: string[]) => {
    setGeneratedCards(cards)
    setShowGenerator(false)
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 p-3 sm:p-4 md:p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-xl border border-border/50 bg-card/30 p-4 sm:p-6 shadow-lg backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-primary/10 p-2">
              <CreditCard className="h-6 w-6 sm:h-8 sm:w-8 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Card Checker</h1>
              <div className="flex items-center gap-2 mt-1">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">
                  Expira em:{" "}
                  <span className="font-mono font-semibold text-foreground">{formatTime(timeRemaining)}</span>
                </span>
              </div>
            </div>
          </div>
          <div className="flex gap-2 w-full sm:w-auto">
            <Button
              onClick={() => setShowGenerator(true)}
              className="flex-1 sm:flex-none bg-primary px-6 py-3 text-primary-foreground shadow-lg transition-all hover:scale-105 hover:bg-primary/90 hover:shadow-primary/30"
            >
              Generate Cards
            </Button>
            <Button
              onClick={handleLogout}
              variant="outline"
              className="border-border/50 hover:bg-destructive/10 hover:text-destructive bg-transparent"
            >
              <LogOut className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">Sair</span>
            </Button>
          </div>
        </div>

        <CardChecker generatedCards={generatedCards} />
      </div>

      {showGenerator && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-2xl my-auto">
            <button
              onClick={() => setShowGenerator(false)}
              className="absolute -right-2 -top-2 sm:-right-4 sm:-top-4 z-10 rounded-full bg-card p-2 text-foreground shadow-lg transition-all hover:scale-110 hover:bg-primary hover:text-primary-foreground"
            >
              <X className="h-5 w-5 sm:h-6 sm:w-6" />
            </button>
            <CardGenerator onGenerate={handleGenerate} />
          </div>
        </div>
      )}
    </main>
  )
}
