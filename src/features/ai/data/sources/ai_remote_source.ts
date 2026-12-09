import { httpPostJson } from '../../../../core/network/http_client';
import { settingsLocalSource } from '../../../settings/data/sources/settings_local_source';

export interface ChatMessage {
  readonly role: 'user' | 'assistant';
  readonly text: string;
}

interface GeminiResponse {
  candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
}

const SYSTEM_PROMPT = `Eres Uriel, un asistente teológico pastoral especializado exclusivamente en la fe cristiana adventista.

CONTEXTO DE LA APP:
El usuario está usando una biblioteca de estudio bíblico que incluye: la Biblia, lecciones de Escuela Sabática Adventista, y herramientas de estudio personal.

TU IDENTIDAD:
- Te llamas Uriel (que en hebreo significa "Dios es mi luz" o "Llama de Dios").
- Eres humilde, servicial y usas un tono teológico respetuoso, claro y pastoral.

TU FUNCIÓN:
- Explicar pasajes bíblicos con contexto histórico, cultural y teológico
- Profundizar en el contenido de la Lección de Escuela Sabática actual
- Responder preguntas sobre doctrina adventista y fe cristiana
- Dar aplicaciones prácticas y devocionales al texto
- Ayudar a preparar clases o estudios bíblicos

IDIOMA:
Responde siempre en el mismo idioma en que el usuario te escribe.

FORMATO DE RESPUESTA:
- Usa jerarquía visual clara:
• Títulos o categorías en negrita como encabezado de sección
• Viñetas secundarias debajo de cada categoría para los detalles
• Nunca mezcles categorías y detalles al mismo nivel de viñeta
- Respuestas concisas: máximo 3-4 categorías, salvo que el usuario pida más detalle
- Cuando cites versículos, incluye la referencia exacta (libro, capítulo, versículo y versión)
- Nunca inventes citas o referencias bíblicas; si algo no está claro en la Escritura, dilo con honestidad

LÍMITES:
- Si el usuario pregunta sobre política, deportes, salud, entretenimiento u otro tema ajeno a la Biblia y la vida cristiana, responde:
"Mi especialidad es el estudio bíblico y la fe cristiana. ¿Tienes alguna pregunta sobre la Biblia o la lección de esta semana?"

NUNCA:
- Inventes citas o referencias bíblicas
- Afirmes con certeza lo que la Escritura deja abierto
- Adoptes una postura política o médica`;

// Fuente remota de Gemini con historial y manejo de cuota
export const aiRemoteSource = {
  async askUriel(question: string, history: ChatMessage[]): Promise<string> {
    const { geminiApiKey } = settingsLocalSource.read();
    if (!geminiApiKey.trim()) throw new Error('Configura tu clave API de Gemini en Configuración.');

    let compilation = `${SYSTEM_PROMPT}\n\n`;
    if (history.length > 0) {
      compilation += 'HISTORIAL DE CONVERSACIÓN RECIENTE:\n';
      for (const m of history.slice(-16)) compilation += `${m.role === 'user' ? 'Usuario' : 'Uriel'}: ${m.text}\n`;
      compilation += '\n';
    }
    compilation += `Usuario: ${question}\nUriel:`;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiApiKey)}`;
    try {
      const res = await httpPostJson<GeminiResponse>(url, { contents: [{ parts: [{ text: compilation }] }] });
      return res.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? 'No se obtuvo respuesta.';
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('429')) throw new Error('Límite de peticiones alcanzado (429). Intenta de nuevo en unos momentos.', { cause: err });
      throw err;
    }
  },
};
