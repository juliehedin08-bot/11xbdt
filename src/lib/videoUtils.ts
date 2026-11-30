/**
 * Video Utilities for Google Drive and YouTube embeds
 */

export function extractGoogleDriveId(url: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();

  // Pattern 1: https://drive.google.com/file/d/FILE_ID/view...
  const fileDMatch = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileDMatch && fileDMatch[1]) return fileDMatch[1];

  // Pattern 2: https://drive.google.com/open?id=FILE_ID or &id=FILE_ID
  const openIdMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (openIdMatch && openIdMatch[1]) return openIdMatch[1];

  // Pattern 3: https://drive.google.com/uc?id=FILE_ID
  const ucIdMatch = trimmed.match(/\/uc\?(?:.*&)?id=([a-zA-Z0-9_-]+)/);
  if (ucIdMatch && ucIdMatch[1]) return ucIdMatch[1];

  return null;
}

export function extractYouTubeId(url: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();

  const ytMatch = trimmed.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/
  );
  if (ytMatch && ytMatch[1]) return ytMatch[1];

  return null;
}

export interface VideoEmbedResult {
  embedUrl: string;
  originalUrl: string;
  sourceType: 'drive' | 'youtube' | 'direct' | 'unknown';
  driveId?: string;
  youtubeId?: string;
}

export function getEmbedVideoUrl(url: string): VideoEmbedResult {
  if (!url) {
    return {
      embedUrl: '',
      originalUrl: '',
      sourceType: 'unknown'
    };
  }

  const trimmed = url.trim();

  // 1. Check Google Drive
  const driveId = extractGoogleDriveId(trimmed);
  if (driveId) {
    return {
      embedUrl: `https://drive.google.com/file/d/${driveId}/preview`,
      originalUrl: trimmed,
      sourceType: 'drive',
      driveId
    };
  }

  // 2. Check YouTube
  const ytId = extractYouTubeId(trimmed);
  if (ytId) {
    return {
      embedUrl: `https://www.youtube.com/embed/${ytId}`,
      originalUrl: trimmed,
      sourceType: 'youtube',
      youtubeId: ytId
    };
  }

  // 3. Fallback direct or other embed link
  return {
    embedUrl: trimmed,
    originalUrl: trimmed,
    sourceType: 'direct'
  };
}

export function isValidVideoUrl(url: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  return (
    extractGoogleDriveId(trimmed) !== null ||
    extractYouTubeId(trimmed) !== null ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://')
  );
}
