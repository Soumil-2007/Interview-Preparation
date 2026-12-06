const Anthropic = require("@anthropic-ai/sdk")
const { zodOutputFormat } = require("@anthropic-ai/sdk/helpers/zod")

const config = require("../../config/env")
const { estimateCostUsd } = require("../../utils/tokenEstimator")
const {
    BaseLLMProvider,
    normalizeProviderError,
} = require("./llm.interface")

class ClaudeAdapter extends BaseLLMProvider {
    constructor() {
        super({
            providerName: "claude",
            defaultModel: config.claudeModel,
        })

        this.client = new Anthropic({
            apiKey: config.anthropicApiKey,
            timeout: config.aiRequestTimeoutMs,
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

        const maxTokens = Math.min(
            requestedMaxTokens,
            config.aiMaxOutputTokens
        )

        try {
            const response = await this.client.messages.parse({
                model: this.defaultModel,
                max_tokens: maxTokens,
                system: systemPrompt,
                messages: [{
                    role: "user",
                    content: userPrompt,
                }],
                output_config: {
                    format: zodOutputFormat(zodSchema),
                },
                ...(options.temperature === undefined
                    ? {}
                    : { temperature: options.temperature }),
            }, {
                signal,
            })

            const usage = response.usage || {}
            const inputTokens = usage.input_tokens
            const outputTokens = usage.output_tokens
            const parsedOutput = response.parsed_output
            const text = parsedOutput === undefined
                ? (response.content || [])
                    .filter((block) => block.type === "text")
                    .map((block) => block.text)
                    .join("")
                : JSON.stringify(parsedOutput)

            return {
                text,
                finishReason: response.stop_reason === "max_tokens"
                    ? "MAX_TOKENS"
                    : response.stop_reason,
                model: response.model || this.defaultModel,
                inputTokens,
                outputTokens,
                estimatedCostUsd: estimateCostUsd({
                    provider: "claude",
                    model: response.model || this.defaultModel,
                    inputTokens,
                    outputTokens,
                }),
            }
        } catch (error) {
            throw normalizeProviderError(error, this.providerName)
        }
    }
}

module.exports = ClaudeAdapter