import axios from "axios"

const api = axios.create({
    baseURL: "http://localhost:3000",
    withCredentials: true,
})

export const getProviderAvailability = async ({ signal } = {}) => {
    const response = await api.get("/api/health/providers", { signal })
    return response.data
}

export const generateInterviewReport = async ({
    jobDescription,
    selfDescription,
    resumeFile,
    provider,
}) => {
    const formData = new FormData()
    formData.append("jobDescription", jobDescription)
    formData.append("selfDescription", selfDescription)
    formData.append("resume", resumeFile)

    if (provider) {
        formData.append("provider", provider)
    }

    const response = await api.post("/api/interview/", formData)
    return response.data
}

export const getInterviewReportById = async (interviewId) => {
    const response = await api.get(`/api/interview/report/${interviewId}`)
    return response.data
}

export const getAllInterviewReports = async () => {
    const response = await api.get("/api/interview/")
    return response.data
}

export const generateResumePdf = async ({ interviewReportId, provider }) => {
    const response = await api.post(
        `/api/interview/resume/pdf/${interviewReportId}`,
        provider ? { provider } : {},
        { responseType: "blob" }
    )

    return response.data
}