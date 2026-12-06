const config = require("./src/config/env")
const app = require("./src/app")
const connectToDB = require("./src/config/database")

async function startServer() {
    await connectToDB()

    app.listen(config.port, () => {
        console.log(`Server is running on port ${config.port}`)
    })
}

startServer().catch((error) => {
    console.error("Failed to start server:", error)
    process.exitCode = 1
})