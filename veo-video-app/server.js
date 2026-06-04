import express from "express";
import axios from "axios";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const API_KEY = process.env.VEO_API_KEY;

/* -------------------------
   HEALTH CHECK
--------------------------*/
app.get("/", (req, res) => {
  res.send("MVP Server Running 🚀");
});

/* -------------------------
   CREATE VIDEO
--------------------------*/
app.post("/api/generate", async (req, res) => {
  try {
    const { prompt } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: "Prompt required" });
    }

    const response = await axios.post(
      "https://api.veo.google.com/v1/videos:generate",
      { prompt },
      {
        headers: {
          Authorization: `Bearer ${API_KEY}`,
          "Content-Type": "application/json"
        }
      }
    );

    const id = response.data.id;

    res.json({ id });

  } catch (err) {
    console.log(err.message);
    res.status(500).json({ error: "Generation failed" });
  }
});

/* -------------------------
   CHECK STATUS
--------------------------*/
app.get("/api/status/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const response = await axios.get(
      `https://api.veo.google.com/v1/videos/${id}`,
      {
        headers: {
          Authorization: `Bearer ${API_KEY}`
        }
      }
    );

    res.json({
      status: response.data.status,
      videoUrl: response.data.videoUrl || null
    });

  } catch (err) {
    console.log(err.message);
    res.status(500).json({ error: "Status error" });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
