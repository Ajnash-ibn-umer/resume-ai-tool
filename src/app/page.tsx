"use client";

import { useState, useEffect, useRef } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────
interface TailorResult {
  tailoredDocumentId: string;
  documentUrl: string;
  matchScore: number;
  summary: string;
  keyChanges: string[];
  matchedSkills: string[];
  missingSkills: string[];
  processingTimeMs: number;
}

interface ResumePreview {
  title: string;
  fullText: string;
  sections: { title: string; content: string }[];
}

// ─── Step Indicator ───────────────────────────────────────────────────────────
function StepIndicator({ step, label, active, done }: { step: number; label: string; active: boolean; done: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div
        style={{
          width: 36,
          height: 36,
          borderRadius: "50%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 14,
          fontWeight: 700,
          transition: "all 0.4s ease",
          background: done
            ? "var(--gradient-brand)"
            : active
            ? "rgba(79,172,254,0.2)"
            : "rgba(255,255,255,0.04)",
          border: done
            ? "none"
            : active
            ? "1px solid rgba(79,172,254,0.5)"
            : "1px solid rgba(255,255,255,0.08)",
          color: done ? "#0a0f1e" : active ? "#4facfe" : "#475569",
        }}
      >
        {done ? (
          <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" />
          </svg>
        ) : (
          step
        )}
      </div>
      <span style={{ fontSize: 13, fontWeight: 600, color: active || done ? "#e2e8f0" : "#475569" }}>
        {label}
      </span>
    </div>
  );
}

// ─── Score Circle ─────────────────────────────────────────────────────────────
function ScoreCircle({ score }: { score: number }) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const color = score >= 75 ? "#34d399" : score >= 50 ? "#fbbf24" : "#f87171";

  return (
    <div style={{ position: "relative", width: 140, height: 140 }}>
      <svg width="140" height="140" style={{ transform: "rotate(-90deg)" }}>
        <circle cx="70" cy="70" r={radius} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="8" />
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 1.5s cubic-bezier(0.4,0,0.2,1)", filter: `drop-shadow(0 0 8px ${color})` }}
        />
      </svg>
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <span style={{ fontSize: 28, fontWeight: 800, color, lineHeight: 1 }}>{score}</span>
        <span style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>MATCH %</span>
      </div>
    </div>
  );
}

// ─── Skill Badge ──────────────────────────────────────────────────────────────
function SkillBadge({ label, type }: { label: string; type: "matched" | "missing" | "change" }) {
  const icons = {
    matched: "✓",
    missing: "✗",
    change: "→",
  };
  return (
    <span className={`skill-badge ${type}`}>
      <span>{icons[type]}</span>
      {label}
    </span>
  );
}

// ─── Processing Steps Animation ───────────────────────────────────────────────
const PROCESSING_STEPS = [
  "Fetching your resume from Google Docs...",
  "Analyzing job description with Gemini AI...",
  "Identifying skill matches and gaps...",
  "Rewriting profile summary...",
  "Optimizing for ATS keywords...",
  "Creating tailored Google Doc copy...",
  "Finalizing your personalized resume...",
];

