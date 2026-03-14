/**
 * POST /api/tailor
 * 
 * Tailors the resume to match a given job description.
 * Creates a new Google Doc with the AI-updated content.
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ResumeService } from '@/services/ResumeService';

// ─── Input Validation Schema ──────────────────────────────────────────────────

const TailorRequestSchema = z.object({
  jobDescription: z.string().min(50, 'Job description must be at least 50 characters'),
  jobTitle: z.string().optional(),
  company: z.string().optional(),
});

// ─── Route Handler ────────────────────────────────────────────────────────────

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Input validation
    const parsed = TailorRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid input', details: parsed.error.errors },
        { status: 400 }
      );
    }

    const resumeService = ResumeService.getInstance();
    console.log({ resumeService })
    const result = await resumeService.tailorResumeToJD(parsed.data);
    console.log({ result })
    return NextResponse.json({ success: true, data: result }, { status: 200 });

  } catch (error) {
    console.error('[POST /api/tailor] Error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
