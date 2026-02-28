"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Play, Pause, Trash2, Copy, Globe, ChevronDown, ChevronUp } from "lucide-react"
import { Card } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"

interface CardCheckerProps {
  generatedCards: string[]
}

interface CheckedCard {
  card: string
  status: "Live" | "Die"
  message: string
  responseTime: number
}

type FilterTab = "all" | "Live" | "Die"

export function CardChecker({ generatedCards }: CardCheckerProps) {
  const [cards, setCards] = useState("")
  const [checking, setChecking] = useState(false)
  const [paused, setPaused] = useState(false)
  const pausedRef = useRef(false)
  const cancelledRef = useRef(false)
  const [results, setResults] = useState<CheckedCard[]>([])
  const [activeFilter, setActiveFilter] = useState<FilterTab>("all")
  const [domainUrl, setDomainUrl] = useState("https://v0-simulacao-api-pay-pal.vercel.app/api/check")
  const [showDomainConfig, setShowDomainConfig] = useState(false)
  const [currentCardIndex, setCurrentCardIndex] = useState(0)
  const [totalCards, setTotalCards] = useState(0)
  const { toast } = useToast()

  useEffect(() => {
    if (generatedCards.length > 0) {
      const newCards = generatedCards.join("\n")
      setCards((prev) => (prev ? prev + "\n" + newCards : newCards))
    }
  }, [generatedCards])

  const checkSingleCard = async (cardData: string): Promise<CheckedCard> => {
    const trimmed = cardData.trim()
    const startTime = Date.now()

    try {
      const separator = domainUrl.includes("?") ? "&" : "?"
      const url = `${domainUrl}${separator}cc=${encodeURIComponent(trimmed)}`
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 15000)

      const response = await fetch(url, {
        method: "GET",
        signal: controller.signal,
        headers: { "Accept": "application/json" },
      })
      clearTimeout(timeoutId)

      const data = await response.json()
      const elapsed = Date.now() - startTime

      return {
        card: data.card || trimmed,
        status: data.status === "Live" ? "Live" : "Die",
        message: data.message || `${data.status === "Live" ? "\u2705 APROVADA" : "\u274C REPROVADA"} \u27A4 ${trimmed} \u27A4 Retorno: ${data.retorno || "Unknown"}`,
        responseTime: elapsed,
      }
    } catch {
      const elapsed = Date.now() - startTime

      try {
        const localUrl = `/api/check?cc=${encodeURIComponent(trimmed)}`
        const localRes = await fetch(localUrl)
        const localData = await localRes.json()
        const totalElapsed = Date.now() - startTime

        return {
          card: localData.card || trimmed,
          status: localData.status === "Live" ? "Live" : "Die",
          message: localData.message || `${localData.status === "Live" ? "\u2705 APROVADA" : "\u274C REPROVADA"} \u27A4 ${trimmed} \u27A4 Retorno: ${localData.retorno || "Unknown"}`,
          responseTime: totalElapsed,
        }
      } catch {
        return {
          card: trimmed,
          status: "Die",
          message: `\u274C REPROVADA \u27A4 ${trimmed} \u27A4 Retorno: Gateway Timeout`,
          responseTime: elapsed,
        }
      }
    }
  }

  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

  const checkCards = async () => {
    const cardList = cards.split("\n").filter((c) => c.trim())
    if (cardList.length === 0) {
      toast({ title: "Nenhum card", description: "Cole cards no campo acima", variant: "destructive" })
      return
    }

    if (!domainUrl) {
      toast({ title: "Dominio nao configurado", description: "Configure a URL do gateway", variant: "destructive" })
      return
    }

    setChecking(true)
    setPaused(false)
    pausedRef.current = false
    cancelledRef.current = false
    setResults([])
    setCurrentCardIndex(0)
    setTotalCards(cardList.length)

    for (let i = 0; i < cardList.length; i++) {
      if (cancelledRef.current) break
      if (pausedRef.current) {
        while (pausedRef.current && !cancelledRef.current) {
          await sleep(200)
        }
        if (cancelledRef.current) break
      }

      setCurrentCardIndex(i + 1)

      const result = await checkSingleCard(cardList[i])

      const elapsed = result.responseTime
      if (elapsed < 5000) {
        await sleep(5000 - elapsed)
      }

      if (cancelledRef.current) break

      setResults((prev) => [...prev, result])
    }

    setChecking(false)
    setPaused(false)
    pausedRef.current = false
  }

  const pauseChecking = () => {
    if (paused) {
      setPaused(false)
      pausedRef.current = false
      toast({ title: "Retomado", description: "Verificacao retomada" })
    } else {
      setPaused(true)
      pausedRef.current = true
      toast({ title: "Pausado", description: "Verificacao pausada" })
    }
  }

  const clearResults = () => {
    cancelledRef.current = true
    setChecking(false)
    setPaused(false)
    pausedRef.current = false
    setResults([])
    setCards("")
    setActiveFilter("all")
    setCurrentCardIndex(0)
    setTotalCards(0)
    toast({ title: "Limpo", description: "Resultados removidos" })
  }

  const copyResults = (type: "Live" | "Die") => {
    const filtered = results.filter((r) => r.status === type).map((r) => r.message).join("\n")
    if (filtered) {
      navigator.clipboard.writeText(filtered)
      toast({ title: "Copiado!", description: `${results.filter((r) => r.status === type).length} cards ${type} copiados` })
    } else {
      toast({ title: `Nenhum card ${type}`, description: `Nao ha cards ${type} para copiar`, variant: "destructive" })
    }
  }

  const liveCount = results.filter((r) => r.status === "Live").length
  const dieCount = results.filter((r) => r.status === "Die").length

  const filteredResults = activeFilter === "all" ? results : results.filter((r) => r.status === activeFilter)

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Domain Config */}
      <Card className="border-border/50 bg-card/50 p-4 shadow-lg backdrop-blur-sm">
        <button
          onClick={() => setShowDomainConfig(!showDomainConfig)}
          className="flex w-full items-center justify-between text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-primary" />
            <span>API Gateway</span>
            <span className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-mono text-primary truncate max-w-[200px] sm:max-w-none">{domainUrl}</span>
          </div>
          {showDomainConfig ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        {showDomainConfig && (
          <div className="mt-4 space-y-3">
            <label className="block text-xs text-muted-foreground">URL do gateway:</label>
            <input
              type="text"
              value={domainUrl}
              onChange={(e) => setDomainUrl(e.target.value)}
              placeholder="https://seudominio.com/api/check"
              className="w-full rounded-lg border border-border/50 bg-background/50 px-4 py-2.5 font-mono text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
            <p className="text-[10px] text-muted-foreground leading-relaxed">
              Configure o endpoint do gateway. O card sera enviado como parametro: <code className="bg-muted/50 px-1 rounded">?cc=numero|mes|ano|cvv</code>
            </p>
            <p className="text-[10px] text-muted-foreground leading-relaxed">
              Resposta esperada em JSON: <code className="bg-muted/50 px-1 rounded">{'{"status":"Live"|"Die","card":"...","retorno":"...","message":"..."}'}</code>
            </p>
          </div>
        )}
      </Card>

      {/* Card Input */}
      <Card className="border-border/50 bg-card/50 p-4 sm:p-6 shadow-lg backdrop-blur-sm">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-xs text-muted-foreground font-mono">
            Formato: numero|mes|ano|cvv
          </span>
          {checking && (
            <span className="text-xs font-mono text-primary animate-pulse">
              Verificando {currentCardIndex}/{totalCards}
            </span>
          )}
        </div>

        <textarea
          value={cards}
          onChange={(e) => setCards(e.target.value)}
          placeholder={"4220619673607449|01|2032|475\n4220619673604016|11|2026|561\n4220619673602366|06|2033|269"}
          className="mb-4 sm:mb-6 min-h-[120px] sm:min-h-[140px] w-full rounded-lg border border-border/50 bg-background/50 p-3 sm:p-4 font-mono text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 resize-y"
        />

        <div className="flex items-center justify-center gap-3 sm:gap-5 flex-wrap">
          <Button
            onClick={checkCards}
            disabled={checking && !paused}
            className="flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-full bg-primary p-0 text-primary-foreground shadow-lg transition-all hover:scale-105 hover:bg-primary/90 hover:shadow-primary/30 disabled:opacity-50 active:scale-95"
            title="Iniciar"
          >
            <Play className="h-5 w-5 sm:h-6 sm:w-6" fill="currentColor" />
          </Button>

          <Button
            onClick={pauseChecking}
            disabled={!checking}
            variant="outline"
            className={`flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full p-0 transition-all disabled:opacity-30 active:scale-95 ${
              paused
                ? "border-yellow-500 text-yellow-500 bg-yellow-500/10 hover:bg-yellow-500/20"
                : "border-primary/50 text-primary hover:bg-primary/10 bg-transparent"
            }`}
            title={paused ? "Retomar" : "Pausar"}
          >
            <Pause className="h-4 w-4 sm:h-5 sm:w-5" />
          </Button>

          <Button
            onClick={clearResults}
            variant="outline"
            className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full border-destructive/50 p-0 text-destructive hover:bg-destructive/10 bg-transparent active:scale-95"
            title="Limpar"
          >
            <Trash2 className="h-4 w-4 sm:h-5 sm:w-5" />
          </Button>

          <Button
            onClick={() => copyResults("Live")}
            disabled={liveCount === 0}
            variant="outline"
            className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full border-primary/50 p-0 text-primary hover:bg-primary/10 disabled:opacity-30 bg-transparent active:scale-95"
            title="Copiar Lives"
          >
            <Copy className="h-4 w-4 sm:h-5 sm:w-5" />
          </Button>
        </div>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <button
          onClick={() => setActiveFilter(activeFilter === "Live" ? "all" : "Live")}
          className={`group rounded-lg border-2 p-5 sm:p-6 text-center transition-all hover:scale-105 hover:shadow-lg active:scale-95 ${
            activeFilter === "Live"
              ? "border-primary bg-primary/10 shadow-lg shadow-primary/20"
              : "border-primary/30 bg-card/50 hover:border-primary/50"
          }`}
        >
          <div className="mb-1 sm:mb-2 text-xl sm:text-2xl font-bold text-primary">Live</div>
          <div className="text-4xl sm:text-5xl font-bold text-card-foreground">{liveCount}</div>
        </button>

        <button
          onClick={() => setActiveFilter(activeFilter === "Die" ? "all" : "Die")}
          className={`group rounded-lg border-2 p-5 sm:p-6 text-center transition-all hover:scale-105 hover:shadow-lg active:scale-95 ${
            activeFilter === "Die"
              ? "border-destructive bg-destructive/10 shadow-lg shadow-destructive/20"
              : "border-destructive/30 bg-card/50 hover:border-destructive/50"
          }`}
        >
          <div className="mb-1 sm:mb-2 text-xl sm:text-2xl font-bold text-destructive">Die</div>
          <div className="text-4xl sm:text-5xl font-bold text-card-foreground">{dieCount}</div>
        </button>
      </div>

      {/* Progress bar */}
      {checking && totalCards > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="font-mono">Progresso</span>
            <span className="font-mono">{Math.round((currentCardIndex / totalCards) * 100)}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted/50">
            <div
              className="h-full rounded-full bg-primary transition-all duration-500"
              style={{ width: `${(currentCardIndex / totalCards) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Results */}
      {filteredResults.length > 0 && (
        <Card className="border-border/50 bg-card/50 p-4 sm:p-6 shadow-lg backdrop-blur-sm">
          <div className="mb-3 sm:mb-4 flex items-center justify-between">
            <h3 className="text-lg sm:text-xl font-bold text-card-foreground">
              {activeFilter === "all" ? "Resultados" : `Cards ${activeFilter}`} ({filteredResults.length})
            </h3>
            {activeFilter !== "all" && (
              <Button
                onClick={() => setActiveFilter("all")}
                variant="ghost"
                size="sm"
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Ver todos
              </Button>
            )}
          </div>

          <div className="space-y-1.5 sm:space-y-2 max-h-[500px] overflow-y-auto pr-1">
            {filteredResults.map((result, index) => (
              <div
                key={index}
                className={`rounded-lg border p-3 sm:p-3.5 font-mono text-xs sm:text-sm leading-relaxed transition-all ${
                  result.status === "Live"
                    ? "border-primary/40 bg-primary/5 text-primary"
                    : "border-destructive/30 bg-destructive/5 text-destructive-foreground"
                }`}
              >
                <span className={result.status === "Live" ? "text-primary" : "text-destructive"}>
                  {result.message}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Checking indicator */}
      {checking && results.length === 0 && (
        <div className="flex justify-center py-6">
          <div className="animate-pulse text-center text-primary">
            <div className="mb-2 text-base sm:text-lg font-semibold">Conectando ao gateway...</div>
            <div className="text-xs sm:text-sm text-muted-foreground">Aguarde enquanto os cards sao processados</div>
          </div>
        </div>
      )}
    </div>
  )
}
