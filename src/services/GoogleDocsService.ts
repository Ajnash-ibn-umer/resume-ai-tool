/**
 * Google Docs & Drive Service (Singleton)
 * 
 * Abstraction layer for all Google Workspace API interactions.
 * Uses googleapis SDK with OAuth2 credentials stored in env vars.
 * 
 * Capabilities:
 * - Fetch document content (text extraction from complex Docs structure)
 * - Copy documents in Drive
 * - Update document content via batchUpdate
 */

import { google, docs_v1 } from 'googleapis';
import { env } from '@/lib/env';

// ─── Type Definitions ────────────────────────────────────────────────────────

export interface ResumeSection {
  title: string;
  content: string;
  rawElements?: docs_v1.Schema$ParagraphElement[];
}

export interface ParsedResume {
  documentId: string;
  title: string;
  fullText: string;
  sections: ResumeSection[];
}

// ─── Service ─────────────────────────────────────────────────────────────────

/**
 * Singleton service for Google Docs & Drive API operations.
 * All interaction with Google APIs goes through this class.
 */
export class GoogleDocsService {
  private static instance: GoogleDocsService;
  private docs: docs_v1.Docs;
  private drive: ReturnType<typeof google.drive>;

  private constructor() {
    /**
     * External Integration: Google OAuth2 Authentication
     * Uses user-level credentials (refresh token flow) obtained via `gws auth export`
     * Docs: https://developers.google.com/identity/protocols/oauth2/web-server
     */
    const auth = new google.auth.OAuth2(
      env.google.clientId,
      env.google.clientSecret
    );

    auth.setCredentials({
      refresh_token: env.google.refreshToken,
    });

    this.docs = google.docs({ version: 'v1', auth });
    this.drive = google.drive({ version: 'v3', auth });
  }

  public static getInstance(): GoogleDocsService {
    if (!GoogleDocsService.instance) {
      GoogleDocsService.instance = new GoogleDocsService();
    }
    return GoogleDocsService.instance;
  }

  // ─── Public Methods ────────────────────────────────────────────────────────

  /**
   * Fetch and parse a Google Doc into structured resume sections.
   */
  async fetchResume(documentId: string): Promise<ParsedResume> {
    console.log({ documentId })
    const doc = await this.docs.documents.get({ documentId });
    const data = doc.data;

    const fullText = this.extractText(data);
    const sections = this.parseSections(fullText);

    return {
      documentId: data.documentId ?? documentId,
      title: data.title ?? 'Resume',
      fullText,
      sections,
    };
  }

  /**
   * Create a copy of the source resume document in Google Drive.
   * Returns the new document ID.
   */
  async copyDocument(sourceId: string, newTitle: string): Promise<string> {
    const res: any = await this.drive.files.list({
      supportsAllDrives: true,
      includeItemsFromAllDrives: true,
      // q: "name = 'Copy of resume 2026 demo' and trashed = false",
      fields: 'files(id, name)',
    });
    console.log({ res })
    const sourceId2 = res.data.files[0]?.id;
    console.log({ sourceId2 })
    const response = await this.drive.files.copy({
      fileId: sourceId.trim(),
      supportsAllDrives: true,

      requestBody: { name: newTitle },
      fields: 'id, name, webViewLink',
    });
    const newFileId = response.data.id;
    if (!newFileId) throw new Error('Failed to copy document: no ID returned');
    return newFileId;
  }

  /**
   * Clear a document's body and write new text content.
   * Used to update the tailored resume copy.
   */
  async updateDocumentContent(documentId: string, newContent: string): Promise<void> {
    // First, get the current document to find the end index
    const doc = await this.docs.documents.get({ documentId });
    const endIndex = doc.data.body?.content?.reduce((max, el) => {
      const elEnd = el.endIndex ?? 0;
      return elEnd > max ? elEnd : max;
    }, 1) ?? 1;

    const requests: docs_v1.Schema$Request[] = [];

    // Delete all existing content (except the trailing newline at index 1)
    if (endIndex > 2) {
      requests.push({
        deleteContentRange: {
          range: { startIndex: 1, endIndex: endIndex - 1 },
        },
      });
    }

    // Insert new content
    requests.push({
      insertText: {
        location: { index: 1 },
        text: newContent,
      },
    });

    await this.docs.documents.batchUpdate({
      documentId,
      requestBody: { requests },
    });
  }

  /**
   * Get the web view link for a document
   */
  async getDocumentLink(documentId: string): Promise<string> {
    const response = await this.drive.files.get({
      supportsAllDrives: true,
      fileId: documentId,
      fields: 'webViewLink',
    });
    return response.data.webViewLink ?? `https://docs.google.com/document/d/${documentId}/edit`;
  }

  // ─── Private Helpers ───────────────────────────────────────────────────────

  /**
   * Extract plain text from the complex Google Docs JSON structure.
   * Handles nested tables, paragraphs, and text runs.
   */
  private extractText(doc: docs_v1.Schema$Document): string {
    let text = '';

    const processContent = (content: docs_v1.Schema$StructuralElement[]) => {
      for (const element of content) {
        if (element.paragraph) {
          text += this.extractParagraphText(element.paragraph);
        }
        if (element.table) {
          processTable(element.table);
        }
      }
    };

    const processTable = (table: docs_v1.Schema$Table) => {
      for (const row of table.tableRows ?? []) {
        for (const cell of row.tableCells ?? []) {
          processContent(cell.content ?? []);
        }
      }
    };

    processContent(doc.body?.content ?? []);
    return text;
  }

  private extractParagraphText(paragraph: docs_v1.Schema$Paragraph): string {
    let text = '';
    for (const el of paragraph.elements ?? []) {
      if (el.textRun?.content) {
        text += el.textRun.content;
      }
    }
    return text;
  }

  /**
   * Parse flat text into labeled resume sections.
   */
  private parseSections(fullText: string): ResumeSection[] {
    const sectionHeaders = ['PROFILE', 'SKILLS', 'PROFESSIONAL EXPERIENCE', 'RELEVANT WORKS', 'OPENSOURCE', 'EDUCATION', 'EDUCATIONAL EXPERIENCE'];
    const lines = fullText.split('\n');
    const sections: ResumeSection[] = [];
    let currentSection: ResumeSection = { title: 'HEADER', content: '' };

    for (const line of lines) {
      const upperLine = line.trim().toUpperCase();
      const matchedHeader = sectionHeaders.find(h => upperLine.includes(h));

      if (matchedHeader) {
        if (currentSection.content.trim()) {
          sections.push(currentSection);
        }
        currentSection = { title: matchedHeader, content: '' };
      } else {
        currentSection.content += line + '\n';
      }
    }

    if (currentSection.content.trim()) {
      sections.push(currentSection);
    }

    return sections;
  }
}
