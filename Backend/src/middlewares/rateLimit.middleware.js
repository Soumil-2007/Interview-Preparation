const { rateLimit } = require("express-rate-limit")

const config = require("../config/env")

const aiRateLimit = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: config.aiRateLimitMaxPerHour,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator(req) {
        const userId = req.user && (req.user._id || req.user.id)

        if (!userId) {
            throw new Error("AI rate limiter requires an authenticated user")
        }

        return String(userId)
    },
    handler(req, res) {
        return res.status(429).json({
            message: "AI generation limit reached. Please try again later.",
        })
    },
})

module.exports = { aiRateLimit }