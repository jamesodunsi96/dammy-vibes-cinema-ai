
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  buildCinemaBrainPrompt,
  validateCinemaStory,
  createCinemaProductionPlan,
} from "./src/ai/cinemaBrain.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = process.env.PORT || 3000;
const DIST_DIR = path.join(__dirname, "dist");

const GROQ_MODEL = "openai/gpt-oss-120b";
const GROQ_URL =
  "https://api.groq.com/openai/v1/chat/completions";

const WEBSITE_ORIGIN =
  "https://dammy-vibes-cinema-ai.onrender.com";

const MIME_TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

function sendJSON(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
  });

  res.end(JSON.stringify(data));
}

async function readBody(req, maxBytes = 1024 * 1024) {
  let body = "";
  let size = 0;

  for await (const chunk of req) {
    size += chunk.length;

    if (size > maxBytes) {
      throw new Error("Request is too large.");
    }

    body += chunk;
  }

  return JSON.parse(body || "{}");
}

async function generateWithGroq(prompt) {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    const error = new Error(
      "Cinema AI is not configured. Please add GROQ_API_KEY to Render."
    );
    error.status = 503;
    throw error;
  }

  const response = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages: [
        {
          role: "system",
          content: `You are the professional screenplay department of DAMMY VIBES CINEMA AI.

Your job is to transform story ideas into original, professional, cinematic screenplays.

Write with the quality and discipline expected of a professional film production.

Include:
1. An engaging film title and logline.
2. A compelling synopsis.
3. Detailed character profiles and motivations.
4. Clear scene headings and locations.
5. Visual storytelling and natural dialogue.
6. Cinematic camera directions and shot suggestions.
7. Lighting, atmosphere and sound direction.
8. Emotional development and believable character decisions.
9. A satisfying and memorable ending.
10. A production breakdown for the requested film duration.

Respect the requested genre, tone and duration.

Make scenes detailed enough to guide future video production.

Do not claim that video footage has already been generated.

Write original stories. Avoid copying existing films.`,
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.7,
      max_completion_tokens: Math.max(
  512,
  Math.min(6000, 7000 - Math.ceil((prompt.length + 1800) / 3.5))
),
    }),
    signal: AbortSignal.timeout(120000),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    console.error(
      "Groq error:",
      response.status,
      data?.error?.message || "Unknown error"
    );

    const error = new Error(
      response.status === 429
        ? "The free AI usage limit may have been reached. Please wait and try again."
        : response.status === 401
        ? "Groq rejected the API key. Please check the Render environment variable."
        : "The AI provider could not complete the screenplay request."
    );

    error.status = response.status === 429 ? 429 : 502;
    throw error;
  }

  const screenplay =
    data?.choices?.[0]?.message?.content;

  if (!screenplay || typeof screenplay !== "string") {
    const error = new Error(
      "The AI model returned an empty screenplay."
    );
    error.status = 502;
    throw error;
  }

  return {
    screenplay,
    usage: data.usage || null,
  };
}

