const { GoogleGenAI } = require("@google/genai")
const { zodToJsonSchema } = require("zod-to-json-schema")

const config = require("../../config/env")
const { estimateCostUsd } = require("../../utils/tokenEstimator")
const {
    BaseLLMProvider,
    logProviderError,
    normalizeProviderError,
} = require("./llm.interface")

class GeminiAdapter extends BaseLLMProvider {
    constructor() {
        super({
            providerName: "gemini",
            defaultModel: config.geminiModel,
        })

        this.client = new GoogleGenAI({
            apiKey: config.geminiApiKey,
        })
    }

    async _generateStructured({
        systemPrompt,
        userPrompt,
        zodSchema,
        options,
        signal,
    }) {
        const requestedMaxTokens = options.maxTokens === undefined
            ? config.aiMaxOutputTokens
            : options.maxTokens

        const maxOutputTokens = Math.min(
            requestedMaxTokens,
            config.aiMaxOutputTokens
        )

        try {
            const responseJsonSchema = zodToJsonSchema(zodSchema)
            delete responseJsonSchema.$schema

            const response = await this.client.models.generateContent({
                model: this.defaultModel,
                contents: userPrompt,
                config: {
                    systemInstruction: systemPrompt,
                    responseMimeType: "application/json",
                    responseJsonSchema,
                    maxOutputTokens,
                    abortSignal: signal,
                    ...(options.temperature === undefined
                        ? {}
                        : { temperature: options.temperature }),
                },
            })

            const candidate = response.candidates && response.candidates[0]
            const usage = response.usageMetadata || {}
            const inputTokens = usage.promptTokenCount
            const outputTokens = usage.candidatesTokenCount

            return {
                text: typeof response.text === "string" ? response.text : "",
                finishReason: candidate && candidate.finishReason,
                model: response.modelVersion || this.defaultModel,
                inputTokens,
                outputTokens,
                estimatedCostUsd: estimateCostUsd({
                    provider: "gemini",
                    model: response.modelVersion || this.defaultModel,
                    inputTokens,
                    outputTokens,
                }),
            }
        } catch (error) {
            logProviderError(error, this.providerName)
            throw normalizeProviderError(error, this.providerName)
        }
    }
}

module.exports = GeminiAdapter