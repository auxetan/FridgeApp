// ⚠️ SECURITY: EXPO_PUBLIC_* env vars are bundled into the client — exposed to anyone
// who inspects the JS bundle. For production, proxy these calls through a backend
// (Supabase Edge Function, Cloudflare Worker, etc.) that holds the real key.
const OPENAI_API_KEY = process.env.EXPO_PUBLIC_OPENAI_API_KEY ?? '';
const BASE_URL = 'https://api.openai.com/v1';
const REQUEST_TIMEOUT_MS = 45_000;

async function openaiRequest(endpoint: string, body: object): Promise<unknown> {
  if (!OPENAI_API_KEY) {
    throw new Error('OpenAI API key missing. Set EXPO_PUBLIC_OPENAI_API_KEY in .env.');
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`OpenAI API error ${response.status}: ${error.slice(0, 200)}`);
    }

    return response.json();
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('La requête a expiré. Vérifie ta connexion et réessaie.');
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function chatCompletion(
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string | Array<unknown> }>,
  model = 'gpt-4o',
  maxTokens = 4000
): Promise<string> {
  const result = await openaiRequest('/chat/completions', {
    model,
    messages,
    max_tokens: maxTokens,
    temperature: 0.7,
    response_format: { type: 'json_object' },
  }) as { choices: Array<{ message: { content: string } }> };

  return result.choices[0]?.message?.content ?? '';
}

export async function visionCompletion(
  imageBase64: string,
  prompt: string
): Promise<string> {
  const result = await openaiRequest('/chat/completions', {
    model: 'gpt-4o',
    messages: [
      {
        role: 'user',
        content: [
          { type: 'text', text: prompt },
          {
            type: 'image_url',
            image_url: {
              url: `data:image/jpeg;base64,${imageBase64}`,
              detail: 'high',
            },
          },
        ],
      },
    ],
    max_tokens: 2000,
    response_format: { type: 'json_object' },
  }) as { choices: Array<{ message: { content: string } }> };

  return result.choices[0]?.message?.content ?? '';
}
