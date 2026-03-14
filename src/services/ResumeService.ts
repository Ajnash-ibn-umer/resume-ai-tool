/**
 * Resume Business Logic Service (Singleton)
 * 
 * Orchestrates the resume tailoring workflow:
 * 1. Fetch source resume from Google Docs
 * 2. Use Gemini AI to tailor it to a JD
 * 3. Create a new Google Doc copy with the tailored content
 * 4. Return result with document link
 * 
 * This is the main business logic layer between API routes and external services.
 */

import { GoogleDocsService, ParsedResume } from './GoogleDocsService';
import { GeminiService, TailoredResumeResult } from './GeminiService';
import { env } from '@/lib/env';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface TailorRequest {
  jobDescription: string;
  jobTitle?: string;
  company?: string;
}

export interface TailorResponse {
  originalDocumentId: string;
  tailoredDocumentId: string;
  documentUrl: string;
  matchScore: number;
  summary: string;
  keyChanges: string[];
  matchedSkills: string[];
  missingSkills: string[];
  processingTimeMs: number;
}

// ─── Service ──────────────────────────────────────────────────────────────────

export class ResumeService {
  private static instance: ResumeService;
  private docsService: GoogleDocsService;
  private geminiService: GeminiService;

  private constructor() {
    this.docsService = GoogleDocsService.getInstance();
    this.geminiService = GeminiService.getInstance();
  }

  public static getInstance(): ResumeService {
    if (!ResumeService.instance) {
      ResumeService.instance = new ResumeService();
    }
    return ResumeService.instance;
  }

  // ─── Public Methods ────────────────────────────────────────────────────────

  /**
   * Main business flow: Tailor resume to a job description.
   * Creates a new Google Doc with the tailored version.
   */
  async tailorResumeToJD(request: TailorRequest): Promise<TailorResponse> {
    const startTime = Date.now();
    const sourceDocId = env.google.sourceDocumentId;

    // Step 1: Fetch the source resume
    const resume = await this.docsService.fetchResume(sourceDocId);

    // Step 2: AI tailoring
    const aiResult = await this.geminiService.tailorResume({
      resumeText: resume.fullText,
      jobDescription: request.jobDescription,
      candidateName: 'AJNASH.K',
    });

    // Step 3: Create a copy and update with tailored content
    const { docId, url } = await this.createTailoredDocument(sourceDocId, aiResult, request);

    return {
      originalDocumentId: sourceDocId,
      tailoredDocumentId: docId,
      documentUrl: url,
      matchScore: aiResult.matchScore,
      summary: aiResult.summary,
      keyChanges: aiResult.keyChanges,
      matchedSkills: aiResult.matchedSkills,
      missingSkills: aiResult.missingSkills,
      processingTimeMs: Date.now() - startTime,
    };
  }

  /**
   * Fetch the current resume content (for preview in UI)
   */
  async getResumePreview(): Promise<ParsedResume> {
    return this.docsService.fetchResume(env.google.sourceDocumentId);
  }

  // ─── Private Helpers ───────────────────────────────────────────────────────

  /**
   * Creates a new Google Doc copy and writes tailored content to it.
   *
   * NOTE: We use `sourceDocId` (the URL-based Drive file ID from env) rather than
   * `resume.documentId` (returned by the Docs API) because the two IDs can differ —
   * only the Drive-format ID works with the Drive files.copy endpoint.
   */
  private async createTailoredDocument(
    sourceDocId: string,
    aiResult: TailoredResumeResult,
    request: TailorRequest
  ): Promise<{ docId: string; url: string }> {
    const timestamp = new Date().toISOString().split('T')[0];
    const jobLabel = request.jobTitle ?? 'Role';
    const companyLabel = request.company ? ` - ${request.company}` : '';
    const docTitle = `AJNASH.K Resume - ${jobLabel}${companyLabel} (${timestamp})`;

    const docId = await this.docsService.copyDocument(sourceDocId, docTitle);
    // const docId = "1MpwqKzbNeWlYhWiEAfWHBUPzQynrkFa89FAXFsE64y8"
    console.log("--- udpate resume")
    await this.docsService.updateDocumentContent(docId, aiResult.tailoredText);

    console.log("---- updated")
    const url = await this.docsService.getDocumentLink(docId);
    console.log({ url })
    return { docId, url };
  }
}
