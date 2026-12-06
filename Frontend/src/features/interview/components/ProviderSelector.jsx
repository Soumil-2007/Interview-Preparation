import { useEffect, useState } from "react"
import { getProviderAvailability } from "../services/interview.api"
import "../style/provider-selector.scss"

const PROVIDERS = [
    { id: "gemini", label: "Google Gemini" },
    { id: "claude", label: "Anthropic Claude" },
]

const ProviderSelector = ({ provider, onProviderChange }) => {
    const [availability, setAvailability] = useState(null)
    const [error, setError] = useState("")

    useEffect(() => {
        const controller = new AbortController()

        getProviderAvailability({ signal: controller.signal })
            .then((data) => {
                setAvailability(data)
                setError("")
            })
            .catch(() => {
                if (!controller.signal.aborted) {
                    setError("Could not load available AI providers.")
                }
            })

        return () => controller.abort()
    }, [])

    useEffect(() => {
        if (
            availability &&
            (!provider || !availability.enabledProviders.includes(provider))
        ) {
            onProviderChange(availability.defaultProvider)
        }
    }, [availability, provider, onProviderChange])

    const selectedProvider = provider || availability?.defaultProvider || ""

    return (
        <div className="provider-selector">
            <label className="provider-selector__label" htmlFor="llm-provider">
                AI provider
            </label>

            <select
                id="llm-provider"
                className="provider-selector__select"
                value={selectedProvider}
                onChange={(event) => onProviderChange(event.target.value)}
                disabled={!availability}
                aria-describedby={error ? "provider-selector-error" : undefined}
            >
                <option value="" disabled>
                    {availability ? "Select a provider" : "Loading providers..."}
                </option>

                {PROVIDERS.map(({ id, label }) => {
                    const enabled = availability?.enabledProviders.includes(id) ?? false

                    return (
                        <option key={id} value={id} disabled={!enabled}>
                            {label}{enabled ? "" : " (not configured)"}
                        </option>
                    )
                })}
            </select>

            {error && (
                <p
                    className="provider-selector__error"
                    id="provider-selector-error"
                    role="alert"
                >
                    {error}
                </p>
            )}
        </div>
    )
}

export default ProviderSelector