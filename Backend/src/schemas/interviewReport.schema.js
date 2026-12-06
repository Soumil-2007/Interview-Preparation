const { z } = require("zod")

const questionSchema = z.object({
    question: z.string().describe("The question that may be asked during the interview"),
    intention: z.string().describe("The interviewer's intention behind asking this question"),
    answer: z.string().describe("How to answer the question and which points or approaches to cover"),
})

const interviewReportSchema = z.object({
    matchScore: z.number()
        .min(0)
        .max(100)
        .describe("A score between 0 and 100 indicating how well the candidate's profile matches the job description"),

    technicalQuestions: z.array(questionSchema)
        .describe("Technical interview questions, their intentions, and suggested answers"),

    behavioralQuestions: z.array(questionSchema)
        .describe("Behavioral interview questions, their intentions, and suggested answers"),

    skillGaps: z.array(z.object({
        skill: z.string().describe("A skill the candidate is lacking"),
        severity: z.enum(["low", "medium", "high"])
            .describe("The importance of this skill gap for the job and its potential impact on the candidate's chances"),
    })).describe("The candidate's skill gaps and their severity"),

    preparationPlan: z.array(z.object({
        day: z.number().int().min(1)
            .describe("The day number in the preparation plan, starting from 1"),
        focus: z.string()
            .describe("The main focus for this preparation day"),
        tasks: z.array(z.string())
            .describe("Tasks to complete on this day"),
    })).describe("A day-wise plan to prepare effectively for the interview"),

    title: z.string().describe("The title of the job for which the interview report is generated"),
})

module.exports = { interviewReportSchema }