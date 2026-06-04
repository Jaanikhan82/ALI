import express from "express";
import axios from "axios";
import cors from "cors";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import ffmpeg from "fluent-ffmpeg";
import { v4 as uuid } from "uuid";
import { fileURLToPath } from "url";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

const API_KEY = process.env.VEO_API_KEY;
const character = JSON.parse(
  fs.readFileSync(path.join(__dirname, "character.lock.json"), "utf-8")
);

function buildScenes(idea) {
  return [
    {
      duration: 5,
      prompt: `Scene 1 (HOOK 0-5s): ${idea}.
${character.mainCharacter} and ${character.girlCharacter}.
cinematic ultra realistic, sharp focus, no blur.`
    },
    {
      duration: 5,
      prompt: `Scene 2 (5-10s): same characters, same outfit, playful interaction in same location.`
    },
    {
      duration: 5,
      prompt: `Scene 3 (10-15s): emotional moment or small conflict, cinematic lighting.`
    },
    {
      duration: 5,
      prompt: `Scene 4 (15-20s): emotional ending, warm sunset, calm mood, romantic closure.`
    }
  ];
}

async function generateVideo(prompt) {
  const res = await axios.post(
    "https://api.veo.google.com/v1/videos:generate",
    { prompt },
    {
      headers: {
        Authorization: `Bearer ${API_KEY}`
      }
    }
  );

  const id = res.data.id;
  return await waitForVideo(id);
}

async function waitForVideo(id) {
  while (true) {
    const res = await axios.get(
      `https://api.veo.google.com/v1/videos/${id}`,
      {
        headers: {
          Authorization: `Bearer ${API_KEY}`
        }
      }
    );

    if (res.data.status === "completed") {
      return res.data.videoUrl;
    }

    await new Promise((r) => setTimeout(r, 3000));
  }
}

async function generateVoice(text) {
  const file = `./audio/${uuid()}.mp3`;

  // Example placeholder (replace with real TTS API)
  fs.writeFileSync(file, "AUDIO_BINARY_DATA");

  return file;
}

async function downloadFile(url, destination) {
  const writer = fs.createWriteStream(destination);
  const response = await axios.get(url, { responseType: "stream" });
  response.data.pipe(writer);
  return new Promise((resolve, reject) => {
    writer.on("finish", resolve);
    writer.on("error", reject);
  });
}

function stitchVideos(videoUrls, musicPath, voicePath, id) {
  return new Promise((resolve, reject) => {
    const output = `./outputs/${id}.mp4`;

    let command = ffmpeg();

    videoUrls.forEach((v) => {
      command = command.input(v);
    });

    command
      .complexFilter([
        `[0:v][1:v][2:v][3:v]concat=n=4:v=1:a=0[outv]`
      ])
      .outputOptions("-map", "[outv]")
      .output(output)
      .on("end", () => resolve(output))
      .on("error", reject)
      .run();
  });
}

app.post("/api/full-20s", async (req, res) => {
  try {
    const { idea } = req.body;
    const id = uuid();

    const scenes = buildScenes(idea);
    const videoClips = [];

    for (let i = 0; i < scenes.length; i++) {
      const videoUrl = await generateVideo(scenes[i].prompt);
      videoClips.push(videoUrl);
    }

    const voice = await generateVoice(idea);
    const music = path.join(__dirname, "audio", "bg.mp3");

    const finalVideo = await stitchVideos(videoClips, music, voice, id);

    res.json({
      success: true,
      video: finalVideo,
      project_id: id,
      scenes,
      character,
      created_at: new Date().toISOString()
    });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "failed pipeline", details: err.message });
  }
});

app.get("/", (req, res) => {
  res.send("Veo App server is running");
});

app.listen(port, () => {
  console.log(`Veo App server listening on http://localhost:${port}`);
});
