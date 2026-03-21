/**
 * Gemini AI Service (Singleton)
 * 
 * Abstraction layer for Google Gemini AI API interactions.
 * Handles resume tailoring based on job descriptions.
 * 
 * Authentication:
 * - Primary: GEMINI_API_KEY (from Google AI Studio)
 * - Fallback: Uses Google OAuth2 access token (refreshed from credentials)
 * 
 * Docs: https://ai.google.dev/gemini-api/docs
 */

import { GoogleGenerativeAI, GenerateContentResult, GenerativeModel } from '@google/generative-ai';
import { google, Auth } from 'googleapis';
import { env } from '@/lib/env';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface TailorResumeInput {
  resumeText: string;
  jobDescription: string;
  candidateName?: string;
}

export interface TailoredResumeResult {
  tailoredText: string;
  summary: string;
  matchScore: number;
  keyChanges: string[];
  missingSkills: string[];
  matchedSkills: string[];
}

// ─── Service ──────────────────────────────────────────────────────────────────

/**
 * Singleton service for Gemini AI operations.
 * Encapsulates all prompt engineering and response parsing.
 */
export class GeminiService {
  private static instance: GeminiService;
  private genAI: GoogleGenerativeAI | null = null;
  private oauth2Client: Auth.OAuth2Client | null = null;

  private constructor() {
    /**
     * External Integration: Google Gemini AI
     * 
     * If GEMINI_API_KEY is set, uses direct API key authentication.
     * If not, falls back to OAuth2 token (same credentials as Google Docs access).
     * 
     * API Key: https://aistudio.google.com/app/apikey
     * OAuth2 Docs: https://cloud.google.com/docs/authentication/token-types
     */
    if (env.gemini.apiKey) {
      this.genAI = new GoogleGenerativeAI(env.gemini.apiKey);
    }
  }

  public static getInstance(): GeminiService {
    if (!GeminiService.instance) {
      GeminiService.instance = new GeminiService();
    }
    return GeminiService.instance;
  }

  // ─── Public Methods ────────────────────────────────────────────────────────

  /**
   * Core AI method: Tailor resume text to match a job description.
   */
  async tailorResume(input: TailorResumeInput): Promise<TailoredResumeResult> {
    const model = await this.getModel();
    const analysisResult = await this.analyzeJDAndResume(model, input);

    const tailoredText = await this.generateTailoredResume(model, input, analysisResult);

    return {
      tailoredText,
      summary: analysisResult.summary,
      matchScore: analysisResult.matchScore,
      keyChanges: analysisResult.keyChanges,
      missingSkills: analysisResult.missingSkills,
      matchedSkills: analysisResult.matchedSkills,
    };
  }

  // ─── Private Methods ───────────────────────────────────────────────────────

  /**
   * Get the Gemini model instance, handling both API key and OAuth2 auth.
   */
  private async getModel() {
    if (this.genAI) {
      return this.genAI.getGenerativeModel({ model: env.gemini.model });
    }

    // Fallback: Use OAuth2 access token (refresh from stored credentials)
    const auth = new google.auth.OAuth2(
      env.google.clientId,
      env.google.clientSecret
    );
    auth.setCredentials({ refresh_token: env.google.refreshToken });
    const tokenResponse = await auth.getAccessToken();
    const accessToken = tokenResponse.token;

    if (!accessToken) throw new Error('Failed to get access token for Gemini');

    const genAI = new GoogleGenerativeAI(accessToken);
    return genAI.getGenerativeModel({ model: env.gemini.model });
  }

  /**
   * Step 1: Analyze JD vs resume. Returns structured JSON analysis.
   */
  private async analyzeJDAndResume(
    model: ReturnType<GoogleGenerativeAI['getGenerativeModel']>,
    input: TailorResumeInput
  ) {
    const prompt = `You are an expert resume coach and ATS optimization specialist.

Analyze the following resume against the job description and return a JSON response.

JOB DESCRIPTION:
${input.jobDescription}

RESUME:
${input.resumeText}

Return ONLY valid JSON in this exact format (no markdown, no backticks):
{
  "matchScore": <number 0-100>,
  "summary": "<2-3 sentence analysis of fit>",
  "matchedSkills": ["<skill1>", "<skill2>"],
  "missingSkills": ["<skill1>", "<skill2>"],
  "keyChanges": ["<change 1>", "<change 2>", "<change 3>"],
  "jdKeywords": ["<keyword1>", "<keyword2>"],
  "targetRole": "<role title from JD>",
  "company": "<company name if mentioned>"
}`;

    const result: GenerateContentResult = await model.generateContent(prompt);
    const text = result.response.text();
    return this.parseJsonResponse<{
      matchScore: number;
      summary: string;
      matchedSkills: string[];
      missingSkills: string[];
      keyChanges: string[];
      jdKeywords: string[];
      targetRole: string;
      company: string;
    }>(text);
  }

  /**
   * Step 2: Generate tailored resume text using analysis data.
   */
  private async generateTailoredResume(
    model: ReturnType<GoogleGenerativeAI['getGenerativeModel']>,
    input: TailorResumeInput,
    analysis: Awaited<ReturnType<GeminiService['analyzeJDAndResume']>>
  ): Promise<string> {
    const prompt = `You are an expert resume writer specializing in ATS optimization.

Rewrite and tailor the resume below to perfectly match the job description.

JOB DESCRIPTION:
${input.jobDescription}

ORIGINAL RESUME:
${input.resumeText}

ANALYSIS:
- Target Role: ${analysis.targetRole}
- Match Score: ${analysis.matchScore}%
- Keywords to include: ${analysis.jdKeywords.join(', ')}
- Missing skills to address: ${analysis.missingSkills.join(', ')}

STRICT RULES:
1. Keep ALL factual information (companies, dates, education, actual achievements) EXACTLY the same
2. DO NOT invent experience or skills which not related to experience and current skills the candidate doesn't have
3. Rewrite the PROFILE/SUMMARY section to directly target this role
4. Reorder bullet points to put most relevant ones first
5. Naturally incorporate JD keywords where they genuinely fit existing experience
6. Keep existing quantified achievements (percentages, numbers)
7. Mirror language from the JD where it accurately describes the candidate's experience
8. Maintain the same resume structure and section headers
9. add skills desing and heading more related to common keywords
Return ONLY the complete tailored resume text, no explanations, no metadata, no formatting markers.`;
    const result = await model.generateContent(prompt);
    return result.response.text();
  }

  /** Parse Gemini JSON response - handle markdown code blocks if present. */
  private parseJsonResponse<T>(text: string): T {
    const cleaned = text
      .replace(/```json\n?/g, '')
      .replace(/```\n?/g, '')
      .trim();
    return JSON.parse(cleaned) as T;
  }
}