async function generateCharactersWithGroq(screenplay) {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    throw new Error("Cinema AI is not configured.");
  }

  // Extract only the character-related sections.
  const mainSection = screenplay.match(
    /##\s*MAIN CHARACTERS([\s\S]*?)(?=\n##\s|$)/i
  );

  const appearanceSection = screenplay.match(
    /##\s*CHARACTER APPEARANCE GUIDE([\s\S]*?)(?=\n##\s|$)/i
  );

  const characterSource = [
    mainSection ? mainSection[0] : "",
    appearanceSection ? appearanceSection[0] : "",
  ]
    .filter(Boolean)
    .join("\n\n")
    .slice(0, 6000) || screenplay.slice(0, 6000);

  const response = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages: [
        {
          role: "system",
          content: `You are the Character Development Department of DAMMY VIBES CINEMA AI.

Extract the important characters from the supplied screenplay information.

Return ONLY valid JSON in this structure:
{
  "characters": [
    {
      "name": "Character name",
      "age": "Age",
      "role": "Role",
      "personality": "Short description",
      "motivation": "Main motivation",
      "background": "Short background",
      "appearance": "Physical appearance",
      "hair": "Hair style and color",
      "wardrobe": "Clothing",
      "visual_identity": "Features that must remain consistent"
    }
  ]
}

Preserve established details.
Do not invent unnecessary characters.
Use "Not specified" for unknown details.
Keep descriptions concise.
Return no Markdown or explanations.`,
        },
        {
          role: "user",
          content: characterSource,
        },
      ],
      temperature: 0.3,
      max_completion_tokens: 2500,
    }),
    signal: AbortSignal.timeout(120000),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(
      data?.error?.message || "Character generation failed."
    );
    error.status = response.status === 429 ? 429 : 502;
    throw error;
  }

  const content = data?.choices?.[0]?.message?.content;

  if (!content) {
    throw new Error("The AI returned no character data.");
  }

  const cleaned = content
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();

  const result = JSON.parse(cleaned);

  if (!Array.isArray(result.characters)) {
    throw new Error("The AI returned an invalid character list.");
  }

  return result.characters;
}
async function generateCharacterImageWithCloudflare(character) {
  const token = process.env.CLOUDFLARE_API_TOKEN;
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;

  if (!token || !accountId) {
    throw new Error("Cloudflare credentials are missing.");
  }

  const prompt = `
Create a professional cinematic character portrait for a Nigerian film.
Character: ${character.name || "Unknown"}
Age: ${character.age || ""}
Role: ${character.role || ""}
Appearance: ${character.appearance || ""}
Hair: ${character.hair || ""}
Wardrobe: ${character.wardrobe || ""}
Visual identity: ${character.visual_identity || ""}
Photorealistic, realistic human features, cinematic lighting,
consistent appearance, detailed face, professional film production.
  `.trim().slice(0, 2000);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 120000);

  try {
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/@cf/black-forest-labs/flux-1-schnell`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ prompt, steps: 4 }),
        signal: controller.signal
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.errors?.[0]?.message || `Cloudflare error: ${response.status}`
      );
    }

    const image = result.result?.image;

    if (!image) {
      throw new Error("Cloudflare did not return an image.");
    }

    return `data:image/jpeg;base64,${image}`;
  } finally {
    clearTimeout(timeout);
  }
}

async function generateSceneImageWithCloudflare(scene, characters = []) {
  const token = process.env.CLOUDFLARE_API_TOKEN;
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;

  if (!token || !accountId) {
    throw new Error("Cloudflare credentials are missing.");
  }

  const characterDetails = characters
    .filter(character =>
      (scene.characters || []).includes(character.name)
    )
    .map(character =>
      `${character.name}: ${character.appearance || ""}. Hair: ${character.hair || ""}. Wardrobe: ${character.wardrobe || ""}. Identity: ${character.visual_identity || ""}.`
    )
    .join("\n");

  const prompt = `
Create a photorealistic cinematic film still.

Film scene: ${scene.title || ""}
Location: ${scene.location || ""}
Time: ${scene.time || ""}
Action: ${scene.action || ""}
Characters in this scene: ${(scene.characters || []).join(", ")}

Character appearance references:
${characterDetails}

Camera: ${scene.camera || ""}
Lighting: ${scene.lighting || ""}
Visual direction: ${scene.video_prompt || ""}

Professional Nigerian cinema production.
Realistic human proportions, natural expressions,
detailed environment, cinematic composition,
professional film lighting, widescreen 16:9 frame.
Do not add text, captions or watermarks.
  `.trim().slice(0, 2000);

  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/@cf/black-forest-labs/flux-1-schnell`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ prompt, steps: 4 }),
      signal: AbortSignal.timeout(120000)
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result.errors?.[0]?.message || "Scene image generation failed."
    );
  }

  if (!result.result?.image) {
    throw new Error("No scene image was returned.");
  }

  return `data:image/jpeg;base64,${result.result.image}`;
}

async function generateVoiceHueSpeech(text, voice) {
  const apiKey = process.env.VOICEHUE_API_KEY;

  if (!apiKey) {
    const error = new Error("VOICEHUE_API_KEY is missing from Render.");
    error.status = 503;
    throw error;
  }

  const response = await fetch("https://voicehue.com/v1/audio/speech", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: "voicehue-tts",
      input: text,
      voice,
      response_format: "mp3",
      max_overflow_credits: 0
    }),
    signal: AbortSignal.timeout(120000)
  });

  if (!response.ok) {
    const message = await response.text();
    const error = new Error(
      response.status === 429
        ? "VoiceHue free voice quota reached. Please wait for the quota to reset."
        : `VoiceHue error: ${message.slice(0, 300)}`
    );
    error.status = response.status === 429 ? 429 : 502;
    throw error;
  }

  const audio = Buffer.from(await response.arrayBuffer());

  if (!audio.length) {
    throw new Error("VoiceHue returned empty audio.");
  }

  return `data:audio/mpeg;base64,${audio.toString("base64")}`;
}
const AGNES_API_BASE = "https://apihub.agnes-ai.com";

