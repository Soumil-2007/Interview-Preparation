class NormalizedLLMError extends Error {
    constructor(message, {
        code = "LLM_ERROR",
        statusCode,
        httpStatus = 502,
        provider,
        publicMessage = "The AI provider could not complete the request.",
        retryAfterSeconds,
        cause,
    } = {}) {
        super(message)

        this.name = new.target.name
        this.code = code
        this.statusCode = statusCode
        this.httpStatus = httpStatus
        this.provider = provider
        this.publicMessage = publicMessage
        this.retryAfterSeconds = retryAfterSeconds

        if (cause) {
            this.cause = cause
        }
    }
}

class LLMAuthError extends NormalizedLLMError {
    constructor(provider, cause) {
        super("The AI provider rejected the configured credentials.", {
            code: "LLM_AUTH_ERROR",
            statusCode: cause && (cause.statusCode || cause.status),
            httpStatus: 502,
            provider,
            publicMessage: "AI provider authentication failed. Contact an administrator.",
            cause,
        })
    }
}

class LLMRateLimitError extends NormalizedLLMError {
    constructor(provider, cause, retryAfterSeconds) {
        super("The AI provider rate limit was reached.", {
            code: "LLM_RATE_LIMIT_ERROR",
            statusCode: 429,
            httpStatus: 429,
            provider,
            publicMessage: "The AI provider is rate limited. Please try again later.",
            retryAfterSeconds,
            cause,
        })
    }
}

class LLMTokenLimitError extends NormalizedLLMError {
    constructor(provider, cause) {
        super("The AI provider stopped generation at its output token limit.", {
            code: "LLM_TOKEN_LIMIT_ERROR",
            httpStatus: 502,
            provider,
            publicMessage: "The AI response exceeded its output limit. Please try again.",
            cause,
        })
    }
}

class LLMSchemaValidationError extends NormalizedLLMError {
    constructor(provider, schemaName, cause) {
        super(`The AI response did not match the expected ${schemaName} schema.`, {
            code: "LLM_SCHEMA_VALIDATION_ERROR",
            httpStatus: 502,
            provider,
            publicMessage: "The AI response could not be validated. Please try again.",
            cause,
        })
    }
}

class LLMTimeoutError extends NormalizedLLMError {
    constructor(provider, cause) {
        super("The AI provider request timed out.", {
            code: "LLM_TIMEOUT_ERROR",
            statusCode: 503,
            httpStatus: 504,
            provider,
            publicMessage: "The AI provider took too long to respond. Please try again.",
            cause,
        })
    }
}

class ProviderNotEnabledError extends NormalizedLLMError {
    constructor(provider) {
        super(`Provider '${provider}' is not enabled on this server.`, {
            code: "PROVIDER_NOT_ENABLED",
            httpStatus: 400,
            provider,
            publicMessage: `Provider '${provider}' is not enabled on this server.`,
        })
    }
}

class ProviderNotImplementedError extends NormalizedLLMError {
    constructor(provider) {
        super(`Provider '${provider}' is configured but has no adapter in this release.`, {
            code: "PROVIDER_NOT_IMPLEMENTED",
            httpStatus: 501,
            provider,
            publicMessage: `Provider '${provider}' is not available yet.`,
        })
    }
}

const loggedProviderErrors = new WeakSet()

function logProviderError(error, provider) {
    if (
        error &&
        (typeof error === "object" || typeof error === "function")
    ) {
        if (loggedProviderErrors.has(error)) {
            return
        }

        loggedProviderErrors.add(error)
    }

    console.error(`[${provider}] Raw upstream error:`, {
        status: error && (
            error.status ||
            error.statusCode ||
            (error.response && error.response.status)
        ),
        code: error && error.code,
        message: error && error.message,
        error: error && error.error,
    })
}

function getProviderStatus(error) {
    const status = Number(
        error && (
            error.statusCode ||
            error.status ||
            (error.response && error.response.status)
        )
    )

    return Number.isFinite(status) ? status : undefined
}

function getRetryAfterSeconds(error) {
    const headers = error && (
        error.headers ||
        (error.response && error.response.headers)
    )

    if (!headers) {
        return undefined
    }

    const value = typeof headers.get === "function"
        ? headers.get("retry-after")
        : headers["retry-after"] || headers["Retry-After"]

    if (value === undefined || value === null) {
        return undefined
    }

    const seconds = Number(value)
    return Number.isFinite(seconds) && seconds >= 0 ? seconds : undefined
}

