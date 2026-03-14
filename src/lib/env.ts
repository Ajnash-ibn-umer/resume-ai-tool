/**
 * Environment Variable Mapper
 * 
 * Central place to access and validate all environment variables.
 * All external integration configs must be accessed through this file.
 */

export const env = {
  /** Google OAuth2 credentials (from gws auth export) */
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID ?? '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? '',
    refreshToken: process.env.GOOGLE_REFRESH_TOKEN ?? '',
    /** The source resume document ID */
    sourceDocumentId: process.env.GOOGLE_SOURCE_DOC_ID ?? '1-TmiJocyGSUD9qmNvCItDFztVYg3BDsr67CmCBi5xIA',
  },
  /** Google Gemini AI API */
  gemini: {
    apiKey: process.env.GEMINI_API_KEY ?? '',
    model: process.env.GEMINI_MODEL ?? 'gemini-2.0-flash',
  },
  /** App config */
  app: {
    nodeEnv: process.env.NODE_ENV ?? 'development',
    port: parseInt(process.env.PORT ?? '3000', 10),
  },
} as const;

/**
 * Validate required environment variables at startup.
 * Throws if critical vars are missing.
 */
export function validateEnv(): void {
  const missing: string[] = [];

  if (!env.google.clientId) missing.push('GOOGLE_CLIENT_ID');
  if (!env.google.clientSecret) missing.push('GOOGLE_CLIENT_SECRET');
  if (!env.google.refreshToken) missing.push('GOOGLE_REFRESH_TOKEN');
  // GEMINI_API_KEY is optional - falls back to OAuth2 token if not set

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}
