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
    const doc = await this.docs.documents.get({ documentId });
    const sectionHeaders = ['PROFILE', 'SKILLS', 'PROFESSIONAL EXPERIENCE', 'RELEVANT WORKS', 'OPENSOURCE', 'EDUCATION', 'EDUCATIONAL EXPERIENCE'];

    // 1. Extract new content into matched sections
    const newSections = this.parseSections(newContent);
    const newSectionsMap = new Map(newSections.map(s => [s.title, s.content]));

    // 2. Locate blocks in Google Doc
    const blocks: { text: string; startIndex: number; endIndex: number }[] = [];
    const extractBlockText = (elements: docs_v1.Schema$StructuralElement[]) => {
      let text = '';
      for (const el of elements || []) {
        if (el.paragraph) {
          text += el.paragraph.elements?.map(e => e.textRun ? (e.textRun.content || '') : '').join('') || '';
        }
      }
      return text;
    };

    const processElements = (elements: docs_v1.Schema$StructuralElement[]) => {
      for (const el of elements || []) {
        if (el.paragraph) {
          blocks.push({
            text: extractBlockText([el]),
            startIndex: el.startIndex ?? 0,
            endIndex: (el.endIndex ?? 0) - 1, 
          });
        } else if (el.table) {
          for (const row of el.table.tableRows ?? []) {
            for (const cell of row.tableCells ?? []) {
              const contentElements = cell.content || [];
              if (contentElements.length > 0) {
                blocks.push({
                  text: extractBlockText(contentElements),
                  startIndex: contentElements[0].startIndex ?? 0,
                  endIndex: (contentElements[contentElements.length - 1].endIndex ?? 1) - 1,
                });
              }
              // Do NOT recurse into cell.content to avoid duplicate sub-blocks!
            }
          }
        }
      }
    };

    // Extract blocks
    processElements(doc.data.body?.content ?? []);

    // 3. Match blocks against section headers
    interface SectionRange {
      title: string;
      startIndex: number;
      endIndex: number;
    }
    const sectionRanges: SectionRange[] = [];
    let pendingHeader: string | null = null;

    for (const block of blocks) {
      const text = block.text;
      const upperText = text.trim().toUpperCase();

      if (pendingHeader) {
        if (upperText.length > 0) {
          sectionRanges.push({
            title: pendingHeader,
            startIndex: block.startIndex,
            endIndex: block.endIndex,
          });
          pendingHeader = null;
        }
        continue;
      }

      const matchedHeader = sectionHeaders.find(h => upperText.startsWith(h));
      if (matchedHeader) {
        if (upperText.length <= matchedHeader.length + 15) {
          // Header is alone in the block
          pendingHeader = matchedHeader;
        } else {
          // Content is in the same block, after the header
          const headerIdx = text.toUpperCase().indexOf(matchedHeader) + matchedHeader.length;
          const lineBreakIdx = text.indexOf('\n', headerIdx);
          const contentStartOffset = lineBreakIdx !== -1 ? lineBreakIdx + 1 : headerIdx;
          
          sectionRanges.push({
            title: matchedHeader,
            startIndex: block.startIndex + contentStartOffset,
            endIndex: block.endIndex,
          });
        }
      }
    }

    // 4. Create batch update requests in reverse order to prevent index shifting
    const requests: docs_v1.Schema$Request[] = [];
    sectionRanges.sort((a, b) => b.startIndex - a.startIndex);

    for (const range of sectionRanges) {
      if (range.endIndex <= range.startIndex) continue; // Invalid range
      
      const newText = newSectionsMap.get(range.title);
      if (newText !== undefined) {
        const textToInsert = newText.endsWith('\n') ? newText : newText + '\n';
        const insertedLength = textToInsert.length;

        // Insert new content FIRST. By inserting instead of deleting first,
        // the new text inherits the exact paragraph styles, fonts, and colors of the first character!
        if (textToInsert.trim()) {
          requests.push({
            insertText: {
              location: { index: range.startIndex },
              text: textToInsert,
            },
          });
        }

        // Delete old content SECOND. Shift deletion range bounds by the newly inserted length!
        requests.push({
          deleteContentRange: {
            range: { 
              startIndex: range.startIndex + insertedLength, 
              endIndex: range.endIndex + insertedLength 
            },
          },
        });
      }
    }

    // 5. Execute batch update
    if (requests.length > 0) {
      await this.docs.documents.batchUpdate({
        documentId,
        requestBody: { requests },
      });
    }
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
