const puppeteer = require("puppeteer")

const config = require("../config/env")
const { interviewReportSchema } = require("../schemas/interviewReport.schema")
const { resumeHtmlSchema } = require("../schemas/resumeHtml.schema")
const {
    truncateResume,
    truncateJobDescription,
} = require("../utils/tokenEstimator")
const {
    buildInterviewReportPrompts,
    buildResumeHtmlPrompts,
} = require("./prompt.builder")
const LLMFactory = require("./llm/llm.factory")

function requiredText(value, fieldName) {
    if (typeof value !== "string") {
        throw new TypeError(`${fieldName} must be a string`)
    }

    return value
}

function optionalText(value, fieldName) {
    if (value === undefined || value === null) {
        return ""
    }

    return requiredText(value, fieldName)
}

async function generateInterviewReport({
    resume,
    selfDescription,
    jobDescription,
    provider,
}) {
    const prompts = buildInterviewReportPrompts({
        resume: truncateResume(requiredText(resume, "resume")),
        selfDescription: optionalText(selfDescription, "selfDescription"),
        jobDescription: truncateJobDescription(
            requiredText(jobDescription, "jobDescription")
        ),
    })

    return LLMFactory.getProvider(provider).generateStructured({
        ...prompts,
        zodSchema: interviewReportSchema,
        schemaName: "interview_strategy_report",
        options: {
            maxTokens: config.aiMaxOutputTokens,
            timeoutMs: config.aiRequestTimeoutMs,
        },
    })
}

async function generateResumeHtml({
    resume,
    selfDescription,
    jobDescription,
    provider,
}) {
    const prompts = buildResumeHtmlPrompts({
        resume: truncateResume(requiredText(resume, "resume")),
        selfDescription: optionalText(selfDescription, "selfDescription"),
        jobDescription: truncateJobDescription(
            requiredText(jobDescription, "jobDescription")
        ),
    })

    return LLMFactory.getProvider(provider).generateStructured({
        ...prompts,
        zodSchema: resumeHtmlSchema,
        schemaName: "ats_resume_html",
        options: {
            maxTokens: config.aiMaxOutputTokens,
            timeoutMs: config.aiRequestTimeoutMs,
        },
    })
}

async function generateResumePdf({
    resume,
    selfDescription,
    jobDescription,
    provider,
}) {
    const { data } = await generateResumeHtml({
        resume,
        selfDescription,
        jobDescription,
        provider,
    })

    let browser

    try {
        browser = await puppeteer.launch()
        const page = await browser.newPage()
        await page.setContent(data.html, { waitUntil: "networkidle0" })

        return await page.pdf({
            format: "A4",
            margin: {
                top: "20mm",
                bottom: "20mm",
                left: "15mm",
                right: "15mm",
            },
        })
    } finally {
        if (browser) {
            await browser.close()
        }
    }
}

module.exports = {
    generateInterviewReport,
    generateResumeHtml,
    generateResumePdf,
}