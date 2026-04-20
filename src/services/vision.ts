import { Platform } from 'react-native';
import { visionCompletion } from './openai';
import { VISION_PROMPT } from '../config/prompts';
import { VisionResult, DetectedIngredient } from '../types/ingredient';

async function uriToBase64(uri: string): Promise<string> {
  // Data URL — strip prefix and return payload
  if (uri.startsWith('data:')) {
    const idx = uri.indexOf(',');
    return idx >= 0 ? uri.slice(idx + 1) : uri;
  }

  // Web / any platform supporting fetch + FileReader (blob: / http(s): / file:)
  if (Platform.OS === 'web' || uri.startsWith('blob:') || uri.startsWith('http')) {
    const res = await fetch(uri);
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('FileReader failed'));
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        const comma = result.indexOf(',');
        resolve(comma >= 0 ? result.slice(comma + 1) : result);
      };
      reader.readAsDataURL(blob);
    });
  }

  // Native (iOS / Android): use legacy expo-file-system for local file:// URIs
  const FileSystem = await import('expo-file-system/legacy');
  return await FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
  });
}

export async function analyzePhoto(imageUri: string): Promise<VisionResult> {
  const base64 = await uriToBase64(imageUri);

  const prompt = VISION_PROMPT();
  const raw = await visionCompletion(base64, prompt);

  try {
    const parsed = JSON.parse(raw) as VisionResult;
    if (!parsed.ingredients || !Array.isArray(parsed.ingredients)) {
      throw new Error('Invalid response format');
    }
    return parsed;
  } catch {
    throw new Error('Failed to parse vision response');
  }
}

export function visionResultToIngredients(result: VisionResult): string[] {
  return result.ingredients
    .filter(i => !i.uncertain)
    .map(i => i.name_en);
}

export function visionResultToDisplayNames(result: VisionResult, lang: 'fr' | 'en'): string[] {
  return result.ingredients
    .filter(i => !i.uncertain)
    .map(i => lang === 'fr' ? i.name_fr : i.name_en);
}
