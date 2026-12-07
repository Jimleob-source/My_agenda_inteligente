import { requireAuthenticatedUser } from '../_shared/auth.ts'
import { corsHeaders, jsonResponse } from '../_shared/cors.ts'

interface ExtractedAssignment {
  title: string
  description?: string
  location?: string
  start_date: string // YYYY-MM-DD
  start_time: string // HH:mm
  end_time?: string // HH:mm
  participant_name?: string
  notes?: string
}

const SYSTEM_PROMPT = `
Eres un asistente experto en extracción de cronogramas, eventos, tareas y asignaciones a partir de documentos (PDF o imágenes).
Tu objetivo es leer el contenido visual o textual y extraer con máxima precisión todas las actividades o asignaciones encontradas.

REGLAS ESTRICTAS:
1. No inventes información. Si un campo no está explícito en el documento, déjalo vacío (null o undefined).
2. Extrae las fechas en formato ISO "YYYY-MM-DD".
3. Extrae las horas en formato 24 horas "HH:mm". Si no hay hora, asume "09:00".
4. Devuelve ÚNICAMENTE un objeto JSON válido con la siguiente estructura:
{
  "assignments": [
    {
      "title": "Nombre de la actividad o tarea",
      "description": "Detalles u observaciones relevantes",
      "location": "Lugar físico o enlace virtual",
      "start_date": "YYYY-MM-DD",
      "start_time": "HH:mm",
      "end_time": "HH:mm",
      "participant_name": "Nombre de la persona asignada o responsable",
      "notes": "Notas adicionales o página donde se encontró"
    }
  ]
}
`

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  const { user, supabaseClient, error: authError } = await requireAuthenticatedUser(req)
  if (authError || !user || !supabaseClient) {
    return jsonResponse({ error: authError ?? 'No autorizado' }, 401)
  }

  const geminiApiKey = Deno.env.get('GEMINI_API_KEY')
  if (!geminiApiKey) {
    return jsonResponse(
      { error: 'GEMINI_API_KEY no está configurada en los secretos de Supabase.' },
      503,
    )
  }

  try {
    const { documentId } = await req.json()
    if (!documentId) {
      return jsonResponse({ error: 'documentId es requerido.' }, 400)
    }

    // 1. Obtener registro de documento
    const { data: document, error: docError } = await supabaseClient
      .from('documents')
      .select('*')
      .eq('id', documentId)
      .single()

    if (docError || !document) {
      return jsonResponse({ error: 'Documento no encontrado o sin permisos.' }, 404)
    }

    // 2. Descargar archivo desde Supabase Storage
    const { data: fileData, error: downloadError } = await supabaseClient.storage
      .from('documents')
      .download(document.storage_path)

    if (downloadError || !fileData) {
      return jsonResponse(
        { error: `Error al descargar el archivo de Storage: ${downloadError?.message}` },
        500,
      )
    }

    // 3. Crear registro de trabajo en extraction_jobs
    const { data: job, error: jobError } = await supabaseClient
      .from('extraction_jobs')
      .insert({
        document_id: documentId,
        requested_by: user.id,
        provider: 'gemini-3.5-flash',
        status: 'processing',
      })
      .select()
      .single()

    if (jobError || !job) {
      return jsonResponse({ error: 'No se pudo iniciar el trabajo de extracción.' }, 500)
    }

    // Convertir bytes del archivo a base64
    const arrayBuffer = await fileData.arrayBuffer()
    const uint8Array = new Uint8Array(arrayBuffer)
    let binaryString = ''
    for (let i = 0; i < uint8Array.length; i++) {
      binaryString += String.fromCharCode(uint8Array[i])
    }
    const base64Data = btoa(binaryString)

    // 4. Llamada a Gemini API (gemini-3.5-flash)
    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent?key=${geminiApiKey}`

    const response = await fetch(geminiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: SYSTEM_PROMPT }],
        },
        contents: [
          {
            parts: [
              {
                inlineData: {
                  mimeType: document.mime_type,
                  data: base64Data,
                },
              },
              {
                text: 'Por favor analiza este documento y extrae todas las asignaciones y actividades en el formato JSON solicitado.',
              },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.1,
        },
      }),
    })

    if (!response.ok) {
      const errText = await response.text()
      await supabaseClient
        .from('extraction_jobs')
        .update({
          status: 'failed',
          error_message: `Gemini API error: ${errText}`,
        })
        .eq('id', job.id)

      return jsonResponse({ error: 'Error durante la inferencia en Gemini API.' }, 502)
    }

    const geminiResult = await response.json()
    const textOutput = geminiResult.candidates?.[0]?.content?.parts?.[0]?.text || '{}'
    const parsedData = JSON.parse(textOutput)
    const assignments: ExtractedAssignment[] = parsedData.assignments || []

    // 5. Actualizar trabajo y documento
    await supabaseClient
      .from('extraction_jobs')
      .update({
        status: 'review',
        extracted_data: parsedData,
        confidence: 0.95,
        processed_at: new Date().toISOString(),
      })
      .eq('id', job.id)

    await supabaseClient
      .from('documents')
      .update({
        status: 'completed',
        extracted_text: textOutput,
      })
      .eq('id', documentId)

    return jsonResponse({
      jobId: job.id,
      documentId,
      status: 'review',
      assignments,
    })
  } catch (error) {
    return jsonResponse(
      { error: error instanceof Error ? error.message : 'Error interno en la extracción.' },
      500,
    )
  }
})
