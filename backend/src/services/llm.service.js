import { GoogleGenAI } from '@google/genai'

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
const ANALYSIS_UNAVAILABLE_MESSAGE = 'We couldn’t complete the analysis. Please try again in a moment.'
const PRIMARY_MODEL = process.env.GEMINI_PRIMARY_MODEL || 'gemini-3.8-flash'
const FALLBACK_MODEL = process.env.GEMINI_FALLBACK_MODEL || 'gemini-3.5-flash-lite'

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const getErrorDetails = (model, err) => ({
  model,
  status: err.status ?? err.statusCode ?? null,
  code: err.code ?? null,
  name: err.name ?? null,
  message: err.message ?? 'Unknown provider error',
})

export async function generateJSON(prompt) {
  const maxRetries = 2
  let delay = 1000
  let primaryError

  // Configuration for structured JSON and stable deterministic output
  const config = {
    responseMimeType: 'application/json',
    temperature: 0.2,
  }

  // Step 1: Try the primary model
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: PRIMARY_MODEL,
        contents: prompt,
        config: config
      })
      return JSON.parse(response.text)
    } catch (err) {
      primaryError = err
      const status = err.status ?? err.statusCode ?? (err.message && (err.message.includes('503') ? 503 : err.message.includes('429') ? 429 : null))
      const isRetryable = status === 503 || status === 429

      if (isRetryable && attempt < maxRetries) {
        console.warn('Primary model request failed; retrying.', {
          ...getErrorDetails(PRIMARY_MODEL, err),
          attempt,
          retryDelayMs: delay,
        })
        await sleep(delay)
        delay *= 2
        continue
      }

      console.warn('Primary model failed; trying fallback model.', getErrorDetails(PRIMARY_MODEL, err))
      break // Break to fallback step
    }
  }

  // Step 2: Fallback to backup model
  try {
    const backupResponse = await ai.models.generateContent({
      model: FALLBACK_MODEL,
      contents: prompt,
      config: config
    })
    return JSON.parse(backupResponse.text)
  } catch (backupErr) {
    console.error('LLM generation failed for both configured models.', {
      primary: primaryError ? getErrorDetails(PRIMARY_MODEL, primaryError) : null,
      fallback: getErrorDetails(FALLBACK_MODEL, backupErr),
    })
    const error = new Error(ANALYSIS_UNAVAILABLE_MESSAGE)
    error.status = 503
    error.code = 'AI_ANALYSIS_UNAVAILABLE'
    error.cause = backupErr
    throw error
  }
}
