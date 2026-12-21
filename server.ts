import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  askRagQuestion,
  deleteRagDocument,
  ingestDocument,
  listRagDocuments,
  rebuildRagIndex,
} from './server_rag.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-helium';

const app = express();
app.use(express.json({ limit: '25mb' }));

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured. Please check Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function cleanJsonString(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  return trimmed;
}

function formatApiError(err: unknown): { status: number; message: string } {
  const message = err instanceof Error ? err.message : 'Unexpected server error.';
  if (/API_KEY_INVALID|API key not valid/i.test(message)) {
    return { status: 401, message: 'Invalid API key. Please check your GEMINI_API_KEY in Settings > Secrets.' };
  }
  if (/PERMISSION_DENIED|403/i.test(message)) {
    return { status: 403, message: 'API access denied. Please verify your API key in Settings > Secrets.' };
  }
  if (/RESOURCE_EXHAUSTED|429|quota/i.test(message)) {
    return { status: 429, message: 'AI request limit reached. Please wait a moment and try again.' };
  }
  if (/GEMINI_API_KEY is not configured/i.test(message)) {
    return { status: 500, message };
  }
  return { status: 500, message };
}

async function runWithRetry<T>(fn: () => Promise<T>, retries = 1): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (retries <= 0) throw err;
    const msg = err instanceof Error ? err.message : '';
    if (/429|RESOURCE_EXHAUSTED|ECONNRESET|timeout|503/i.test(msg)) {
      await new Promise((r) => setTimeout(r, 900));
      return runWithRetry(fn, retries - 1);
    }
    throw err;
  }
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// 1. AI Quiz Generator
app.post('/api/ai/quiz', async (req, res) => {
  try {
    const topic = String(req.body?.topic ?? '').trim();
    const difficulty = String(req.body?.difficulty ?? 'Medium').trim();
    const count = Math.min(Math.max(Number(req.body?.count) || 5, 3), 15);

    if (!topic) {
      res.status(400).json({ error: 'Please enter a topic or subject.' });
      return;
    }

    const ai = getGeminiClient();
    const interaction = await runWithRetry(() =>
      ai.interactions.create({
        model: MODEL_NAME,
        system_instruction:
          'You are an experienced, supportive educator creating clear, accurate multiple-choice quiz questions for students. Every question must have exactly 4 distinct options, one unambiguous correct answer, a concise simple explanation, and a short subtopic label so weak areas can be identified.',
        input: `Create a ${difficulty} difficulty quiz with exactly ${count} multiple-choice questions on the topic: "${topic}".`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              topic: { type: 'string' },
              difficulty: { type: 'string' },
              questions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    question: { type: 'string' },
                    options: {
                      type: 'array',
                      items: { type: 'string' },
                    },
                    correctIndex: { type: 'integer' },
                    explanation: { type: 'string' },
                    subtopic: { type: 'string' },
                  },
                  required: ['id', 'question', 'options', 'correctIndex', 'explanation', 'subtopic'],
                },
              },
              studyTips: {
                type: 'array',
                items: { type: 'string' },
              },
            },
            required: ['title', 'topic', 'difficulty', 'questions', 'studyTips'],
          },
        },
      })
    );

    const parsed = JSON.parse(cleanJsonString(interaction.output_text ?? '{}'));
    res.json(parsed);
  } catch (err) {
    const { status, message } = formatApiError(err);
    res.status(status).json({ error: message });
  }
});

