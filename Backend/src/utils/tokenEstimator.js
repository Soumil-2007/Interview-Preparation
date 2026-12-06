const config = require("../config/env")

const TOKENS_PER_MILLION = 1_000_000

const MODEL_PRICING_USD_PER_MILLION_TOKENS = Object.freeze({
    gemini: Object.freeze({
        "gemini-2.5-flash": Object.freeze({
            input: 0.30,
            output: 2.50,
        }),
    }),
    claude: Object.freeze({
        "claude-sonnet-4-5": Object.freeze({
            input: 3.00,
            output: 15.00,
        }),
        "claude-sonnet-4-6": Object.freeze({
            input: 3.00,
            output: 15.00,
        }),
    }),
})

function truncateText(value, maxChars, fieldName) {
    if (typeof value !== "string") {
        throw new TypeError(`${fieldName} must be a string`)
    }

    return value.slice(0, maxChars)
}

function truncateResume(resume) {
    return truncateText(resume, config.maxResumeChars, "resume")
}

function truncateJobDescription(jobDescription) {
    return truncateText(
        jobDescription,
        config.maxJdChars,
        "jobDescription"
    )
}

function estimateCostUsd({ provider, model, inputTokens, outputTokens }) {
    if (
        !Number.isFinite(inputTokens) ||
        inputTokens < 0 ||
        !Number.isFinite(outputTokens) ||
        outputTokens < 0 ||
        typeof model !== "string"
    ) {
        return null
    }

    const normalizedModel = model.toLowerCase()
    const modelPricing = MODEL_PRICING_USD_PER_MILLION_TOKENS[provider]
    const pricing = modelPricing && modelPricing[normalizedModel]

    if (!pricing) {
        return null
    }

    const estimatedCost =
        (inputTokens * pricing.input + outputTokens * pricing.output) /
        TOKENS_PER_MILLION

    return Number(estimatedCost.toFixed(10))
}

module.exports = {
    truncateResume,
    truncateJobDescription,
    estimateCostUsd,
    MODEL_PRICING_USD_PER_MILLION_TOKENS,
}