/**
 * GET /api/setup
 * 
 * Returns current setup status - checks if required credentials are configured.
 * Does NOT expose actual credential values.
 */

import { NextResponse } from 'next/server';
import { env } from '@/lib/env';

export async function GET() {
  return NextResponse.json({
    success: true,
    data: {
      googleCredentials: !!(env.google.clientId && env.google.clientSecret && env.google.refreshToken),
      geminiApiKey: !!env.gemini.apiKey,
      sourceDocumentId: env.google.sourceDocumentId,
      model: env.gemini.model,
    }
  });
}
