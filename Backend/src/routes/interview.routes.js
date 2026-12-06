const express = require("express")

const authMiddleware = require("../middlewares/auth.middleware")
const { aiRateLimit } = require("../middlewares/rateLimit.middleware")
const interviewController = require("../controllers/interview.controller")
const upload = require("../middlewares/file.middleware")

const interviewRouter = express.Router()

interviewRouter.post(
    "/",
    authMiddleware.authUser,
    aiRateLimit,
    upload.single("resume"),
    interviewController.generateInterViewReportController
)

interviewRouter.get(
    "/report/:interviewId",
    authMiddleware.authUser,
    interviewController.getInterviewReportByIdController
)

interviewRouter.get(
    "/",
    authMiddleware.authUser,
    interviewController.getAllInterviewReportsController
)

interviewRouter.post(
    "/resume/pdf/:interviewReportId",
    authMiddleware.authUser,
    aiRateLimit,
    interviewController.generateResumePdfController
)

module.exports = interviewRouter