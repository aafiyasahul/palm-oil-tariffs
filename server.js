import express from "express";
import axios from "axios";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 5000;

// 🧮 Basic Simulation Logic
function runSimulation(tariffRate, baseImportVolume, elasticity = -0.8) {
  const importChangePercent = elasticity * (tariffRate / 100);
  const predictedImportVolume = baseImportVolume * (1 + importChangePercent);
  return { predictedImportVolume, importChangePercent: importChangePercent * 100 };
}

// 🧠 AI Reasoning Function
async function getAIReasoning(tariffRate, importChangePercent) {
  const prompt = `A ${tariffRate}% tariff is projected to change palm oil imports by ${importChangePercent.toFixed(
    2
  )}%. Explain the likely economic and environmental impacts in clear and simple language.`;

  try {
    const response = await axios.post(
      "https://api.openai.com/v1/chat/completions",
      {
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: "You are an expert economic analyst." },
          { role: "user", content: prompt },
        ],
      },
      {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
      }
    );

    return response.data.choices[0].message.content;
  } catch (error) {
    console.error("AI reasoning error:", error.message);
    return "AI explanation not available right now.";
  }
}

// 🚀 Route for simulation
app.post("/simulate", async (req, res) => {
  try {
    const { tariff_rate, base_import_volume } = req.body;

    if (tariff_rate == null || base_import_volume == null) {
      return res.status(400).json({ error: "Missing required fields." });
    }

    // Step 1: Run numeric simulation
    const result = runSimulation(tariff_rate, base_import_volume);

    // Step 2: Get AI reasoning
    const aiExplanation = await getAIReasoning(
      tariff_rate,
      result.importChangePercent
    );

    // Step 3: Send response
    res.json({
      tariff_rate,
      predicted_import_volume: result.predictedImportVolume,
      import_change_percent: result.importChangePercent,
      ai_analysis: aiExplanation,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error." });
  }
});

// ✅ Health check
app.get("/", (req, res) => {
  res.json({ message: "Palm Oil Tariff Impact Simulator API is running." });
});

// Start server
app.listen(PORT, () => console.log(`✅ Server running on port ${PORT}`));
