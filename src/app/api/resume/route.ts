/**
 * GET /api/resume
 * 
 * Fetches the current resume content for preview display.
 * Returns parsed sections and full text.
 */

import { NextResponse } from 'next/server';
import { ResumeService } from '@/services/ResumeService';

export async function GET() {
  try {
    const resumeService = ResumeService.getInstance();
    const resume = await resumeService.getResumePreview();

    return NextResponse.json({ success: true, data: resume }, { status: 200 });

  } catch (error) {
    console.error('[GET /api/resume] Error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
