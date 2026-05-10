import express from 'express';
import axios from 'axios';
import crypto from 'crypto';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Configura o dotenv para carregar o .env da raiz do backend
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../.env') });

const app = express();
const port = process.env.PORT || 3000;
app.use(express.json());

// Rota de token (mock, mas funcional)
app.post("/api/v1/xai/token", (req, res) => {
  const token = "xai-realtime-client-secret-" + crypto.randomBytes(48).toString("base64url");
  const expiresAt = Math.floor(Date.now() / 1000) + 300;
  res.json({ token, expiresAt, expiresIn: 300 });
});

// Rota principal do avatar (com xAI real)
app.post("/api/v1/avatarpro/message", async (req, res) => {
  try {
    const { avatar, message, history = [] } = req.body;
    const apiKey = process.env.XAI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: "XAI_API_KEY não configurada" });
    }

    let systemPrompt = "";
    if (avatar === "pedro") systemPrompt = "Você é Pedro, especialista em segurança, dados e conformidade. Seja técnico e direto.";
    else if (avatar === "laura") systemPrompt = "Você é Laura, especialista em criação e planejamento. Seja fluida e inspiradora.";
    else systemPrompt = "Você é Letícia, especialista em execução e foco. Seja objetiva e prática.";

    const messages = [
      { role: "system", content: systemPrompt },
      ...history,
      { role: "user", content: message }
    ];

    const response = await axios.post("https://api.x.ai/v1/responses", {
      model: "grok-4.3",
      max_output_tokens: 1000,
      input: messages
    }, {
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      }
    });

    // Parser robusto: pega a primeira mensagem do assistente dentro de 'output'
    let reply = "Não foi possível obter resposta da IA.";
    if (response.data.output && Array.isArray(response.data.output)) {
      for (const item of response.data.output) {
        if (item.type === "message" && item.content && item.content[0] && item.content[0].text) {
          reply = item.content[0].text;
          break;
        }
      }
    }
    // Fallback para formato antigo
    if (reply === "Não foi possível obter resposta da IA." && response.data.choices) {
      reply = response.data.choices[0]?.message?.content || reply;
    }

    res.json({ response_to_user: reply, avatar_id: avatar, confidence: 0.9 });
  } catch (error) {
    console.error("xAI error:", error.message);
    res.status(500).json({ error: "Falha ao processar mensagem: " + error.message });
  }
});

// Rota de saúde
app.get("/health", (req, res) => res.json({ status: "ok" }));

app.listen(port, '0.0.0.0', () => {
  console.log(`Servidor SingulAI rodando na porta ${port}`);
});
