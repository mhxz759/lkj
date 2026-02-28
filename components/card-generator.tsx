"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { CreditCard } from "lucide-react"
import { generateCards } from "@/lib/card-utils"

interface CardGeneratorProps {
  onGenerate: (cards: string[]) => void
}

export function CardGenerator({ onGenerate }: CardGeneratorProps) {
  const [bin, setBin] = useState("")
  const [month, setMonth] = useState("Random")
  const [year, setYear] = useState("Random")
  const [cvv, setCvv] = useState("")
  const [quantity, setQuantity] = useState("10")

  const handleGenerate = () => {
    const cards = generateCards({
      bin,
      month: month === "Random" ? null : month,
      year: year === "Random" ? null : year,
      cvv: cvv || null,
      quantity: Number.parseInt(quantity) || 10,
    })

    onGenerate(cards)
  }

  return (
    <div className="rounded-xl border border-border/50 bg-card/80 p-5 sm:p-8 shadow-2xl backdrop-blur-sm">
      <div className="mb-5 sm:mb-6 flex items-center gap-3">
        <div className="rounded-lg bg-primary/10 p-2">
          <CreditCard className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
        </div>
        <h2 className="text-xl sm:text-2xl font-bold text-card-foreground">Card Generator</h2>
      </div>

      <div className="space-y-4 sm:space-y-5">
        <div>
          <Label htmlFor="bin" className="mb-2 block text-sm font-medium text-card-foreground">
            BIN
          </Label>
          <Input
            id="bin"
            value={bin}
            onChange={(e) => setBin(e.target.value)}
            placeholder="456438"
            className="border-border/50 bg-background/50 text-foreground focus:ring-2 focus:ring-primary/50 h-11 sm:h-10"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <div>
            <Label htmlFor="month" className="mb-2 block text-sm font-medium text-card-foreground">
              Month
            </Label>
            <Input
              id="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              placeholder="Random"
              className="border-border/50 bg-background/50 text-foreground focus:ring-2 focus:ring-primary/50 h-11 sm:h-10"
            />
          </div>

          <div>
            <Label htmlFor="year" className="mb-2 block text-sm font-medium text-card-foreground">
              Year
            </Label>
            <Input
              id="year"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              placeholder="Random"
              className="border-border/50 bg-background/50 text-foreground focus:ring-2 focus:ring-primary/50 h-11 sm:h-10"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <div>
            <Label htmlFor="cvv" className="mb-2 block text-sm font-medium text-card-foreground">
              CVV
            </Label>
            <Input
              id="cvv"
              value={cvv}
              onChange={(e) => setCvv(e.target.value)}
              placeholder="Random"
              className="border-border/50 bg-background/50 text-foreground placeholder:text-xs focus:ring-2 focus:ring-primary/50 h-11 sm:h-10"
            />
          </div>

          <div>
            <Label htmlFor="quantity" className="mb-2 block text-sm font-medium text-card-foreground">
              Quantity
            </Label>
            <Input
              id="quantity"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="10"
              type="number"
              className="border-border/50 bg-background/50 text-foreground focus:ring-2 focus:ring-primary/50 h-11 sm:h-10"
            />
          </div>
        </div>

        <Button
          onClick={handleGenerate}
          className="w-full bg-primary py-5 sm:py-6 text-sm sm:text-base font-semibold text-primary-foreground shadow-lg transition-all hover:scale-[1.02] hover:bg-primary/90 hover:shadow-primary/30 active:scale-95"
        >
          GENERATE CARDS
        </Button>
      </div>
    </div>
  )
}