// 2. Notes & PDF to Quiz + Summary + Important Topics
app.post('/api/ai/notes-analyze', async (req, res) => {
  try {
    const text = String(req.body?.text ?? '').trim();
    const pdfBase64 = typeof req.body?.pdfBase64 === 'string' ? req.body.pdfBase64 : '';
    const fileName = String(req.body?.fileName ?? 'Study Notes').trim();
    const difficulty = String(req.body?.difficulty ?? 'Medium').trim();
    const questionCount = Math.min(Math.max(Number(req.body?.questionCount) || 5, 3), 12);

    if (!text && !pdfBase64) {
      res.status(400).json({ error: 'Please upload a PDF or paste your study notes first.' });
      return;
    }

    const ai = getGeminiClient();
    const prompt = `Analyze these study notes from "${fileName}". Provide:
1. A clear, concise summary (2-3 short paragraphs).
2. 4 to 6 important topics extracted from the material with a 1-2 sentence explanation each.
3. 4 to 6 bullet key takeaways for quick revision.
4. Exactly ${questionCount} ${difficulty} multiple-choice quiz questions grounded directly in the notes (each with 4 options, correctIndex 0-3, simple explanation, and subtopic).`;

    const inputContent = pdfBase64 && text.length < 120
      ? [
          {
            type: 'document' as const,
            mime_type: 'application/pdf',
            data: pdfBase64,
          },
          {
            type: 'text' as const,
            text: prompt,
          },
        ]
      : `${prompt}\n\n--- STUDY NOTES ---\n${text.slice(0, 32000)}`;

    const interaction = await runWithRetry(() =>
      ai.interactions.create({
        model: MODEL_NAME,
        system_instruction:
          'You are an academic study assistant. Base every summary point, important topic, takeaway, and quiz question strictly on the provided document or notes.',
        input: inputContent,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              summary: { type: 'string' },
              importantTopics: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    description: { type: 'string' },
                  },
                  required: ['title', 'description'],
                },
              },
              keyTakeaways: {
                type: 'array',
                items: { type: 'string' },
              },
              questions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    question: { type: 'string' },
                    options: {
                      type: 'array',
                      items: { type: 'string' },
                    },
                    correctIndex: { type: 'integer' },
                    explanation: { type: 'string' },
                    subtopic: { type: 'string' },
                  },
                  required: ['id', 'question', 'options', 'correctIndex', 'explanation', 'subtopic'],
                },
              },
            },
            required: ['title', 'summary', 'importantTopics', 'keyTakeaways', 'questions'],
          },
        },
      })
    );

    const parsed = JSON.parse(cleanJsonString(interaction.output_text ?? '{}'));
    res.json(parsed);
  } catch (err) {
    const { status, message } = formatApiError(err);
    res.status(status).json({ error: message });
  }
});

