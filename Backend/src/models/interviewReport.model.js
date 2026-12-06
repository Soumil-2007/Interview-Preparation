const mongoose = require("mongoose")

const technicalQuestionSchema = new mongoose.Schema({
    question: {
        type: String,
        required: [true, "Technical question is required"],
    },
    intention: {
        type: String,
        required: [true, "Intention is required"],
    },
    answer: {
        type: String,
        required: [true, "Answer is required"],
    },
}, {
    _id: false,
})

const behavioralQuestionSchema = new mongoose.Schema({
    question: {
        type: String,
        required: [true, "Behavioral question is required"],
    },
    intention: {
        type: String,
        required: [true, "Intention is required"],
    },
    answer: {
        type: String,
        required: [true, "Answer is required"],
    },
}, {
    _id: false,
})

const skillGapSchema = new mongoose.Schema({
    skill: {
        type: String,
        required: [true, "Skill is required"],
    },
    severity: {
        type: String,
        enum: ["low", "medium", "high"],
        required: [true, "Severity is required"],
    },
}, {
    _id: false,
})

const preparationPlanSchema = new mongoose.Schema({
    day: {
        type: Number,
        required: [true, "Day is required"],
        min: 1,
    },
    focus: {
        type: String,
        required: [true, "Focus is required"],
    },
    tasks: [{
        type: String,
        required: [true, "Task is required"],
    }],
}, {
    _id: false,
})

const aiMetadataSchema = new mongoose.Schema({
    provider: {
        type: String,
        enum: ["gemini", "claude"],
        required: [true, "AI provider is required"],
    },
    model: {
        type: String,
        required: [true, "AI model is required"],
    },
    latencyMs: {
        type: Number,
        min: 0,
    },
    inputTokens: {
        type: Number,
        min: 0,
    },
    outputTokens: {
        type: Number,
        min: 0,
    },
    estimatedCostUsd: {
        type: Number,
        min: 0,
    },
}, {
    _id: false,
})

const interviewReportSchema = new mongoose.Schema({
    jobDescription: {
        type: String,
        required: [true, "Job description is required"],
    },
    resume: {
        type: String,
    },
    selfDescription: {
        type: String,
    },
    matchScore: {
        type: Number,
        min: 0,
        max: 100,
    },
    technicalQuestions: [technicalQuestionSchema],
    behavioralQuestions: [behavioralQuestionSchema],
    skillGaps: [skillGapSchema],
    preparationPlan: [preparationPlanSchema],
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "users",
    },
    title: {
        type: String,
        required: [true, "Job title is required"],
    },
    aiMetadata: {
        type: aiMetadataSchema,
        default: undefined,
    },
}, {
    timestamps: true,
})

module.exports = mongoose.model("InterviewReport", interviewReportSchema)