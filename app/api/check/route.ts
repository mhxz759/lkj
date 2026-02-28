import { NextRequest, NextResponse } from "next/server"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept",
}

export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders })
}

function jsonResponse(data: Record<string, unknown>, status = 200) {
  return NextResponse.json(data, { status, headers: corsHeaders })
}

function luhnValidate(cardNumber: string): boolean {
  const digits = cardNumber.replace(/\D/g, "")
  if (digits.length < 13 || digits.length > 19) return false
  let sum = 0
  let isEven = false
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = parseInt(digits[i], 10)
    if (isEven) {
      digit *= 2
      if (digit > 9) digit -= 9
    }
    sum += digit
    isEven = !isEven
  }
  return sum % 10 === 0
}

function detectCardInfo(bin: string) {
  const b2 = bin.substring(0, 2)
  const b4 = bin.substring(0, 4)
  const b6 = bin.substring(0, 6)

  const brBanks: { prefix: string; bank: string }[] = [
    { prefix: "422061", bank: "Banco do Brasil" },
    { prefix: "402571", bank: "Banco do Brasil" },
    { prefix: "517652", bank: "Itau Unibanco" },
    { prefix: "532680", bank: "Bradesco" },
    { prefix: "545301", bank: "Nubank" },
    { prefix: "535522", bank: "Nubank" },
    { prefix: "516292", bank: "Santander" },
    { prefix: "541562", bank: "Caixa Economica" },
    { prefix: "504175", bank: "Banco Pan" },
    { prefix: "636368", bank: "Banco Inter" },
    { prefix: "650485", bank: "Banco Original" },
  ]

  const matchedBank = brBanks.find(
    (b) => b6.startsWith(b.prefix) || b.prefix.startsWith(b6.substring(0, b.prefix.length))
  )

  let brand = "VISA"
  if (b2 === "51" || b2 === "52" || b2 === "53" || b2 === "54" || b2 === "55") brand = "MASTERCARD"
  else if (b2 === "34" || b2 === "37") brand = "AMEX"
  else if (b2 === "63" || b2 === "50") brand = "ELO"
  else if (b4 === "6011" || b2 === "65") brand = "DISCOVER"
  else if (bin.startsWith("4")) brand = "VISA"

  if (matchedBank) {
    return { brand, bank: matchedBank.bank, country: "BR", country_name: "Brazil", emoji: "\u{1F1E7}\u{1F1F7}", type: "CREDIT" }
  }

  const intBanks: { prefix: string; bank: string; country: string; country_name: string; emoji: string }[] = [
    { prefix: "4000", bank: "Chase Bank", country: "US", country_name: "United States", emoji: "\u{1F1FA}\u{1F1F8}" },
    { prefix: "4111", bank: "Wells Fargo", country: "US", country_name: "United States", emoji: "\u{1F1FA}\u{1F1F8}" },
    { prefix: "4242", bank: "Stripe Test", country: "US", country_name: "United States", emoji: "\u{1F1FA}\u{1F1F8}" },
    { prefix: "5100", bank: "Capital One", country: "US", country_name: "United States", emoji: "\u{1F1FA}\u{1F1F8}" },
    { prefix: "4532", bank: "BBVA", country: "MX", country_name: "Mexico", emoji: "\u{1F1F2}\u{1F1FD}" },
    { prefix: "4922", bank: "Barclays", country: "GB", country_name: "United Kingdom", emoji: "\u{1F1EC}\u{1F1E7}" },
  ]

  const matchedInt = intBanks.find((b) => b4.startsWith(b.prefix) || b.prefix.startsWith(b4))
  if (matchedInt) {
    return { brand, bank: matchedInt.bank, country: matchedInt.country, country_name: matchedInt.country_name, emoji: matchedInt.emoji, type: "CREDIT" }
  }

  if (bin.startsWith("4")) {
    return { brand: "VISA", bank: "Banco do Brasil", country: "BR", country_name: "Brazil", emoji: "\u{1F1E7}\u{1F1F7}", type: "CREDIT" }
  }
  return { brand, bank: "Unknown Bank", country: "XX", country_name: "Unknown", emoji: "\u{1F3E6}", type: "CREDIT" }
}

