import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: process.env.GEMINI_MODEL });

export const askGemini = async (req, res) => {
  try {
    const { question } = req.body;

    const result = await model.generateContent(question);

    const answer = result.response.text();  

    return res.json({ answer });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: error.message });
  }
};