function ProcessingIndicator({ visible }: { visible: boolean }) {
  const [stepIdx, setStepIdx] = useState(0);
  const [dots, setDots] = useState(".");

  useEffect(() => {
    if (!visible) return;
    setStepIdx(0);
    const stepTimer = setInterval(() => setStepIdx((p) => Math.min(p + 1, PROCESSING_STEPS.length - 1)), 3000);
    const dotsTimer = setInterval(() => setDots((d) => (d.length >= 3 ? "." : d + ".")), 500);
    return () => {
      clearInterval(stepTimer);
      clearInterval(dotsTimer);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      className="glass-card animate-fade-in"
      style={{ padding: "48px", textAlign: "center", marginTop: 24 }}
    >
      {/* Animated AI Brain */}
      <div style={{ marginBottom: 32, position: "relative", display: "inline-block" }}>
        <div
          style={{
            width: 80,
            height: 80,
            borderRadius: "50%",
            background: "var(--gradient-brand-subtle)",
            border: "2px solid rgba(79,172,254,0.3)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto",
          }}
          className="animate-pulse-glow"
        >
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none">
            <path
              d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2z"
              stroke="url(#g1)"
              strokeWidth="1.5"
              fill="none"
            />
            <path
              d="M8 12h8M12 8v8"
              stroke="url(#g2)"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <defs>
              <linearGradient id="g1" x1="0" y1="0" x2="24" y2="24">
                <stop stopColor="#4facfe" />
                <stop offset="1" stopColor="#a78bfa" />
              </linearGradient>
              <linearGradient id="g2" x1="0" y1="0" x2="24" y2="24">
                <stop stopColor="#4facfe" />
                <stop offset="1" stopColor="#a78bfa" />
              </linearGradient>
            </defs>
          </svg>
        </div>
        {/* Orbiting dots */}
        {[0, 120, 240].map((deg, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              width: 8,
              height: 8,
              borderRadius: "50%",
              background: "var(--gradient-brand)",
              top: "50%",
              left: "50%",
              transformOrigin: "0 0",
              transform: `rotate(${deg}deg) translateX(46px) translateY(-4px)`,
              animation: `spin 3s linear ${i * 0.5}s infinite`,
            }}
          />
        ))}
      </div>

      <h3
        style={{
          fontSize: 20,
          fontWeight: 700,
          marginBottom: 12,
          background: "var(--gradient-brand)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
        }}
      >
        Gemini AI is tailoring your resume{dots}
      </h3>

      <p style={{ color: "#64748b", fontSize: 14, marginBottom: 32 }}>
        {PROCESSING_STEPS[stepIdx]}
      </p>

      {/* Step progress */}
      <div style={{ display: "flex", flexDirection: "column", gap: 8, maxWidth: 320, margin: "0 auto" }}>
        {PROCESSING_STEPS.map((step, i) => (
          <div
            key={i}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              opacity: i <= stepIdx ? 1 : 0.25,
              transition: "opacity 0.5s ease",
            }}
          >
            <div
              style={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                background: i < stepIdx ? "#34d399" : i === stepIdx ? "#4facfe" : "rgba(255,255,255,0.1)",
                flexShrink: 0,
                transition: "background 0.3s ease",
              }}
            />
            <span style={{ fontSize: 12, color: i <= stepIdx ? "#94a3b8" : "#334155", textAlign: "left" }}>
              {step}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Result Panel ─────────────────────────────────────────────────────────────
function ResultPanel({ result }: { result: TailorResult }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Header Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "140px 1fr",
          gap: 20,
        }}
        className="animate-fade-in-up"
      >
        {/* Score */}
        <div className="glass-card" style={{ padding: 20, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <ScoreCircle score={result.matchScore} />
        </div>

        {/* Summary */}
        <div className="glass-card" style={{ padding: 20 }}>
          <div className="section-label" style={{ marginBottom: 10 }}>AI Analysis Summary</div>
          <p style={{ color: "#94a3b8", fontSize: 14, lineHeight: 1.7 }}>{result.summary}</p>
          <div style={{ marginTop: 16, display: "flex", gap: 10, flexWrap: "wrap" }}>
            <div
              style={{
                padding: "6px 14px",
                borderRadius: 8,
                background: "rgba(52,211,153,0.1)",
                border: "1px solid rgba(52,211,153,0.2)",
                fontSize: 12,
                color: "#34d399",
                fontWeight: 600,
              }}
            >
              ⚡ {(result.processingTimeMs / 1000).toFixed(1)}s processing time
            </div>
          </div>
        </div>
      </div>

      {/* Skills Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }} className="animate-fade-in-up delay-100">
        {/* Matched */}
        <div className="glass-card" style={{ padding: 20 }}>
          <div className="section-label" style={{ marginBottom: 12, color: "rgba(52,211,153,0.7)" }}>
            ✓ Matched Skills ({result.matchedSkills.length})
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {result.matchedSkills.map((s) => (
              <SkillBadge key={s} label={s} type="matched" />
            ))}
            {result.matchedSkills.length === 0 && (
              <span style={{ fontSize: 13, color: "#475569" }}>None identified</span>
            )}
          </div>
        </div>

        {/* Missing */}
        <div className="glass-card" style={{ padding: 20 }}>
          <div className="section-label" style={{ marginBottom: 12, color: "rgba(248,113,113,0.7)" }}>
            ✗ Skills to Develop ({result.missingSkills.length})
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {result.missingSkills.map((s) => (
              <SkillBadge key={s} label={s} type="missing" />
            ))}
            {result.missingSkills.length === 0 && (
              <span style={{ fontSize: 13, color: "#22c55e" }}>Perfect match! No gaps.</span>
            )}
          </div>
        </div>
      </div>

      {/* Key Changes */}
      {result.keyChanges.length > 0 && (
        <div className="glass-card animate-fade-in-up delay-200" style={{ padding: 20 }}>
          <div className="section-label" style={{ marginBottom: 12 }}>→ Key Changes Made</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {result.keyChanges.map((change, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  gap: 10,
                  padding: "10px 14px",
                  background: "rgba(79,172,254,0.05)",
                  borderRadius: 8,
                  border: "1px solid rgba(79,172,254,0.1)",
                  fontSize: 13,
                  color: "#94a3b8",
                }}
              >
                <span style={{ color: "#4facfe", fontWeight: 700, flexShrink: 0 }}>{i + 1}.</span>
                {change}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CTA - Open Document */}
      <div
        className="glass-card animate-fade-in-up delay-300"
        style={{
          padding: 24,
          textAlign: "center",
          background: "var(--gradient-brand-subtle)",
          borderColor: "rgba(79,172,254,0.25)",
        }}
      >
        <div style={{ fontSize: 32, marginBottom: 8 }}>🎉</div>
        <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Your tailored resume is ready!</h3>
        <p style={{ fontSize: 13, color: "#64748b", marginBottom: 20 }}>
          A new Google Doc has been created with your AI-tailored resume. Open it to review and download.
        </p>
        <a
          href={result.documentUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-brand"
          style={{ textDecoration: "none" }}
          id="open-google-doc-btn"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6zm-1 1.5L18.5 9H13V3.5zM6 20V4h5v7h7v9H6z"/>
          </svg>
          Open in Google Docs
        </a>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function HomePage() {
  const [jobDescription, setJobDescription] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [company, setCompany] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TailorResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resumePreview, setResumePreview] = useState<ResumePreview | null>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const resultRef = useRef<HTMLDivElement>(null);

  // Fetch resume preview on mount
  useEffect(() => {
    fetch("/api/resume")
      .then((r) => r.json())
      .then((d) => {
        if (d.success) setResumePreview(d.data);
      })
      .catch(() => {}); // non-critical
  }, []);

  const handleTailor = async () => {
    if (!jobDescription.trim() || jobDescription.length < 50) {
      setError("Please enter a job description (at least 50 characters).");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);
    setCurrentStep(1);

    try {
      const response = await fetch("/api/tailor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobDescription, jobTitle, company }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error ?? "Failed to tailor resume");
      }

      setResult(data.data);
      setCurrentStep(2);
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    } catch (err) {
      const rawError = err instanceof Error ? err.message : "Something went wrong. Please try again.";
      // User-friendly message for rate limit errors
      const isRateLimit = rawError.includes('429') || rawError.toLowerCase().includes('quota') || rawError.toLowerCase().includes('rate limit');
      const retryMatch = rawError.match(/retry in (\d+)/i);
      const retrySeconds = retryMatch ? parseInt(retryMatch[1]) : null;
      
      if (isRateLimit) {
        setError(`⏱ Gemini API rate limit reached${retrySeconds ? ` — please wait ${retrySeconds} seconds and try again` : '. Please wait a moment and try again'}. (Free tier: 15 req/min)`);
      } else {
        setError(rawError);
      }
      setCurrentStep(0);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        padding: "0 20px",
        position: "relative",
        zIndex: 1,
      }}
    >
      {/* Header */}
      <header
        style={{
          maxWidth: 1100,
          margin: "0 auto",
          padding: "40px 0 32px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: "var(--gradient-brand)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "var(--glow-brand)",
            }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path d="M9 12h6M9 16h6M17 21H7a2 2 0 01-2-2V5a2 2 0 012-2h6l4 4v12a2 2 0 01-2 2z" stroke="#0a0f1e" strokeWidth="2" strokeLinecap="round"/>
              <path d="M13 3v4h4" stroke="#0a0f1e" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </div>
          <div>
            <h1 style={{ fontSize: 20, fontWeight: 800, lineHeight: 1 }}>
              <span className="gradient-text">Resume</span>
              <span style={{ color: "#475569", fontWeight: 400 }}>AI</span>
            </h1>
            <p style={{ fontSize: 11, color: "#475569", fontWeight: 500, letterSpacing: "0.05em" }}>
              POWERED BY GEMINI 2.0
            </p>
          </div>
        </div>

        {resumePreview && (
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                background: "#34d399",
                boxShadow: "0 0 8px #34d399",
              }}
            />
            <span style={{ fontSize: 12, color: "#64748b" }}>Resume loaded: </span>
            <span style={{ fontSize: 12, color: "#94a3b8", fontWeight: 600 }}>{resumePreview.title}</span>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section style={{ maxWidth: 1100, margin: "0 auto 48px", textAlign: "center" }}>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "6px 16px",
            borderRadius: 100,
            background: "rgba(79,172,254,0.1)",
            border: "1px solid rgba(79,172,254,0.2)",
            marginBottom: 20,
            fontSize: 12,
            fontWeight: 600,
            color: "#4facfe",
          }}
        >
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#4facfe", display: "inline-block" }} />
          AI-Powered Resume Optimization
        </div>

        <h2
          style={{
            fontSize: "clamp(28px, 5vw, 52px)",
            fontWeight: 800,
            lineHeight: 1.15,
            marginBottom: 16,
          }}
        >
          Tailor Your Resume to{" "}
          <span className="gradient-text">Any Job</span>
          <br />
          in Seconds
        </h2>

        <p style={{ fontSize: 16, color: "#64748b", maxWidth: 520, margin: "0 auto" }}>
          Paste a job description. Gemini AI analyzes the JD, tailors your resume, and creates a new
          Google Docs copy — optimized for ATS and human readers.
        </p>

        {/* Steps */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 20,
            marginTop: 32,
            flexWrap: "wrap",
          }}
        >
          <StepIndicator step={1} label="Paste JD" active={currentStep === 0} done={currentStep > 0} />
          <div style={{ width: 40, height: 1, background: "var(--color-border)" }} />
          <StepIndicator step={2} label="AI Tailors" active={currentStep === 1} done={currentStep > 1} />
          <div style={{ width: 40, height: 1, background: "var(--color-border)" }} />
          <StepIndicator step={3} label="Get Doc" active={currentStep === 2} done={false} />
        </div>
      </section>

      {/* Main Content */}
      <div
        style={{
          maxWidth: 1100,
          margin: "0 auto",
          display: "grid",
          gridTemplateColumns: result ? "1fr 1fr" : "1fr",
          gap: 24,
          alignItems: "start",
        }}
      >
        {/* Input Panel */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Job Metadata */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: "#64748b", display: "block", marginBottom: 8 }}>
                Job Title (optional)
              </label>
              <input
                id="job-title-input"
                className="input-field"
                placeholder="e.g. Senior Backend Engineer"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                style={{ resize: "none", minHeight: "unset", padding: "12px 16px" }}
              />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: "#64748b", display: "block", marginBottom: 8 }}>
                Company (optional)
              </label>
              <input
                id="company-input"
                className="input-field"
                placeholder="e.g. Google, Stripe"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                style={{ resize: "none", minHeight: "unset", padding: "12px 16px" }}
              />
            </div>
          </div>

          {/* JD Input */}
          <div className="glass-card" style={{ padding: 20 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
              <div>
                <div className="section-label">Job Description *</div>
                <p style={{ fontSize: 12, color: "#475569", marginTop: 2 }}>
                  Paste the full JD for best results
                </p>
              </div>
              <span
                style={{
                  fontSize: 11,
                  color: jobDescription.length >= 50 ? "#34d399" : "#64748b",
                  transition: "color 0.3s ease",
                }}
              >
                {jobDescription.length} chars {jobDescription.length >= 50 ? "✓" : "(min 50)"}
              </span>
            </div>
            <textarea
              id="job-description-textarea"
              className="input-field"
              placeholder="Paste the full job description here...

Example:
We are looking for a Senior Backend Engineer with 5+ years of experience in Node.js, TypeScript, and microservices architecture. You will design scalable APIs, work with PostgreSQL and Redis, and deploy on AWS using Docker and Kubernetes..."
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              rows={12}
              style={{ minHeight: 280 }}
            />
          </div>

          {/* Error */}
          {error && (
            <div
              className="animate-fade-in"
              style={{
                padding: "14px 18px",
                background: "rgba(248,113,113,0.08)",
                border: "1px solid rgba(248,113,113,0.2)",
                borderRadius: 10,
                fontSize: 13,
                color: "#f87171",
                display: "flex",
                gap: 10,
                alignItems: "flex-start",
              }}
            >
              <span style={{ flexShrink: 0 }}>⚠</span>
              {error}
            </div>
          )}

          {/* Submit */}
          <button
            id="tailor-resume-btn"
            className="btn-brand"
            onClick={handleTailor}
            disabled={loading || jobDescription.length < 50}
            style={{ width: "100%", padding: "16px", fontSize: 16 }}
          >
            {loading ? (
              <>
                <svg className="animate-spin" width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeOpacity="0.25" />
                  <path d="M12 2a10 10 0 010 20" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                </svg>
                Processing...
              </>
            ) : (
              <>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" fill="rgba(10,15,30,0.2)" />
                </svg>
                Tailor My Resume with AI
              </>
            )}
          </button>

          {/* Processing indicator */}
          <ProcessingIndicator visible={loading} />

          {/* Resume Preview */}
          {resumePreview && !loading && !result && (
            <div className="glass-card" style={{ padding: 20 }}>
              <div className="section-label" style={{ marginBottom: 12 }}>Current Resume Preview</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {resumePreview.sections.slice(0, 4).map((section) => (
                  <div
                    key={section.title}
                    style={{
                      padding: "8px 12px",
                      background: "rgba(255,255,255,0.02)",
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  >
                    <span style={{ color: "#4facfe", fontWeight: 700 }}>{section.title}</span>
                    <span style={{ color: "#374151", marginLeft: 6 }}>
                      — {section.content.substring(0, 60).trim()}...
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Result Panel */}
        {result && (
          <div ref={resultRef}>
            <ResultPanel result={result} />
          </div>
        )}
      </div>

      {/* Footer */}
      <footer
        style={{
          maxWidth: 1100,
          margin: "60px auto 32px",
          textAlign: "center",
          borderTop: "1px solid rgba(255,255,255,0.04)",
          paddingTop: 24,
        }}
      >
        <p style={{ fontSize: 12, color: "#1e293b" }}>
          Built with Next.js · Gemini AI · Google Docs API
        </p>
      </footer>
    </main>
  );
}