async function createAgnesVideo(input) {
  const apiKey = process.env.AGNES_API_KEY;

  if (!apiKey) {
    const error = new Error("AGNES_API_KEY is missing from Render.");
    error.status = 503;
    throw error;
  }

  const prompt = String(input.prompt || "").trim();

  if (!prompt || prompt.length > 4000) {
    const error = new Error("Enter a video prompt (maximum 4000 characters).");
    error.status = 400;
    throw error;
  }

  const seconds = Math.max(4, Math.min(12, Number(input.seconds) || 5));
  const mode = input.mode || "text";

  if (!["text", "keyframe", "reference"].includes(mode)) {
    const error = new Error("Invalid video generation mode.");
    error.status = 400;
    throw error;
  }

  const body = {
    model: "agnes-video-2.5-flash",
    prompt,
    seconds: String(seconds),
    mode,
    size: "720P",
    aspect_ratio: "16:9",
    n: 1
  };

  const validUrl = value => {
    try {
      const parsed = new URL(value);
      return parsed.protocol === "https:";
    } catch {
      return false;
    }
  };

  if (mode === "keyframe") {
    if (input.first_frame && !validUrl(input.first_frame)) {
      throw new Error("First-frame image must be a public HTTPS URL.");
    }

    if (input.last_frame && !validUrl(input.last_frame)) {
      throw new Error("Last-frame image must be a public HTTPS URL.");
    }

    if (!input.first_frame && !input.last_frame) {
      throw new Error("Keyframe mode requires a first or last frame URL.");
    }

    if (input.first_frame) body.first_frame = input.first_frame;
    if (input.last_frame) body.last_frame = input.last_frame;
  }

  if (mode === "reference") {
    const images = input.images || [];
    const audios = input.audios || [];

    if (!Array.isArray(images) || images.length > 5 ||
        !Array.isArray(audios) || audios.length > 3) {
      throw new Error("Reference mode allows up to 5 images and 3 audio URLs.");
    }

    if (!images.length && !audios.length) {
      throw new Error("Reference mode requires image or audio URLs.");
    }

    if (![...images, ...audios].every(validUrl)) {
      throw new Error("All reference media must use public HTTPS URLs.");
    }

    if (images.length) body.images = images;
    if (audios.length) body.audios = audios;
  }

  const response = await fetch(`${AGNES_API_BASE}/v1/videos`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(120000)
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    console.error("Agnes video creation failed:", response.status);
console.error("Agnes full error response:", JSON.stringify(data));
    const error = new Error(
      response.status === 401
        ? "Agnes rejected the API key. Check AGNES_API_KEY in Render."
        : response.status === 402
        ? "Agnes reports insufficient balance or free quota. No paid generation will be attempted."
        : response.status === 429
        ? "Agnes rate limit reached. Wait before trying again."
        : data.detail || data.error?.message || "Agnes could not create the video task."
    );

    error.status = response.status === 401 ? 502 :
      response.status === 429 ? 429 :
      response.status === 402 ? 402 :
      response.status === 400 ? 400 : 502;

    throw error;
  }

  if (!data.video_id) {
    console.error("Agnes response did not contain video_id.");
    const error = new Error("Agnes did not return a video ID.");
    error.status = 502;
    throw error;
  }

  return data;
}

async function getAgnesVideoStatus(videoId) {
  const apiKey = process.env.AGNES_API_KEY;

  if (!apiKey) {
    const error = new Error("AGNES_API_KEY is missing from Render.");
    error.status = 503;
    throw error;
  }

  if (!videoId || !/^[a-zA-Z0-9_-]+$/.test(videoId)) {
    const error = new Error("A valid video ID is required.");
    error.status = 400;
    throw error;
  }

  const query = new URLSearchParams({
    video_id: videoId,
    model_name: "agnes-video-2.5-flash"
  });

  const response = await fetch(
    `${AGNES_API_BASE}/agnesapi?${query.toString()}`,
    {
      headers: {
        Authorization: `Bearer ${apiKey}`
      },
      signal: AbortSignal.timeout(30000)
    }
  );

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    console.error("Agnes status check failed:", response.status);

    const error = new Error(
      response.status === 401
        ? "Agnes rejected the API key."
        : response.status === 429
        ? "Agnes status-check rate limit reached. Try again shortly."
        : "Could not retrieve the video status."
    );

    error.status = response.status === 429 ? 429 : 502;
    throw error;
  }

  return data;
}

