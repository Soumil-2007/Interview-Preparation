const config = require("../../config/env")
const GeminiAdapter = require("./gemini.adapter")
const ClaudeAdapter = require("./claude.adapter")
const {
    ProviderNotEnabledError,
    ProviderNotImplementedError,
    LLMTimeoutError,
} = require("./llm.interface")

const providerFactories = {
    gemini: () => new GeminiAdapter(),
    claude: () => new ClaudeAdapter(),
}

const providerInstances = new Map()

function resolveProvider(providerName) {
    if (!config.ENABLED_PROVIDERS.includes(providerName)) {
        throw new ProviderNotEnabledError(providerName)
    }

    const createProvider = providerFactories[providerName]
    if (!createProvider) {
        throw new ProviderNotImplementedError(providerName)
    }

    if (!providerInstances.has(providerName)) {
        providerInstances.set(providerName, createProvider())
    }

    return providerInstances.get(providerName)
}

function isFallbackEligible(error) {
    return error instanceof LLMTimeoutError || error.statusCode === 503
}

function getProvider(providerOverride) {
    const providerName = providerOverride === undefined
        ? config.llmProvider
        : providerOverride

    if (
        typeof providerName !== "string" ||
        !["gemini", "claude"].includes(providerName)
    ) {
        throw new ProviderNotEnabledError(String(providerName))
    }

    const primaryProvider = resolveProvider(providerName)

    const fallbackName = config.enableLlmFallback
        ? config.ENABLED_PROVIDERS.find((name) =>
            name !== providerName && Boolean(providerFactories[name])
        )
        : undefined

    const fallbackProvider = fallbackName
        ? resolveProvider(fallbackName)
        : undefined

    return {
        providerName: primaryProvider.providerName,
        defaultModel: primaryProvider.defaultModel,

        async generateStructured(request) {
            try {
                return await primaryProvider.generateStructured(request)
            } catch (error) {
                if (!fallbackProvider || !isFallbackEligible(error)) {
                    throw error
                }

                return fallbackProvider.generateStructured(request)
            }
        },
    }
}

module.exports = { getProvider }