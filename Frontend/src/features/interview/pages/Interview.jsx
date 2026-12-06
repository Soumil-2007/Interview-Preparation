import React, { useEffect, useState } from "react"
import { useParams } from "react-router"
import { useInterview } from "../hooks/useInterview.js"
import "../style/interview.scss"
import "../style/telemetry.scss"

const NAV_ITEMS = [
    {
        id: "technical",
        label: "Technical Questions",
        icon: (
            <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <polyline points="16 18 22 12 16 6" />
                <polyline points="8 6 2 12 8 18" />
            </svg>
        ),
    },
    {
        id: "behavioral",
        label: "Behavioral Questions",
        icon: (
            <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
        ),
    },
    {
        id: "roadmap",
        label: "Road Map",
        icon: (
            <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <polygon points="3 11 22 2 13 21 11 13 3 11" />
            </svg>
        ),
    },
]

const QuestionCard = ({ item, index }) => {
    const [open, setOpen] = useState(false)

    return (
        <div className="q-card">
            <button
                type="button"
                className="q-card__header"
                onClick={() => setOpen((current) => !current)}
                aria-expanded={open}
            >
                <span className="q-card__index">Q{index + 1}</span>
                <span className="q-card__question">{item.question}</span>
                <span
                    className={`q-card__chevron ${
                        open ? "q-card__chevron--open" : ""
                    }`}
                    aria-hidden="true"
                >
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <polyline points="6 9 12 15 18 9" />
                    </svg>
                </span>
            </button>

            {open && (
                <div className="q-card__body">
                    <div className="q-card__section">
                        <span className="q-card__tag q-card__tag--intention">
                            Intention
                        </span>
                        <p>{item.intention}</p>
                    </div>
                    <div className="q-card__section">
                        <span className="q-card__tag q-card__tag--answer">
                            Model Answer
                        </span>
                        <p>{item.answer}</p>
                    </div>
                </div>
            )}
        </div>
    )
}

const RoadMapDay = ({ day }) => (
    <div className="roadmap-day">
        <div className="roadmap-day__header">
            <span className="roadmap-day__badge">Day {day.day}</span>
            <h3 className="roadmap-day__focus">{day.focus}</h3>
        </div>
        <ul className="roadmap-day__tasks">
            {day.tasks.map((task, index) => (
                <li key={index}>
                    <span className="roadmap-day__bullet" />
                    {task}
                </li>
            ))}
        </ul>
    </div>
)

function formatCost(value) {
    if (!Number.isFinite(value)) {
        return "Cost unavailable"
    }

    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: 4,
        maximumFractionDigits: 8,
    }).format(value)
}

const Interview = () => {
    const [activeNav, setActiveNav] = useState("technical")
    const { report, getReportById, loading, getResumePdf } = useInterview()
    const { interviewId } = useParams()

    useEffect(() => {
        if (interviewId) {
            getReportById(interviewId)
        }
    }, [interviewId])

    if (loading || !report) {
        return (
            <main className="loading-screen">
                <h1>Loading your interview plan...</h1>
            </main>
        )
    }

    const scoreColor = report.matchScore >= 80
        ? "score--high"
        : report.matchScore >= 60
            ? "score--mid"
            : "score--low"

    const metadata = report?.aiMetadata

    return (
        <div className="interview-page">
            <div className="interview-layout">
                <nav className="interview-nav">
                    <div className="nav-content">
                        <p className="interview-nav__label">Sections</p>
                        {NAV_ITEMS.map((item) => (
                            <button
                                key={item.id}
                                type="button"
                                className={`interview-nav__item ${
                                    activeNav === item.id
                                        ? "interview-nav__item--active"
                                        : ""
                                }`}
                                onClick={() => setActiveNav(item.id)}
                            >
                                <span className="interview-nav__icon">{item.icon}</span>
                                {item.label}
                            </button>
                        ))}
                    </div>

                    <button
                        type="button"
                        onClick={() => getResumePdf(interviewId)}
                        className="button primary-button"
                    >
                        Download Resume
                    </button>
                </nav>

                <div className="interview-divider" />

                <main className="interview-content">
                    {metadata && (
                        <div className="ai-telemetry" aria-label="AI generation details">
                            <span className="ai-telemetry__provider">
                                {metadata.provider || "AI"}
                            </span>
                            <span>{metadata.model || "Model unavailable"}</span>
                            <span>
                                {Number.isFinite(metadata.latencyMs)
                                    ? `${(metadata.latencyMs / 1000).toFixed(1)}s`
                                    : "Latency unavailable"}
                            </span>
                            <span>
                                {metadata.inputTokens ?? "n/a"} in /{" "}
                                {metadata.outputTokens ?? "n/a"} out tokens
                            </span>
                            <span>{formatCost(metadata.estimatedCostUsd)}</span>
                        </div>
                    )}

                    {activeNav === "technical" && (
                        <section>
                            <div className="content-header">
                                <h2>Technical Questions</h2>
                                <span className="content-header__count">
                                    {report.technicalQuestions.length} questions
                                </span>
                            </div>
                            <div className="q-list">
                                {report.technicalQuestions.map((question, index) => (
                                    <QuestionCard
                                        key={index}
                                        item={question}
                                        index={index}
                                    />
                                ))}
                            </div>
                        </section>
                    )}

                    {activeNav === "behavioral" && (
                        <section>
                            <div className="content-header">
                                <h2>Behavioral Questions</h2>
                                <span className="content-header__count">
                                    {report.behavioralQuestions.length} questions
                                </span>
                            </div>
                            <div className="q-list">
                                {report.behavioralQuestions.map((question, index) => (
                                    <QuestionCard
                                        key={index}
                                        item={question}
                                        index={index}
                                    />
                                ))}
                            </div>
                        </section>
                    )}

                    {activeNav === "roadmap" && (
                        <section>
                            <div className="content-header">
                                <h2>Preparation Road Map</h2>
                                <span className="content-header__count">
                                    {report.preparationPlan.length}-day plan
                                </span>
                            </div>
                            <div className="roadmap-list">
                                {report.preparationPlan.map((day) => (
                                    <RoadMapDay key={day.day} day={day} />
                                ))}
                            </div>
                        </section>
                    )}
                </main>

                <div className="interview-divider" />

                <aside className="interview-sidebar">
                    <div className="match-score">
                        <p className="match-score__label">Match Score</p>
                        <div className={`match-score__ring ${scoreColor}`}>
                            <span className="match-score__value">{report.matchScore}</span>
                            <span className="match-score__pct">%</span>
                        </div>
                        <p className="match-score__sub">Strong match for this role</p>
                    </div>

                    <div className="sidebar-divider" />

                    <div className="skill-gaps">
                        <p className="skill-gaps__label">Skill Gaps</p>
                        <div className="skill-gaps__list">
                            {report.skillGaps.map((gap, index) => (
                                <span
                                    key={index}
                                    className={`skill-tag skill-tag--${gap.severity}`}
                                >
                                    {gap.skill}
                                </span>
                            ))}
                        </div>
                    </div>
                </aside>
            </div>
        </div>
    )
}

export default Interview