async function inspectHuggingFaceVideoSpace() {
  const token = process.env.HF_TOKEN;

  if (!token) {
    const error = new Error(
      "HF_TOKEN is missing from Render."
    );
    error.status = 503;
    throw error;
  }

  const baseUrl =
    "https://gojoosama-ltx-video-i2v.hf.space";

  const headers = {
    "X-HF-Authorization": `Bearer ${token}`,
    "Accept": "application/json"
  };

  const [infoResponse, configResponse] = await Promise.all([
    fetch(`${baseUrl}/gradio_api/info`, {
      headers,
      signal: AbortSignal.timeout(30000)
    }),
    fetch(`${baseUrl}/config`, {
      headers,
      signal: AbortSignal.timeout(30000)
    })
  ]);

  if (!infoResponse.ok || !configResponse.ok) {
    throw new Error(
      `Hugging Face Space could not provide its API details. Info: ${infoResponse.status}; Config: ${configResponse.status}.`
    );
  }

  const [info, config] = await Promise.all([
    infoResponse.json(),
    configResponse.json()
  ]);

  const endpoints = info.named_endpoints || {};
  const dependencies = config.dependencies || [];

  const availableEndpoints = Object.entries(endpoints).map(
    ([name, details]) => {
      const dependency = dependencies.find(
        item => item.api_name === name.replace(/^\//, "")
      );

      return {
        name,
        fn_index: dependency?.id ?? null,
        parameters: (details.parameters || []).map(
          parameter => ({
            label: parameter.label || null,
            type: parameter.type || null
          })
        ),
        returns: (details.returns || []).map(
          output => ({
            label: output.label || null,
            type: output.type || null
          })
        )
      };
    }
  );

  
  return {
    ok: true,
    space: "Gojoosama/ltx-video-i2v",
    status: config?.components ? "available" : "unknown",
    endpoints: availableEndpoints,
    dependencies: dependencies.map(item => ({
      id: item.id,
      api_name: item.api_name || null
    }))
  };
}

async function generateHuggingFaceVideo(input) {
  const token = process.env.HF_TOKEN;

  if (!token) {
    const error = new Error("HF_TOKEN is missing from Render.");
    error.status = 503;
    throw error;
  }

  const imageDataUrl = String(input.imageDataUrl || "");
  const prompt = String(input.prompt || "").trim();

  const match = imageDataUrl.match(
    /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/
  );

  if (!match) {
    const error = new Error(
      "A valid PNG, JPEG or WebP scene image is required."
    );
    error.status = 400;
    throw error;
  }

  if (!prompt || prompt.length > 2000) {
    const error = new Error(
      "Enter a video motion prompt (maximum 2000 characters)."
    );
    error.status = 400;
    throw error;
  }

  const imageBuffer = Buffer.from(match[2], "base64");

  if (!imageBuffer.length || imageBuffer.length > 8 * 1024 * 1024) {
    const error = new Error(
      "Scene image must be smaller than 8 MB."
    );
    error.status = 400;
    throw error;
  }

  const baseUrl =
    "https://gojoosama-ltx-video-i2v.hf.space";

  const headers = {
    "X-HF-Authorization": `Bearer ${token}`
  };

  const mimeType = `image/${match[1]}`;
  const extension = match[1] === "jpeg" ? "jpg" : match[1];

  const form = new FormData();

  form.append(
    "files",
    new Blob([imageBuffer], { type: mimeType }),
    `cinema-scene.${extension}`
  );

  const uploadResponse = await fetch(
    `${baseUrl}/gradio_api/upload`,
    {
      method: "POST",
      headers,
      body: form,
      signal: AbortSignal.timeout(60000)
    }
  );

  const uploadResult = await uploadResponse.json().catch(() => null);

  if (!uploadResponse.ok || !Array.isArray(uploadResult) ||
      !uploadResult[0]) {
    throw new Error(
      "Hugging Face could not upload the scene image."
    );
  }

  const imageFile = {
    path: uploadResult[0],
    meta: { _type: "gradio.FileData" },
    orig_name: `cinema-scene.${extension}`
  };

  const sessionHash = crypto.randomUUID();

  const joinResponse = await fetch(
    `${baseUrl}/gradio_api/queue/join`,
    {
      method: "POST",
      headers: {
        ...headers,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        data: [
          imageFile,
          prompt,
          768,
          512,
          49,
          3.0,
          -1
        ],
        fn_index: 0,
        session_hash: sessionHash
      }),
      signal: AbortSignal.timeout(60000)
    }
  );

  const joinResult = await joinResponse.json().catch(() => ({}));

  if (!joinResponse.ok) {
    throw new Error(
      joinResult.error || "Hugging Face rejected the video request."
    );
  }

  const queueResponse = await fetch(
    `${baseUrl}/gradio_api/queue/data?session_hash=${encodeURIComponent(sessionHash)}`,
    {
      headers,
      signal: AbortSignal.timeout(240000)
    }
  );

  if (!queueResponse.ok) {
    throw new Error("Could not retrieve the video generation result.");
  }

  const streamText = await queueResponse.text();

  const events = streamText
    .split(/\r?\n/)
    .filter(line => line.startsWith("data:"))
    .map(line => {
      try {
        return JSON.parse(line.slice(5).trim());
      } catch {
        return null;
      }
    })
    .filter(Boolean);

  const completed = events.find(
    event => event.msg === "process_completed"
  );

  if (!completed) {
    const failure = events.find(
      event => event.msg === "process_failed"
    );

    throw new Error(
      failure?.message ||
      "Video generation did not return a completed result."
    );
  }

  const video = completed.output?.data?.[0]?.video;

  if (!video?.path) {
    throw new Error(
      "Hugging Face completed the task but returned no video file."
    );
  }

  const videoUrl = video.url ||
    `${baseUrl}/gradio_api/file=${encodeURIComponent(video.path)}`;

  return {
    ok: true,
    status: "completed",
    model: "Lightricks/LTX-Video",
    videoUrl
  };
}
async function generateMuseTalkLipSync(input) {
  const token = process.env.HF_TOKEN;

  if (!token) {
    const error = new Error("HF_TOKEN is missing from Render.");
    error.status = 503;
    throw error;
  }

  const audioDataUrl = String(input.audioDataUrl || "");
  const videoDataUrl = String(input.videoDataUrl || "");

  const audioMatch = audioDataUrl.match(
    /^data:audio\/(mpeg|mp3|wav|x-wav);base64,([A-Za-z0-9+/=]+)$/
  );

  const videoMatch = videoDataUrl.match(
    /^data:video\/(mp4|webm);base64,([A-Za-z0-9+/=]+)$/
  );

  if (!audioMatch || !videoMatch) {
    const error = new Error(
      "A valid audio file and video file are required."
    );
    error.status = 400;
    throw error;
  }

  const audioBuffer = Buffer.from(audioMatch[2], "base64");
  const videoBuffer = Buffer.from(videoMatch[2], "base64");

  if (
    !audioBuffer.length ||
    !videoBuffer.length ||
    audioBuffer.length > 15 * 1024 * 1024 ||
    videoBuffer.length > 30 * 1024 * 1024
  ) {
    const error = new Error(
      "Audio or video file is empty or too large."
    );
    error.status = 400;
    throw error;
  }

  const baseUrl =
    "https://henrybit-musetalk-1-5.hf.space";

  const headers = {
    "X-HF-Authorization": `Bearer ${token}`
  };

  const form = new FormData();

  form.append(
    "files",
    new Blob([audioBuffer], { type: "audio/mpeg" }),
    "dialogue.mp3"
  );

  form.append(
    "files",
    new Blob([videoBuffer], { type: "video/mp4" }),
    "scene.mp4"
  );

  const uploadResponse = await fetch(
    `${baseUrl}/gradio_api/upload`,
    {
      method: "POST",
      headers,
      body: form,
      signal: AbortSignal.timeout(60000)
    }
  );

  const uploadResult = await uploadResponse.json().catch(() => null);

  if (
    !uploadResponse.ok ||
    !Array.isArray(uploadResult) ||
    uploadResult.length < 2
  ) {
    throw new Error("MuseTalk could not upload the files.");
  }

  throw new Error(
    "MuseTalk files uploaded, but its live API input format must be verified before generation."
  );
}
async function handleAPI(req, res, url) {
  if (
    req.method === "GET" &&
    url.pathname === "/api/cinema/health"
  ) {
    return sendJSON(res, 200, {
      ok: true,
      service: "DAMMY VIBES CINEMA AI",
      engine: "DV_CINEMA_ENGINE",
      status: "online",
      aiModelConfigured: Boolean(process.env.GROQ_API_KEY),
      aiModelConnected: false,
      model: GROQ_MODEL,
    });
  }
  
  if (
    req.method === "GET" &&
    url.pathname === "/api/cinema/hf-check"
  ) {
    try {
      const result = await inspectHuggingFaceVideoSpace();

      return sendJSON(res, 200, result);
    } catch (error) {
      console.error(
        "Hugging Face connection check failed:",
        error.message
      );

      return sendJSON(res, error.status || 502, {
        ok: false,
        error: error.message ||
          "Hugging Face connection check failed."
      });
    }
  }
 
if (
  req.method === "POST" &&
  url.pathname === "/api/cinema/hf-video"
) {
  try {
    const input = await readBody(req, 12 * 1024 * 1024);
    const result = await generateHuggingFaceVideo(input);

    return sendJSON(res, 200, result);
  } catch (error) {
    console.error("Hugging Face video error:", error.message);

    return sendJSON(res, error.status || 502, {
      ok: false,
      error: error.message || "Hugging Face video generation failed."
    });
  }
}
  
  if (
    req.method === "POST" &&
    url.pathname === "/api/cinema/video"
  ) {
    try {
      const input = await readBody(req);
      const result = await createAgnesVideo(input);

      return sendJSON(res, 200, {
        ok: true,
        status: "submitted",
        video_id: result.video_id,
        task_id: result.id || result.task_id || null,
        model: "agnes-video-2.5-flash"
      });
    } catch (error) {
      console.error("Agnes video error:", error.message);

      return sendJSON(res, error.status || 502, {
        ok: false,
        error: error.message || "Video generation request failed."
      });
    }
  }

  if (
    req.method === "GET" &&
    url.pathname === "/api/cinema/video-status"
  ) {
    try {
      const result = await getAgnesVideoStatus(
        url.searchParams.get("video_id")
      );

      return sendJSON(res, 200, {
        ok: true,
        status: result.status || "processing",
        progress: result.progress ?? 0,
        video_id: result.video_id || url.searchParams.get("video_id"),
        url: result.url || null,
        error: result.error || null
      });
    } catch (error) {
      console.error("Agnes status error:", error.message);

      return sendJSON(res, error.status || 502, {
        ok: false,
        error: error.message || "Video status check failed."
      });
    }
  }
  if (
    req.method === "POST" &&
    url.pathname === "/api/cinema/dialogue-audio"
  ) {
    try {
      const input = await readBody(req);

      if (!Array.isArray(input.dialogue) || input.dialogue.length === 0) {
        return sendJSON(res, 400, {
          ok: false,
          error: "Dialogue lines are required."
        });
      }

      if (input.dialogue.length > 20) {
        return sendJSON(res, 400, {
          ok: false,
          error: "Maximum 20 dialogue lines per request."
        });
      }

      const results = [];

      for (const line of input.dialogue) {
        if (
          typeof line.text !== "string" ||
          !line.text.trim() ||
          line.text.length > 5000
        ) {
          throw new Error("A dialogue line is empty or too long.");
        }

        const character = String(line.character || "").toLowerCase();

        let voice;

        if (character.includes("mama nkechi")) {
          voice = "vh-mia";
        } else if (character.includes("chidi")) {
          voice = "vh-ethan";
        } else {
          voice = line.voice;
        }

        if (!voice) {
          throw new Error(
            `No voice assigned to ${line.character || "a character"}.`
          );
        }

        const audioDataUrl = await generateVoiceHueSpeech(
          line.text.trim(),
          voice
        );

        results.push({
          character: line.character,
          voice,
          audioDataUrl
        });
      }

      return sendJSON(res, 200, {
        ok: true,
        status: "dialogue_audio_generated",
        dialogue: results
      });

    } catch (error) {
      console.error("Dialogue audio error:", error);

      return sendJSON(res, error.status || 502, {
        ok: false,
        error: error.message || "Dialogue audio generation failed."
      });
    }
  }

  if (
    req.method === "POST" &&
    url.pathname === "/api/cinema/screenplay"
  ) {
    try {
      const input = await readBody(req);
      const validation = validateCinemaStory(input);

      if (!validation.valid) {
        return sendJSON(res, 400, {
          ok: false,
          errors: validation.errors,
        });
      }

      const prompt = buildCinemaBrainPrompt(input);
      const result = await generateWithGroq(prompt);

      return sendJSON(res, 200, {
        ok: true,
        engine: "DV_CINEMA_ENGINE",
        status: "screenplay_generated",
        aiModelConnected: true,
        model: GROQ_MODEL,
        screenplay: result.screenplay,
        usage: result.usage,
        message:
          "Your screenplay has been generated successfully.",
      });
    } catch (error) {
      console.error("Screenplay generation error:", error);

      return sendJSON(res, error.status || 400, {
        ok: false,
        error:
          error.name === "TimeoutError" ||
          error.name === "AbortError"
            ? "The AI request took too long. Please try again."
            : error.message || "Screenplay generation failed.",
      });
    }
  }
  if (
    req.method === "POST" &&
    url.pathname === "/api/cinema/characters"
  ) {
    try {
      const input = await readBody(req);

      if (
        typeof input.screenplay !== "string" ||
        !input.screenplay.trim()
      ) {
        return sendJSON(res, 400, {
          ok: false,
          error: "A screenplay is required to generate characters.",
        });
      }

      const characters = await generateCharactersWithGroq(
        input.screenplay
      );

      return sendJSON(res, 200, {
        ok: true,
        engine: "DV_CINEMA_ENGINE",
        status: "characters_generated",
        aiModelConnected: true,
        model: GROQ_MODEL,
        characters,
        message: "Your characters have been generated successfully.",
      });
    } catch (error) {
      console.error("Character generation error:", error);

      return sendJSON(res, error.status || 502, {
        ok: false,
        error: error.message || "Character generation failed.",
      });
    }
  }
    if (
    req.method === "POST" &&
    url.pathname === "/api/cinema/character-image"
  ) {
    try {
      const input = await readBody(req);

      if (!input.character || typeof input.character !== "object") {
        return sendJSON(res, 400, {
          ok: false,
          error: "Character details are required.",
        });
      }

      const imageDataUrl = await generateCharacterImageWithCloudflare(
        input.character
      );

      return sendJSON(res, 200, {
        ok: true,
        status: "character_image_generated",
        imageDataUrl,
        model: "@cf/black-forest-labs/flux-1-schnell",
      });
    } catch (error) {
      console.error("Character image generation error:", error);

      return sendJSON(res, error.status || 502, {
        ok: false,
        error: error.message || "Character image generation failed.",
      });
    }
    }
  
  if (
    req.method === "POST" &&
    url.pathname === "/api/cinema/scene-image"
  ) {
    try {
      const input = await readBody(req);

      if (!input.scene || typeof input.scene !== "object") {
        return sendJSON(res, 400, {
          ok: false,
          error: "Scene details are required."
        });
      }

      const imageDataUrl = await generateSceneImageWithCloudflare(
        input.scene,
        Array.isArray(input.characters) ? input.characters : []
      );

      return sendJSON(res, 200, {
        ok: true,
        status: "scene_image_generated",
        imageDataUrl,
        model: "@cf/black-forest-labs/flux-1-schnell"
      });
    } catch (error) {
      console.error("Scene image error:", error);

      return sendJSON(res, error.status || 502, {
        ok: false,
        error: error.message || "Scene image generation failed."
      });
    }
  }

    if (
    req.method === "POST" &&
    url.pathname === "/api/cinema/generate-scenes"
  ) {
    try {
      const input = await readBody(req);

      if (
        typeof input.screenplay !== "string" ||
        !input.screenplay.trim()
      ) {
        return sendJSON(res, 400, {
          ok: false,
          error: "A screenplay is required.",
        });
      }

      const prompt = `
You are the cinematic scene director of DAMMY VIBES CINEMA AI.

Convert this screenplay into individual video-generation scenes.

Return valid JSON only in this structure:
{
  "scenes": [
    {
      "scene_number": 1,
      "title": "Scene title",
      "location": "Location",
      "time": "Time of day",
      "characters": ["Character names"],
      "action": "Detailed visual action",
      "dialogue": "Scene dialogue",
      "camera": "Camera angles and movement",
      "lighting": "Lighting direction",
      "sound": "Sound direction",
      "video_prompt": "Complete cinematic video prompt"
    }
  ]
}

Preserve the original story and dialogue.
Do not invent new characters.
Keep character appearances and clothing consistent.
Separate every numbered screenplay scene.
Make each scene concise but cinematic.
Keep dialogue short.
Keep each video_prompt under 100 words.
Return complete, valid JSON only.
Do not use markdown code fences.
SCREENPLAY:
${input.screenplay.slice(0, 9000)}
`;

      const result = await generateWithGroq(prompt);

      let cleaned = result.screenplay
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/, "")
        .trim();

      const parsed = JSON.parse(cleaned);

      if (!Array.isArray(parsed.scenes)) {
        throw new Error("The AI returned an invalid scene list.");
      }

      return sendJSON(res, 200, {
        ok: true,
        status: "scenes_generated",
        model: GROQ_MODEL,
        scenes: parsed.scenes,
      });

    } catch (error) {
      console.error("Scene generation error:", error);

      return sendJSON(res, error.status || 502, {
        ok: false,
        error: error.message || "Scene generation failed.",
      });
    }
    }
  if (
    req.method === "POST" &&
    url.pathname === "/api/cinema/production-plan"
  ) {
    try {
      const input = await readBody(req);
      const plan = createCinemaProductionPlan(
        input.screenplay
      );

      return sendJSON(res, 200, {
        ok: true,
        productionPlan: plan,
      });
    } catch (error) {
      return sendJSON(res, 400, {
        ok: false,
        error: error.message,
      });
    }
  }

  return sendJSON(res, 404, {
    ok: false,
    error: "API endpoint not found.",
  });
}