function normalizeProviderError(error, provider) {
    if (error instanceof NormalizedLLMError) {
        return error
    }

    logProviderError(error, provider)

    const status = getProviderStatus(error)
    const providerCode = String(
        (error && (error.code || error.status)) || ""
    ).toUpperCase()

    if (
        (error && error.name === "AbortError") ||
        providerCode === "ABORT_ERR"
    ) {
        return new LLMTimeoutError(provider, error)
    }

    if (status === 401 || status === 403) {
        return new LLMAuthError(provider, error)
    }

    if (status === 429 || providerCode === "RESOURCE_EXHAUSTED") {
        return new LLMRateLimitError(
            provider,
            error,
            getRetryAfterSeconds(error)
        )
    }

    if (
        status === 503 ||
        providerCode === "UNAVAILABLE" ||
        providerCode === "SERVICE_UNAVAILABLE"
    ) {
        return new NormalizedLLMError("The AI provider is temporarily unavailable.", {
            code: "LLM_UNAVAILABLE",
            statusCode: 503,
            httpStatus: 502,
            provider,
            publicMessage: "The AI provider is temporarily unavailable. Please try again.",
            cause: error,
        })
    }

    return new NormalizedLLMError("The AI provider request failed.", {
        code: "LLM_PROVIDER_ERROR",
        statusCode: status,
        httpStatus: 502,
        provider,
        publicMessage: "The AI provider could not complete the request.",
        cause: error,
    })
}

class BaseLLMProvider {
    constructor({ providerName, defaultModel }) {
        if (!providerName || !defaultModel) {
            throw new TypeError("providerName and defaultModel are required")
        }

        this.providerName = providerName
        this.defaultModel = defaultModel
    }

    async generateStructured({
        systemPrompt,
        userPrompt,
        zodSchema,
        schemaName = "structured response",
        options = {},
    } = {}) {
        if (
            typeof systemPrompt !== "string" ||
            typeof userPrompt !== "string" ||
            !zodSchema ||
            typeof zodSchema.safeParse !== "function"
        ) {
            throw new TypeError(
                "systemPrompt, userPrompt, and a Zod schema are required"
            )
        }

        const timeoutMs = options.timeoutMs === undefined
            ? 45000
            : options.timeoutMs

        if (!Number.isInteger(timeoutMs) || timeoutMs <= 0) {
            throw new TypeError("timeoutMs must be a positive integer")
        }

        if (
            options.maxTokens !== undefined &&
            (!Number.isInteger(options.maxTokens) || options.maxTokens <= 0)
        ) {
            throw new TypeError("maxTokens must be a positive integer")
        }

        const controller = new AbortController()
        const startedAt = Date.now()
        let timeoutTriggered = false

        const timeoutHandle = setTimeout(() => {
            timeoutTriggered = true
            controller.abort()
        }, timeoutMs)

        try {
            const generation = await this._generateStructured({
                systemPrompt,
                userPrompt,
                zodSchema,
                options,
                signal: controller.signal,
            })

            if (generation && generation.finishReason === "MAX_TOKENS") {
                throw new LLMTokenLimitError(this.providerName)
            }

            if (!generation || typeof generation.text !== "string") {
                throw new LLMSchemaValidationError(
                    this.providerName,
                    schemaName
                )
            }

            let parsed
            try {
                parsed = JSON.parse(generation.text)
            } catch (error) {
                throw new LLMSchemaValidationError(
                    this.providerName,
                    schemaName,
                    error
                )
            }

            const validation = zodSchema.safeParse(parsed)
            if (!validation.success) {
                throw new LLMSchemaValidationError(
                    this.providerName,
                    schemaName,
                    validation.error
                )
            }

            return {
                data: validation.data,
                meta: {
                    provider: this.providerName,
                    model: generation.model || this.defaultModel,
                    latencyMs: Date.now() - startedAt,
                    inputTokens: Number.isFinite(generation.inputTokens)
                        ? generation.inputTokens
                        : null,
                    outputTokens: Number.isFinite(generation.outputTokens)
                        ? generation.outputTokens
                        : null,
                    estimatedCostUsd: Number.isFinite(generation.estimatedCostUsd)
                        ? generation.estimatedCostUsd
                        : null,
                },
            }
        } catch (error) {
            if (timeoutTriggered || controller.signal.aborted) {
                throw new LLMTimeoutError(this.providerName, error)
            }

            throw normalizeProviderError(error, this.providerName)
        } finally {
            clearTimeout(timeoutHandle)
        }
    }

    async _generateStructured() {
        throw new Error("Provider adapters must implement _generateStructured()")
    }
}

module.exports = {
    BaseLLMProvider,
    NormalizedLLMError,
    LLMAuthError,
    LLMRateLimitError,
    LLMTokenLimitError,
    LLMSchemaValidationError,
    LLMTimeoutError,
    ProviderNotEnabledError,
    ProviderNotImplementedError,
    normalizeProviderError,
    logProviderError,
}