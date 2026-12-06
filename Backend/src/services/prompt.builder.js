function buildInterviewReportPrompts({ resume, selfDescription, jobDescription }) {
    return {
        systemPrompt: [
            "Generate a structured interview preparation report for a candidate.",
            "Use the supplied resume, candidate description, and job description as source material.",
            "Provide relevant, specific technical and behavioral interview questions, explain the intention behind each question, and give practical answer guidance.",
            "Identify relevant skill gaps and create a day-wise preparation plan.",
        ].join(" "),
        userPrompt: [
            "Generate an interview report for a candidate with the following details:",
            `Resume:\n${resume}`,
            `Self Description:\n${selfDescription}`,
            `Job Description:\n${jobDescription}`,
        ].join("\n\n"),
    }
}

function buildResumeHtmlPrompts({ resume, selfDescription, jobDescription }) {
    return {
        systemPrompt: [
            "Generate a professional, ATS-friendly resume as HTML.",
            "Tailor it to the supplied job description and highlight the candidate's relevant strengths and experience.",
            "Keep the design simple and professional, with readable formatting and restrained use of colors or font styles.",
            "Make the content sound human-written, easy for ATS systems to parse, and ideally one to two pages when converted to PDF.",
            "Focus on quality and relevant information rather than length.",
        ].join(" "),
        userPrompt: [
            "Generate a resume for a candidate with the following details:",
            `Resume:\n${resume}`,
            `Self Description:\n${selfDescription}`,
            `Job Description:\n${jobDescription}`,
        ].join("\n\n"),
    }
}

module.exports = {
    buildInterviewReportPrompts,
    buildResumeHtmlPrompts,
}