function serveWebsite(req, res, url) {
  if (!fs.existsSync(DIST_DIR)) {
    return sendJSON(res, 503, {
      ok: false,
      error: "Website build not found. Run npm run build first.",
    });
  }

  let requestedPath = decodeURIComponent(url.pathname);

  if (requestedPath === "/") {
    requestedPath = "/index.html";
  }

  const filePath = path.resolve(
    DIST_DIR,
    "." + requestedPath
  );

  if (
    filePath !== DIST_DIR &&
    !filePath.startsWith(DIST_DIR + path.sep)
  ) {
    return sendJSON(res, 403, {
      ok: false,
      error: "Access denied.",
    });
  }

  if (
    !fs.existsSync(filePath) ||
    !fs.statSync(filePath).isFile()
  ) {
    const indexPath = path.join(DIST_DIR, "index.html");

    if (!fs.existsSync(indexPath)) {
      return sendJSON(res, 404, {
        ok: false,
        error: "Page not found.",
      });
    }

    return fs.createReadStream(indexPath).pipe(res);
  }

  const extension = path.extname(filePath);

  res.writeHead(200, {
    "Content-Type":
      MIME_TYPES[extension] || "application/octet-stream",
  });

  if (req.method === "HEAD") {
    return res.end();
  }

  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin;

  if (origin === WEBSITE_ORIGIN) {
    res.setHeader(
      "Access-Control-Allow-Origin",
      WEBSITE_ORIGIN
    );
    res.setHeader(
      "Access-Control-Allow-Methods",
      "GET, POST, OPTIONS"
    );
    res.setHeader(
      "Access-Control-Allow-Headers",
      "Content-Type"
    );
  }

  res.setHeader("Vary", "Origin");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  try {
    const url = new URL(
      req.url,
      `http://${req.headers.host || "localhost"}`
    );

    if (url.pathname.startsWith("/api/cinema/")) {
      return await handleAPI(req, res, url);
    }

    if (req.method === "GET" || req.method === "HEAD") {
      return serveWebsite(req, res, url);
    }

    return sendJSON(res, 405, {
      ok: false,
      error: "Method not allowed.",
    });
  } catch (error) {
    console.error("Cinema server error:", error);

    return sendJSON(res, 500, {
      ok: false,
      error: "Internal server error.",
    });
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(
    `DAMMY VIBES CINEMA AI running on port ${PORT}`
  );
});