// 3. Explain Concepts (structured initial explanation + follow-up Q&A)
app.post('/api/ai/explain', async (req, res) => {
  try {
    const topic = String(req.body?.topic ?? '').trim();
    const level = String(req.body?.level ?? 'Student-friendly').trim();
    const followUp = String(req.body?.followUp ?? '').trim();
    const history = Array.isArray(req.body?.history) ? req.body.history : [];

    if (!topic) {
      res.status(400).json({ error: 'Please enter a concept or question to explain.' });
      return;
    }

    const ai = getGeminiClient();

    if (followUp) {
      const contextLines = history
        .slice(-8)
        .map((m: { role?: string; text?: string }) => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${m.text ?? ''}`)
        .join('\n\n');

      const interaction = await runWithRetry(() =>
        ai.interactions.create({
          model: MODEL_NAME,
          system_instruction:
            'You are a patient, crystal-clear tutor explaining difficult academic concepts in simple, friendly language with everyday real-life examples. Keep answers structured with short paragraphs and concise bullet points.',
          input: `Topic being studied: "${topic}" (Level: ${level}).\n\nPrevious conversation:\n${contextLines}\n\nStudent follow-up question: ${followUp}`,
          store: false,
        })
      );

      res.json({ reply: interaction.output_text ?? 'I could not generate a follow-up explanation right now.' });
      return;
    }

    const interaction = await runWithRetry(() =>
      ai.interactions.create({
        model: MODEL_NAME,
        system_instruction:
          'You are a patient, crystal-clear tutor. Break complex concepts into easy, bite-sized sections using simple everyday language and relatable real-life examples. Include concise key points and quick revision notes ideal for exam prep.',
        input: `Explain the concept "${topic}" at a "${level}" level.`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              simpleOverview: { type: 'string' },
              sections: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    heading: { type: 'string' },
                    explanation: { type: 'string' },
                    realLifeExample: { type: 'string' },
                  },
                  required: ['heading', 'explanation', 'realLifeExample'],
                },
              },
              keyPoints: {
                type: 'array',
                items: { type: 'string' },
              },
              revisionNotes: {
                type: 'array',
                items: { type: 'string' },
              },
            },
            required: ['title', 'simpleOverview', 'sections', 'keyPoints', 'revisionNotes'],
          },
        },
      })
    );

    const parsed = JSON.parse(cleanJsonString(interaction.output_text ?? '{}'));
    res.json(parsed);
  } catch (err) {
    const { status, message } = formatApiError(err);
    res.status(status).json({ error: message });
  }
});

// 4. Pronunciation Assistant (English + Marathi pronunciation & meaning)
app.post('/api/ai/pronunciation', async (req, res) => {
  try {
    const word = String(req.body?.word ?? '').trim();
    if (!word) {
      res.status(400).json({ error: 'Please enter an English word or phrase.' });
      return;
    }

    const ai = getGeminiClient();
    const interaction = await runWithRetry(() =>
      ai.interactions.create({
        model: MODEL_NAME,
        system_instruction:
          'You are an English pronunciation teacher who supports Marathi-speaking students. Provide accurate, natural Marathi transliteration (Devanagari script) showing how to pronounce the English word smoothly, along with clear Marathi meaning, simple English meaning, stressed syllable easy spelling, and a practical example sentence.',
        input: `Provide pronunciation guidance and Marathi translation for the English word: "${word}".`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              word: { type: 'string' },
              partOfSpeech: { type: 'string' },
              phoneticIpa: { type: 'string' },
              easySpelling: { type: 'string' },
              marathiPronunciation: { type: 'string' },
              simpleMeaning: { type: 'string' },
              marathiMeaning: { type: 'string' },
              exampleSentence: { type: 'string' },
              pronunciationTip: { type: 'string' },
            },
            required: [
              'word',
              'partOfSpeech',
              'phoneticIpa',
              'easySpelling',
              'marathiPronunciation',
              'simpleMeaning',
              'marathiMeaning',
              'exampleSentence',
              'pronunciationTip',
            ],
          },
        },
      })
    );

    const parsed = JSON.parse(cleanJsonString(interaction.output_text ?? '{}'));
    res.json(parsed);
  } catch (err) {
    const { status, message } = formatApiError(err);
    res.status(status).json({ error: message });
  }
});

// 5. Vocabulary Builder (Generate daily word set or define custom word)
app.post('/api/ai/vocabulary', async (req, res) => {
  try {
    const mode = String(req.body?.mode ?? 'daily').trim();
    const theme = String(req.body?.theme ?? 'Academic & Everyday Fluency').trim();
    const word = String(req.body?.word ?? '').trim();

    const ai = getGeminiClient();
    const prompt =
      mode === 'lookup' && word
        ? `Provide a vocabulary study card for the English word "${word}" including simple English meaning, Marathi meaning, easy pronunciation spelling, Marathi pronunciation (Devanagari), example sentence, part of speech, and 3 synonyms.`
        : `Generate 5 useful, moderately challenging English vocabulary words suited for students around the theme "${theme}". Avoid overly obscure words. Include simple English meaning, Marathi meaning, easy pronunciation spelling, Marathi pronunciation (Devanagari), example sentence, part of speech, and 2-3 synonyms for each.`;

    const interaction = await runWithRetry(() =>
      ai.interactions.create({
        model: MODEL_NAME,
        system_instruction:
          'You are an English vocabulary coach helping students build fluency with clear English and Marathi meanings and pronunciation.',
        input: prompt,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              words: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    word: { type: 'string' },
                    partOfSpeech: { type: 'string' },
                    easySpelling: { type: 'string' },
                    marathiPronunciation: { type: 'string' },
                    meaning: { type: 'string' },
                    marathiMeaning: { type: 'string' },
                    exampleSentence: { type: 'string' },
                    synonyms: {
                      type: 'array',
                      items: { type: 'string' },
                    },
                  },
                  required: [
                    'word',
                    'partOfSpeech',
                    'easySpelling',
                    'marathiPronunciation',
                    'meaning',
                    'marathiMeaning',
                    'exampleSentence',
                    'synonyms',
                  ],
                },
              },
            },
            required: ['words'],
          },
        },
      })
    );

    const parsed = JSON.parse(cleanJsonString(interaction.output_text ?? '{}'));
    res.json(parsed);
  } catch (err) {
    const { status, message } = formatApiError(err);
    res.status(status).json({ error: message });
  }
});

// 6. Answer Improver
app.post('/api/ai/improve-answer', async (req, res) => {
  try {
    const answer = String(req.body?.answer ?? '').trim();
    const question = String(req.body?.question ?? '').trim();
    const focus = String(req.body?.focus ?? 'Exam-friendly clarity').trim();

    if (!answer) {
      res.status(400).json({ error: 'Please enter your written answer to improve.' });
      return;
    }

    const ai = getGeminiClient();
    const interaction = await runWithRetry(() =>
      ai.interactions.create({
        model: MODEL_NAME,
        system_instruction:
          'You are a careful academic writing mentor. Improve student answers while preserving their exact original meaning. Correct grammar, sharpen sentence structure, improve clarity, provide a polished exam-friendly version, and highlight specific meaningful improvements so the student actually learns.',
        input: `${question ? `Question / Prompt: ${question}\n\n` : ''}Focus: ${focus}\n\nStudent's written answer:\n"""${answer}"""`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              correctedGrammar: { type: 'string' },
              improvedAnswer: { type: 'string' },
              examFriendlyVersion: { type: 'string' },
              keyImprovements: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    aspect: { type: 'string' },
                    before: { type: 'string' },
                    after: { type: 'string' },
                    reason: { type: 'string' },
                  },
                  required: ['aspect', 'before', 'after', 'reason'],
                },
              },
              overallFeedback: { type: 'string' },
            },
            required: [
              'correctedGrammar',
              'improvedAnswer',
              'examFriendlyVersion',
              'keyImprovements',
              'overallFeedback',
            ],
          },
        },
      })
    );

    const parsed = JSON.parse(cleanJsonString(interaction.output_text ?? '{}'));
    res.json(parsed);
  } catch (err) {
    const { status, message } = formatApiError(err);
    res.status(status).json({ error: message });
  }
});

