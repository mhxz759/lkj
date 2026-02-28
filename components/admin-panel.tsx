"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"
import { LogOut, Plus, Trash2, Copy, Check, RefreshCw } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface AdminKey {
  id: string
  name: string
  createdAt: Date
  expiresAt: Date
  maxLogins: number
}

interface AdminPanelProps {
  username: string
  onLogout: () => void
}

export function AdminPanel({ username, onLogout }: AdminPanelProps) {
  const [keys, setKeys] = useState<AdminKey[]>([])
  const [newKeyName, setNewKeyName] = useState("")
  const [expiryDate, setExpiryDate] = useState("")
  const [expiryTime, setExpiryTime] = useState("00:00")
  const [maxLogins, setMaxLogins] = useState("1")
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const { toast } = useToast()

  useEffect(() => {
    const storedKeys = localStorage.getItem("adminKeys")
    if (storedKeys) {
      setKeys(JSON.parse(storedKeys))
    }
  }, [])

  useEffect(() => {
    localStorage.setItem("adminKeys", JSON.stringify(keys))
  }, [keys])

  const generateKey = () => {
    if (!newKeyName.trim()) {
      toast({
        title: "Erro",
        description: "Digite um nome para a chave",
        variant: "destructive",
      })
      return
    }

    if (!expiryDate) {
      toast({
        title: "Erro",
        description: "Selecione a data de expiração",
        variant: "destructive",
      })
      return
    }

    const expiresAt = new Date(`${expiryDate}T${expiryTime}`)
    const now = new Date()

    if (expiresAt <= now) {
      toast({
        title: "Erro",
        description: "A data de expiração deve ser no futuro",
        variant: "destructive",
      })
      return
    }

    const maxLoginCount = Number.parseInt(maxLogins) || 1
    if (maxLoginCount < 1) {
      toast({
        title: "Erro",
        description: "O limite de logins deve ser no mínimo 1",
        variant: "destructive",
      })
      return
    }

    const newKey: AdminKey = {
      id: Math.random().toString(36).substring(2, 11).toUpperCase(),
      name: newKeyName,
      createdAt: new Date(),
      expiresAt,
      maxLogins: maxLoginCount,
    }

    setKeys([...keys, newKey])
    setNewKeyName("")
    setExpiryDate("")
    setExpiryTime("00:00")
    setMaxLogins("1")

    toast({
      title: "Sucesso",
      description: `Chave "${newKeyName}" criada com sucesso`,
    })
  }

  const deleteKey = (id: string) => {
    localStorage.removeItem(`key_${id}_ip`)
    setKeys(keys.filter((k) => k.id !== id))
    toast({
      title: "Removido",
      description: "Chave removida com sucesso",
    })
  }

  const renewKey = (id: string) => {
    const key = keys.find((k) => k.id === id)
    if (!key) return

    const newExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days from now
    const updatedKeys = keys.map((k) => (k.id === id ? { ...k, expiresAt: newExpiry } : k))
    setKeys(updatedKeys)

    const currentKey = localStorage.getItem("authKey")
    if (currentKey === id) {
      localStorage.setItem("keyExpiry", newExpiry.toISOString())
    }

    toast({
      title: "Renovado",
      description: `Chave renovada por mais 30 dias`,
    })
  }

  const copyKey = (id: string) => {
    navigator.clipboard.writeText(id)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleString("pt-BR")
  }

  const isExpired = (expiresAt: Date) => {
    return new Date() > new Date(expiresAt)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 p-3 sm:p-4 md:p-8">
      <div className="mx-auto max-w-4xl">
        {/* Header */}
        <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-xl border border-border/50 bg-card/30 p-4 sm:p-6 shadow-lg backdrop-blur-sm">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Admin Panel</h1>
            <p className="mt-1 text-sm text-muted-foreground">Logado como: {username}</p>
          </div>
          <Button
            onClick={onLogout}
            variant="outline"
            className="w-full sm:w-auto border-border/50 hover:bg-destructive/10 hover:text-destructive bg-transparent"
          >
            <LogOut className="mr-2 h-4 w-4" />
            Logout
          </Button>
        </div>

        {/* Generate Key Section */}
        <Card className="mb-6 border-border/50 bg-card/30 p-6 shadow-lg backdrop-blur-sm">
          <h2 className="mb-4 text-xl font-semibold text-foreground">Gerar Nova Chave</h2>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-foreground">Nome da Chave</label>
                <Input
                  value={newKeyName}
                  onChange={(e) => setNewKeyName(e.target.value)}
                  placeholder="Ex: Cliente 1"
                  className="border-border/50 bg-background/50"
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-foreground">Data de Expiração</label>
                <Input
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="border-border/50 bg-background/50"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-foreground">Hora de Expiração</label>
                <Input
                  type="time"
                  value={expiryTime}
                  onChange={(e) => setExpiryTime(e.target.value)}
                  className="border-border/50 bg-background/50"
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-foreground">Limite de Logins (IPs)</label>
                <Input
                  type="number"
                  min="1"
                  value={maxLogins}
                  onChange={(e) => setMaxLogins(e.target.value)}
                  placeholder="1"
                  className="border-border/50 bg-background/50"
                />
              </div>
            </div>
            <Button
              onClick={generateKey}
              className="w-full bg-primary px-4 py-2 text-primary-foreground transition-all hover:scale-105 hover:bg-primary/90 hover:shadow-lg hover:shadow-primary/30"
            >
              <Plus className="mr-2 h-4 w-4" />
              Gerar Chave
            </Button>
          </div>
        </Card>

        {/* Keys List */}
        <div>
          <h2 className="mb-4 text-xl font-semibold text-foreground">Chaves Ativas</h2>
          {keys.length === 0 ? (
            <Card className="border-border/50 bg-card/30 p-6 text-center shadow-lg backdrop-blur-sm">
              <p className="text-muted-foreground">Nenhuma chave gerada ainda</p>
            </Card>
          ) : (
            <div className="space-y-3">
              {keys.map((key) => (
                <Card
                  key={key.id}
                  className={`border-border/50 bg-card/30 p-4 shadow-lg backdrop-blur-sm transition-all ${
                    isExpired(key.expiresAt) ? "opacity-50" : ""
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-foreground">{key.name}</h3>
                        {isExpired(key.expiresAt) && (
                          <span className="rounded bg-destructive/20 px-2 py-1 text-xs font-medium text-destructive">
                            EXPIRADO
                          </span>
                        )}
                      </div>
                      <p className="mt-1 font-mono text-sm text-muted-foreground">{key.id}</p>
                      <p className="mt-2 text-xs text-muted-foreground">Criado: {formatDate(key.createdAt)}</p>
                      <p className="text-xs text-muted-foreground">Expira: {formatDate(key.expiresAt)}</p>
                      <p className="text-xs text-muted-foreground">Limite de IPs: {key.maxLogins}</p>
                    </div>
                    <div className="flex gap-2 w-full sm:w-auto flex-wrap">
                      <Button
                        onClick={() => copyKey(key.id)}
                        size="sm"
                        variant="outline"
                        className="flex-1 sm:flex-none border-border/50"
                      >
                        {copiedId === key.id ? (
                          <>
                            <Check className="h-4 w-4" />
                            <span className="ml-2 hidden sm:inline">Copiado</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-4 w-4" />
                            <span className="ml-2 hidden sm:inline">Copiar</span>
                          </>
                        )}
                      </Button>
                      <Button
                        onClick={() => renewKey(key.id)}
                        size="sm"
                        variant="outline"
                        className="flex-1 sm:flex-none border-border/50 hover:bg-primary/10 hover:text-primary"
                      >
                        <RefreshCw className="h-4 w-4" />
                        <span className="ml-2 hidden sm:inline">Renovar</span>
                      </Button>
                      <Button
                        onClick={() => deleteKey(key.id)}
                        size="sm"
                        variant="outline"
                        className="flex-1 sm:flex-none border-border/50 hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                        <span className="ml-2 hidden sm:inline">Remover</span>
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