function getRandomDieReason(): string {
  const weighted = [
    ...Array(4).fill("Insufficient Funds"),
    ...Array(3).fill("Card Declined"),
    ...Array(3).fill("Do Not Honor"),
    ...Array(2).fill("Transaction Not Permitted"),
    ...Array(2).fill("Expired Card"),
    ...Array(1).fill("Invalid Card Number"),
    ...Array(1).fill("Restricted Card"),
    ...Array(1).fill("Generic Decline"),
    ...Array(1).fill("Security Violation"),
  ]
  return weighted[Math.floor(Math.random() * weighted.length)]
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const cc = searchParams.get("cc")

  if (!cc) {
    return jsonResponse(
      {
        error: true,
        message: "Parametro 'cc' obrigatorio. Formato: ?cc=numero|mes|ano|cvv",
        example: "?cc=4220619673607449|01|2032|475",
      },
      400
    )
  }

  const parts = cc.split("|")
  if (parts.length < 4) {
    return jsonResponse(
      {
        error: true,
        message: "Formato invalido. Use: numero|mes|ano|cvv",
        input: cc,
      },
      400
    )
  }

  const [cardNumber, month, year, cvv] = parts
  const cleanNumber = cardNumber.replace(/\s/g, "")

  if (!/^\d{13,19}$/.test(cleanNumber)) {
    return jsonResponse({
      status: "Die",
      card: cc,
      retorno: "Invalid Card Number",
      info: null,
      message: `\u274C REPROVADA \u27A4 ${cc} \u27A4 Retorno: Invalid Card Number`,
    })
  }

  if (!/^\d{1,2}$/.test(month) || parseInt(month) < 1 || parseInt(month) > 12) {
    return jsonResponse({
      status: "Die",
      card: cc,
      retorno: "Invalid Expiry Date",
      info: null,
      message: `\u274C REPROVADA \u27A4 ${cc} \u27A4 Retorno: Invalid Expiry Date`,
    })
  }

  const isValidLuhn = luhnValidate(cleanNumber)
  const bin = cleanNumber.substring(0, 6)
  const info = detectCardInfo(bin)

  const rand = Math.random()
  const isLive = isValidLuhn && rand < 0.15

  if (isLive) {
    const isDebit = Math.random() < 0.20
    if (isDebit) {
      return NextResponse.json({
        status: "Live",
        card: cc,
        retorno: "DEBITOU 1$ BRL",
        tipo: "debit_charge",
        info: {
          brand: info.brand,
          type: info.type,
          bank: info.bank,
          country: info.country,
          country_name: info.country_name,
          emoji: info.emoji,
        },
        message: `\u2705 Aprovada Debitando \u27A4 ${cc} \u27A4 [${info.type} - ${info.bank} ${info.emoji}] \u27A4 Retorno: DEBITOU 1$ BRL`,
      })
    }

    return NextResponse.json({
      status: "Live",
      card: cc,
      retorno: "Transaction Approved",
      tipo: "approved",
      info: {
        brand: info.brand,
        type: info.type,
        bank: info.bank,
        country: info.country,
        country_name: info.country_name,
        emoji: info.emoji,
      },
      message: `\u2705 APROVADA \u27A4 ${cc} \u27A4 [${info.type} - ${info.bank} ${info.emoji}] \u27A4 Retorno: Transaction Approved`,
    })
  }

  const reason = getRandomDieReason()
  return NextResponse.json({
    status: "Die",
    card: cc,
    retorno: reason,
    tipo: "declined",
    info: {
      brand: info.brand,
      type: info.type,
      bank: info.bank,
      country: info.country,
      country_name: info.country_name,
      emoji: info.emoji,
    },
    message: `\u274C REPROVADA \u27A4 ${cc} \u27A4 Retorno: ${reason}`,
  })
}
