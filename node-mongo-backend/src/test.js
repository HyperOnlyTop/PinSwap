require("dotenv").config();
const { GoogleGenerativeAI } = require("@google/generative-ai");

async function test() {
  try {
    console.log("MODEL:", process.env.GEMINI_MODEL); // debug

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({
      model: process.env.GEMINI_MODEL || "gemini-2.5-flash"
    });

    const result = await model.generateContent("Liên quân là game gì?");
    console.log("\nAI trả lời:");
    console.log(result.response.text());

  } catch (error) {
    console.error("\nLỗi:", error);
  }
}

test();