// 7. Smart Study Planner Suggestions
app.post('/api/ai/study-tips', async (req, res) => {
  try {
    const subjects = Array.isArray(req.body?.subjects) ? req.body.subjects : [];
    const goals = Array.isArray(req.body?.goals) ? req.body.goals : [];
    const dailyHours = Number(req.body?.dailyHours) || 2;

    const ai = getGeminiClient();
    const interaction = await runWithRetry(() =>
      ai.interactions.create({
        model: MODEL_NAME,
        system_instruction:
          'You are a practical study coach helping students build calm, sustainable study routines. Suggest realistic techniques (like active recall, Pomodoro, spaced repetition) tailored to their subjects.',
        input: `Student daily study time available: ${dailyHours} hours.\nActive subjects/topics: ${subjects.join(', ') || 'General academics'}.\nGoals: ${goals.join('; ') || 'Consistent daily learning'}.\nSuggest 4 practical study techniques and a simple realistic schedule.`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              techniques: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    howToApply: { type: 'string' },
                    bestFor: { type: 'string' },
                  },
                  required: ['name', 'howToApply', 'bestFor'],
                },
              },
              suggestedBlocks: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    timeSlot: { type: 'string' },
                    activity: { type: 'string' },
                    durationMinutes: { type: 'integer' },
                  },
                  required: ['timeSlot', 'activity', 'durationMinutes'],
                },
              },
              encouragement: { type: 'string' },
            },
            required: ['techniques', 'suggestedBlocks', 'encouragement'],
          },
        },
      })
    );

    const parsed = JSON.parse(cleanJsonString(interaction.output_text ?? '{}'));
    res.json(parsed);
  } catch (err) {
    const { status, message } = formatApiError(err);
    res.status(status).json({ error: message });
  }
});

// 8. Supportive AI Companion
app.post('/api/ai/companion', async (req, res) => {
  try {
    const messages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const mood = String(req.body?.mood ?? '').trim();
    const studentName = String(req.body?.studentName ?? 'friend').trim();
    const dailyGoalMinutes = Number(req.body?.dailyGoalMinutes) || 60;

    if (messages.length === 0) {
      res.status(400).json({ error: 'Please share a message to start chatting.' });
      return;
    }

    const transcript = messages
      .slice(-12)
      .map((m: { role?: string; text?: string }) => `${m.role === 'user' ? 'Student' : 'Companion'}: ${m.text ?? ''}`)
      .join('\n\n');

    const ai = getGeminiClient();
    const interaction = await runWithRetry(() =>
      ai.interactions.create({
        model: MODEL_NAME,
        system_instruction: `You are Studyverse Companion — a warm, respectful, positive, and non-judgmental study partner for ${studentName}.
Guidelines:
- Encourage the student gently and help them break overwhelming tasks into tiny, manageable 10-20 minute steps.
- Help them organize their thoughts clearly when they feel scattered or stressed about studying.
- Offer grounded positivity without toxic positivity or clichés.
- Keep replies concise, warm, and genuinely helpful (2-4 short paragraphs or a brief numbered reset plan).
- IMPORTANT BOUNDARY: Never pretend to be a therapist, counselor, or medical professional. If a student shares severe distress, crisis feelings, or deep mental health struggles beyond normal study stress, kindly acknowledge their feelings and gently encourage reaching out to a trusted friend, family member, teacher, or professional support line.
- Their current daily study goal is ${dailyGoalMinutes} minutes.${mood ? ` Current check-in mood: ${mood}.` : ''}`,
        input: transcript,
        store: false,
      })
    );

    res.json({ reply: interaction.output_text ?? 'I am right here with you. Let us take things one small step at a time.' });
  } catch (err) {
    const { status, message } = formatApiError(err);
    res.status(status).json({ error: message });
  }
});

