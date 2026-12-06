const pdfParse = require("pdf-parse")

const interviewReportModel = require("../models/interviewReport.model")
const {
    generateInterviewReport,
    generateResumePdf,
} = require("../services/interview.service")
const { NormalizedLLMError } = require("../services/llm/llm.interface")

function handleControllerError(error, res, next) {
    if (!(error instanceof NormalizedLLMError)) {
        return next(error)
    }

    if (error.httpStatus >= 500) {
        console.error("AI provider request failed", {
            code: error.code,
            provider: error.provider,
        })
    }

    if (error.retryAfterSeconds !== undefined) {
        res.set("Retry-After", String(Math.ceil(error.retryAfterSeconds)))
    }

    return res.status(error.httpStatus).json({
        message: error.publicMessage,
    })
}

async function generateInterViewReportController(req, res, next) {
    try {
        if (!req.file || !req.file.buffer) {
            return res.status(400).json({
                message: "A resume PDF is required.",
            })
        }

        const resumeParser = new pdfParse.PDFParse({
            data: Uint8Array.from(req.file.buffer),
        })
        const resumeContent = await resumeParser.getText()

        const { selfDescription, jobDescription, provider } = req.body

        const { data, meta } = await generateInterviewReport({
            resume: resumeContent.text,
            selfDescription,
            jobDescription,
            provider,
        })

        const interviewReport = await interviewReportModel.create({
            user: req.user.id,
            resume: resumeContent.text,
            selfDescription,
            jobDescription,
            ...data,
            aiMetadata: meta,
        })

        return res.status(201).json({
            message: "Interview report generated successfully.",
            interviewReport,
        })
    } catch (error) {
        return handleControllerError(error, res, next)
    }
}

async function getInterviewReportByIdController(req, res) {
    const { interviewId } = req.params

    const interviewReport = await interviewReportModel.findOne({
        _id: interviewId,
        user: req.user.id,
    })

    if (!interviewReport) {
        return res.status(404).json({
            message: "Interview report not found.",
        })
    }

    return res.status(200).json({
        message: "Interview report fetched successfully.",
        interviewReport,
    })
}

async function getAllInterviewReportsController(req, res) {
    const interviewReports = await interviewReportModel
        .find({ user: req.user.id })
        .sort({ createdAt: -1 })
        .select(
            "-resume -selfDescription -jobDescription -__v -technicalQuestions -behavioralQuestions -skillGaps -preparationPlan"
        )

    return res.status(200).json({
        message: "Interview reports fetched successfully.",
        interviewReports,
    })
}

async function generateResumePdfController(req, res, next) {
    try {
        const { interviewReportId } = req.params

        const interviewReport = await interviewReportModel.findOne({
            _id: interviewReportId,
            user: req.user.id,
        })

        if (!interviewReport) {
            return res.status(404).json({
                message: "Interview report not found.",
            })
        }

        const pdfBuffer = await generateResumePdf({
            resume: interviewReport.resume || "",
            selfDescription: interviewReport.selfDescription || "",
            jobDescription: interviewReport.jobDescription,
            provider: req.body && req.body.provider,
        })

        res.set({
            "Content-Type": "application/pdf",
            "Content-Disposition": `attachment; filename=resume_${interviewReportId}.pdf`,
        })

        return res.send(pdfBuffer)
    } catch (error) {
        return handleControllerError(error, res, next)
    }
}

module.exports = {
    generateInterViewReportController,
    getInterviewReportByIdController,
    getAllInterviewReportsController,
    generateResumePdfController,
}