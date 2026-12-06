require("dotenv").config()

const allowedProviders = ["gemini", "claude"]
const errors = []

function readString(name, defaultValue) {
    const value = process.env[name]

    if (value === undefined || value.trim() === "") {
        return defaultValue
    }

    return value.trim()
}

function readRequiredString(name) {
    const value = readString(name)

    if (!value) {
        errors.push(`${name} is required and must not be empty`)
    }

    return value
}

function readPositiveInteger(name, defaultValue, maximum = Number.MAX_SAFE_INTEGER) {
    const rawValue = readString(name, String(defaultValue))
    const value = Number(rawValue)

    if (!Number.isInteger(value) || value <= 0 || value > maximum) {
        errors.push(`${name} must be a positive integer no greater than ${maximum}`)
        return defaultValue
    }

    return value
}

function readBoolean(name, defaultValue) {
    const rawValue = readString(name, String(defaultValue)).toLowerCase()

    if (rawValue === "true") {
        return true
    }

    if (rawValue === "false") {
        return false
    }

    errors.push(`${name} must be either "true" or "false"`)
    return defaultValue
}

const mongoUri = readRequiredString("MONGO_URI")
const jwtSecret = readRequiredString("JWT_SECRET")

const llmProvider = readString("LLM_PROVIDER", "gemini")
if (!allowedProviders.includes(llmProvider)) {
    errors.push(`LLM_PROVIDER must be one of: ${allowedProviders.join(", ")}`)
}

const geminiApiKey = readString("GEMINI_API_KEY")
const anthropicApiKey = readString("ANTHROPIC_API_KEY")

if (llmProvider === "gemini" && !geminiApiKey) {
    errors.push("GEMINI_API_KEY is required when LLM_PROVIDER is set to gemini")
}

if (llmProvider === "claude" && !anthropicApiKey) {
    errors.push("ANTHROPIC_API_KEY is required when LLM_PROVIDER is set to claude")
}

const enabledProviders = []
if (geminiApiKey) {
    enabledProviders.push("gemini")
}
if (anthropicApiKey) {
    enabledProviders.push("claude")
}

const config = {
    port: readPositiveInteger("PORT", 3000, 65535),
    nodeEnv: readString("NODE_ENV", "development"),
    clientOrigin: readString("CLIENT_ORIGIN", "http://localhost:5173"),
    mongoUri,
    jwtSecret,
    llmProvider,
    enableLlmFallback: readBoolean("ENABLE_LLM_FALLBACK", false),
    geminiApiKey,
    geminiModel: readString("GEMINI_MODEL", "gemini-3.5-flash-lite"),
    anthropicApiKey,
    claudeModel: readString("CLAUDE_MODEL", "claude-sonnet-5-5"),
    aiMaxOutputTokens: readPositiveInteger("AI_MAX_OUTPUT_TOKENS", 4096),
    aiRequestTimeoutMs: readPositiveInteger("AI_REQUEST_TIMEOUT_MS", 45000),
    aiRateLimitMaxPerHour: readPositiveInteger("AI_RATE_LIMIT_MAX_PER_HOUR", 15),
    maxResumeChars: readPositiveInteger("MAX_RESUME_CHARS", 18000),
    maxJdChars: readPositiveInteger("MAX_JD_CHARS", 10000),
}

if (errors.length > 0) {
    const message = `Invalid environment configuration:\n- ${errors.join("\n- ")}`
    console.error(`[FATAL] ${message}`)
    process.exit(1)

    // Keep invalid configuration from being used if process.exit is stubbed.
    throw new Error(message)
}

const ENABLED_PROVIDERS = Object.freeze(enabledProviders)

module.exports = Object.freeze({
    ...config,
    ENABLED_PROVIDERS,
})