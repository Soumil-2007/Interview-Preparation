const express = require("express")
const cookieParser = require("cookie-parser")
const cors = require("cors")

const config = require("./config/env")
const app = express()

app.use(express.json())
app.use(cookieParser())
app.use(cors({
    origin: config.clientOrigin,
    credentials: true,
}))

app.get("/api/health/providers", (req, res) => {
    return res.status(200).json({
        enabledProviders: config.ENABLED_PROVIDERS,
        defaultProvider: config.llmProvider,
    })
})

const authRouter = require("./routes/auth.routes")
const interviewRouter = require("./routes/interview.routes")

app.use("/api/auth", authRouter)
app.use("/api/interview", interviewRouter)

module.exports = app