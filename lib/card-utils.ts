function luhnCheck(cardNumber: string): boolean {
  let sum = 0
  let isEven = false

  for (let i = cardNumber.length - 1; i >= 0; i--) {
    let digit = Number.parseInt(cardNumber[i])

    if (isEven) {
      digit *= 2
      if (digit > 9) {
        digit -= 9
      }
    }

    sum += digit
    isEven = !isEven
  }

  return sum % 10 === 0
}

function generateCardNumber(bin: string): string {
  let cardNumber = bin
  while (cardNumber.length < 15) {
    cardNumber += Math.floor(Math.random() * 10).toString()
  }

  let sum = 0
  for (let i = 0; i < 15; i++) {
    let digit = Number.parseInt(cardNumber[i])
    if (i % 2 === 0) {
      digit *= 2
      if (digit > 9) {
        digit -= 9
      }
    }
    sum += digit
  }

  const checkDigit = (10 - (sum % 10)) % 10
  return cardNumber + checkDigit
}

function getCardNetworkReturns(bin: string): { network: string; returns: string[]; bank: string } {
  const binStart = bin.substring(0, 2)
  const binStart1 = bin.substring(0, 1)

  const bankDatabase: { [key: string]: { network: string; returns: string[] } } = {
    "001": { network: "VISA", returns: ["N7"] },
    "237": { network: "VISA", returns: ["N7"] },
    "001-MASTER": { network: "MASTER", returns: ["12"] },
    "237-MASTER": { network: "MASTER", returns: ["12"] },
    "001-ELO": { network: "ELO", returns: ["63"] },
    "237-ELO": { network: "ELO", returns: ["63"] },

    "070": { network: "VISA", returns: ["N7"] },

    "062": { network: "VISA", returns: ["N7"] },
    "062-MASTER": { network: "MASTER", returns: ["12", "83"] },

    "104": { network: "VISA", returns: ["N7"] },
    "104-ELO": { network: "ELO", returns: ["63"] },

    "096": { network: "ELO", returns: ["63"] },

    "075": { network: "VISA", returns: ["N7"] },
    "075-MASTER": { network: "MASTER", returns: ["83"] },
    "075-ELO": { network: "ELO", returns: ["63"] },

    "748": { network: "VISA", returns: ["N7"] },
    "748-MASTER": { network: "MASTER", returns: ["83"] },

    "033": { network: "VISA", returns: ["N7"] },
    "033-MASTER": { network: "MASTER", returns: ["12", "83"] },

    "070-VISA-07": { network: "VISA", returns: ["07", "N7"] },
    "070-MASTER": { network: "MASTER", returns: ["12", "83"] },

    "047-VISA-N7": { network: "VISA", returns: ["N7", "54"] },
    "047-MASTER": { network: "MASTER", returns: ["12"] },
    "047-ELO": { network: "ELO", returns: ["54"] },

    "341-MASTER": { network: "MASTER", returns: ["88", "70"] },
    "341-VISA": { network: "VISA", returns: ["82", "N7"] },
    "341-ELECTRON": { network: "MASTER", returns: ["82", "70"] },
    "341-BUSINESS": { network: "MASTER", returns: ["12", "83"] },
    "341-HIPERCARD": { network: "HIPERCARD", returns: ["70"] },

    "041-MASTER": { network: "MASTER", returns: ["82"] },
    "041-VISA": { network: "VISA", returns: ["N7"] },

    "756-VISA": { network: "VISA", returns: ["82", "N7"] },

    "033-ROYAL-VISA": { network: "VISA", returns: ["N7", "82"] },
    "033-ROYAL-MASTER": { network: "MASTER", returns: ["54"] },

    "300": { network: "AMEX", returns: ["FA", "BV", "100", "A6"] },
  }

  if (binStart1 === "4") {
    return { network: "VISA", returns: ["N7"], bank: "VISA" }
  } else if (binStart === "51" || binStart === "55") {
    return { network: "MASTER", returns: ["83", "12"], bank: "MASTER" }
  } else if (binStart === "63") {
    return { network: "ELO", returns: ["63"], bank: "ELO" }
  } else if (binStart1 === "3") {
    return { network: "AMEX", returns: ["FA", "BV", "100", "A6"], bank: "AMEX" }
  }

  return { network: "UNKNOWN", returns: [], bank: "UNKNOWN" }
}

interface GenerateCardsOptions {
  bin: string
  month: string | null
  year: string | null
  cvv: string | null
  quantity: number
}

export function generateCards(options: GenerateCardsOptions): string[] {
  const cards: string[] = []
  const currentYear = new Date().getFullYear()

  for (let i = 0; i < options.quantity; i++) {
    const cardNumber = generateCardNumber(options.bin)

    const month = options.month || String(Math.floor(Math.random() * 12) + 1).padStart(2, "0")

    const year = options.year || String(currentYear + Math.floor(Math.random() * 8))

    const cvv = options.cvv || String(Math.floor(Math.random() * 900) + 100)

    cards.push(`${cardNumber}|${month}|${year}|${cvv}`)
  }

  return cards
}

export { getCardNetworkReturns }