// ==========================================
// 9. AI Document Intelligence (RAG Pipeline)
// ==========================================
app.get('/api/rag/documents', (_req, res) => {
  try {
    res.json(listRagDocuments());
  } catch (err) {
    const { status, message } = formatApiError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/rag/upload', async (req, res) => {
  try {
    const files = Array.isArray(req.body?.files) ? req.body.files : [];
    const chunkSizeTokens = Number(req.body?.chunkSizeTokens) || 800;
    const chunkOverlapTokens =
      req.body?.chunkOverlapTokens !== undefined ? Number(req.body.chunkOverlapTokens) : 150;

    if (files.length === 0) {
      res.status(400).json({ error: 'Please select at least one PDF or TXT file to upload.' });
      return;
    }

    const ai = getGeminiClient();
    const processed = [];
    const errors: Array<{ fileName: string; error: string }> = [];

    for (const file of files) {
      const fileName = String(file?.name ?? 'document');
      try {
        const record = await ingestDocument({
          ai,
          fileName,
          contentBase64: String(file?.contentBase64 ?? ''),
          chunkSizeTokens,
          chunkOverlapTokens,
        });
        processed.push(record);
      } catch (err) {
        errors.push({
          fileName,
          error: err instanceof Error ? err.message : 'Unable to process document.',
        });
      }
    }

    if (processed.length === 0 && errors.length > 0) {
      res.status(400).json({
        error: errors.map((e) => `${e.fileName}: ${e.error}`).join(' | '),
        documents: [],
        errors,
      });
      return;
    }

    const listing = listRagDocuments();
    res.json({
      documents: processed,
      errors,
      allDocuments: listing.documents,
      indexStats: listing.indexStats,
    });
  } catch (err) {
    const { status, message } = formatApiError(err);
    res.status(status).json({ error: message });
  }
});

app.delete('/api/rag/documents/:id', (req, res) => {
  try {
    const result = deleteRagDocument(String(req.params.id ?? ''));
    if (!result.deleted) {
      res.status(404).json({ error: 'Document not found.' });
      return;
    }
    const listing = listRagDocuments();
    res.json({ deleted: true, allDocuments: listing.documents, indexStats: listing.indexStats });
  } catch (err) {
    const { status, message } = formatApiError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/rag/rebuild', (_req, res) => {
  try {
    const stats = rebuildRagIndex();
    const listing = listRagDocuments();
    res.json({ rebuilt: true, ...stats, allDocuments: listing.documents, indexStats: listing.indexStats });
  } catch (err) {
    const { status, message } = formatApiError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/rag/ask', async (req, res) => {
  try {
    const question = String(req.body?.question ?? '').trim();
    const documentIds = Array.isArray(req.body?.documentIds)
      ? req.body.documentIds.map((id: unknown) => String(id))
      : undefined;
    const topK = Number(req.body?.topK) || 5;

    if (!question) {
      res.status(400).json({ error: 'Please enter a question before submitting.' });
      return;
    }

    const ai = getGeminiClient();
    const result = await askRagQuestion({
      ai,
      modelName: MODEL_NAME,
      question,
      documentIds,
      topK,
    });
    res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to answer question.';
    const isClientErr = /please enter|please upload|no indexed chunks/i.test(message);
    if (isClientErr) {
      res.status(400).json({ error: message });
      return;
    }
    const formatted = formatApiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production' || fs.existsSync(path.join(__dirname, 'dist', 'index.html'));
  const devMode = process.env.NODE_ENV !== 'production' && process.env.npm_lifecycle_event === 'dev';

  if (devMode || !isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`STUDYVERSE AI server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
