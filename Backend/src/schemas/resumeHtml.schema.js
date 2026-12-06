const { z } = require("zod")

const resumeHtmlSchema = z.object({
    html: z.string()
        .describe("ATS-friendly HTML content for a resume that can be converted to PDF"),
})

module.exports = { resumeHtmlSchema }