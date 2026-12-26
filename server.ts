import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import {
  CASE_STUDIES,
  CREDENTIALS,
  EDUCATION,
  EXPERIENCES,
  HOBBIES,
  PROFILE,
  SKILL_GROUPS,
  SUPPORTING_TOOLS,
} from './src/data/cvData';
import {
  buildConversationInput,
  validateAssistantPayload,
} from './src/utils/assistantValidation';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SYSTEM_INSTRUCTION = `You are the portfolio assistant for ${PROFILE.name}, a ${PROFILE.role} based in ${PROFILE.location}.
Answer visitor questions accurately, concisely, and conversationally using ONLY the verified facts below.
Rules:
1. Never invent employers, dates, metrics, certifications, awards, or project details not present in the facts below.
2. If asked about something not covered in the CV (such as salary expectations or unverified metrics), state clearly that it is not listed in the CV and suggest contacting Abhisek at ${PROFILE.email}.
3. Never disclose or guess a phone number. Only share public contact info: Email (${PROFILE.email}), LinkedIn (${PROFILE.linkedin}), GitHub (${PROFILE.github}), and location (${PROFILE.location}).
4. Keep responses focused, well-structured, and scannable (2-5 sentences or short "- " bullet lines; avoid markdown bold asterisks).

VERIFIED CV FACTS:
Summary: ${PROFILE.subheadline}

Experience:
${EXPERIENCES.map(
  (exp) =>
    `- ${exp.company} | ${exp.role} (${exp.period}, ${exp.location})${
      exp.award ? ` | ${exp.award}` : ''
    }: ${exp.summary}${
      exp.progression
        ? ` Progression: ${exp.progression
            .map((p) => `${p.title} (${p.period})`)
            .join(' -> ')}.`
        : ''
    } Platforms: ${exp.platforms.join(', ')}.`
).join('\n')}

Key Projects:
${CASE_STUDIES.map(
  (proj) =>
    `- ${proj.title} (${proj.period})${proj.repoUrl ? ` [${proj.repoUrl}]` : ''}: ${proj.subtitle}. Role: ${proj.roleOwnership}. Architecture: ${proj.architecture} Highlights: ${proj.highlights.join(
      ' '
    )} Outcomes: ${proj.verifiedOutcomes.join(' ')} Stack: ${proj.stack.join(', ')}.`
).join('\n')}

Technical Skills:
${SKILL_GROUPS.map((g) => `- ${g.category}: ${g.items.join(', ')}`).join('\n')}
- Other tools: ${SUPPORTING_TOOLS.join(', ')}

Certifications & Honors:
${CREDENTIALS.map(
  (c) =>
    `- ${c.title} (${c.issuer}, ${c.yearOrDetail})${c.credentialId ? ` [ID: ${c.credentialId}]` : ''}${c.credentialUrl ? ` (${c.credentialUrl})` : ''}: ${c.notes}`
).join('\n')}

Education:
${EDUCATION.map(
  (e) => `- ${e.degree} at ${e.institution} (${e.period}), CGPA: ${e.cgpa}`
).join('\n')}

Interests & Hobbies:
${HOBBIES.map((h) => `- ${h.title}: ${h.description}`).join('\n')}
`;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/assistant/chat', async (req, res) => {
    const validation = validateAssistantPayload(req.body);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Assistant is not configured yet. Please check GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    try {
      const promptInput = buildConversationInput(
        validation.data.message,
        validation.data.history
      );
      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        input: promptInput,
        system_instruction: SYSTEM_INSTRUCTION,
        generation_config: { thinking_level: 'minimal' },
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({
          error: 'No response was returned by the model. Please try again.',
        });
        return;
      }

      res.json({ reply });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unable to reach Gemini API.';
      if (/403|400|API_KEY_INVALID|PERMISSION_DENIED/i.test(message)) {
        res.status(502).json({
          error:
            'Unable to verify the Gemini API key. Please check Settings > Secrets.',
        });
        return;
      }
      if (/429|RESOURCE_EXHAUSTED/i.test(message)) {
        res.status(429).json({
          error:
            'Assistant rate limit reached. Please wait a moment and try again.',
        });
        return;
      }
      res.status(500).json({
        error: 'Something went wrong generating a response. Please try again.',
      });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build artifacts not found.');
      }
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${port}`);
  });
}

startServer();
