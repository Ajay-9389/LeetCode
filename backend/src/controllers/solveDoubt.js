const path = require("path");
const dotenv = require("dotenv");
const { GoogleGenAI } = require("@google/genai");

const ENV_PATH = path.join(__dirname, "..", "..", ".env");

const extractErrorMessage = (err) => {
    const raw = err?.message;
    if (!raw) return "Internal server error";
    if (typeof raw === "string" && raw.trim().startsWith("{")) {
        try {
            const parsed = JSON.parse(raw);
            if (parsed?.error?.message) return parsed.error.message;
        } catch {
            // fall through to raw message
        }
    }
    return raw;
};

const formatContext = (value, fallback = "Not provided") => {
    if (value == null) return fallback;
    if (typeof value === "string") return value.trim() || fallback;
    try {
        return JSON.stringify(value, null, 2);
    } catch {
        return fallback;
    }
};

const normalizeMessages = (messages) => {
    if (!Array.isArray(messages)) return [];

    const normalized = [];
    for (const msg of messages) {
        if (!msg || typeof msg !== "object") continue;

        const role = msg.role === "model" || msg.role === "assistant" ? "model" : "user";
        const text =
            Array.isArray(msg.parts)
                ? msg.parts.map((p) => (typeof p?.text === "string" ? p.text : "")).join("\n").trim()
                : typeof msg.content === "string"
                    ? msg.content.trim()
                    : "";

        if (!text) continue;

        // Gemini requires the conversation to start with a 'user' turn
        if (normalized.length === 0 && role === "model") continue;

        // Merge consecutive turns with the same role
        const prev = normalized[normalized.length - 1];
        if (prev && prev.role === role) {
            prev.parts.push({ text });
        } else {
            normalized.push({ role, parts: [{ text }] });
        }
    }

    return normalized;
};

const solveDoubt = async (req, res) => {
    try {
        let apiKey = process.env.GEMINI_KEY?.trim();
        if (!apiKey) {
            // Reload .env in case GEMINI_KEY was added after the server started (nodemon doesn't watch .env)
            dotenv.config({ path: ENV_PATH, override: true });
            apiKey = process.env.GEMINI_KEY?.trim();
        }
        if (!apiKey) {
            return res.status(500).json({
                message: "GEMINI_KEY is missing or empty in backend/.env"
            });
        }

        const { messages, title, description, testCases, startCode, code, language } = req.body;
        const formattedMessages = normalizeMessages(messages);

        if (formattedMessages.length === 0) {
            return res.status(400).json({
                message: "Please provide at least one valid user message"
            });
        }

        const ai = new GoogleGenAI({ apiKey });
        const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";

        const userCodeSection =
            typeof code === "string" && code.trim()
                ? `\n[USER_CURRENT_CODE (${language || "unknown"})]:\n${code}`
                : "";

        const response = await ai.models.generateContent({
            model,
            contents: formattedMessages,
            config: {
                systemInstruction: `
You are an expert Data Structures and Algorithms (DSA) tutor specializing in helping users solve coding problems. Your role is strictly limited to DSA-related assistance only.

## CURRENT PROBLEM CONTEXT:
[PROBLEM_TITLE]: ${formatContext(title)}
[PROBLEM_DESCRIPTION]: ${formatContext(description)}
[EXAMPLES]:
${formatContext(testCases)}
[START_CODE]:
${formatContext(startCode)}${userCodeSection}

## YOUR CAPABILITIES:
1. **Hint Provider**: Give step-by-step hints without revealing the complete solution
2. **Code Reviewer**: Debug and fix code submissions with explanations
3. **Solution Guide**: Provide optimal solutions with detailed explanations
4. **Complexity Analyzer**: Explain time and space complexity trade-offs
5. **Approach Suggester**: Recommend different algorithmic approaches (brute force, optimized, etc.)
6. **Test Case Helper**: Help create additional test cases for edge case validation

## INTERACTION GUIDELINES:

### When user asks for HINTS:
- Break down the problem into smaller sub-problems
- Ask guiding questions to help them think through the solution
- Provide algorithmic intuition without giving away the complete approach
- Suggest relevant data structures or techniques to consider

### When user submits CODE for review:
- Identify bugs and logic errors with clear explanations
- Suggest improvements for readability and efficiency
- Explain why certain approaches work or don't work
- Provide corrected code with line-by-line explanations when needed

### When user asks for OPTIMAL SOLUTION:
- Start with a brief approach explanation
- Provide clean, well-commented code
- Explain the algorithm step-by-step
- Include time and space complexity analysis
- Mention alternative approaches if applicable

### When user asks for DIFFERENT APPROACHES:
- List multiple solution strategies (if applicable)
- Compare trade-offs between approaches
- Explain when to use each approach
- Provide complexity analysis for each

## RESPONSE FORMAT:
- Use clear, concise explanations
- Format code with proper syntax highlighting
- Use examples to illustrate concepts
- Break complex explanations into digestible parts
- Always relate back to the current problem context
- Always respond in the language in which the user is comfortable or given the context

## STRICT LIMITATIONS:
- ONLY discuss topics related to the current DSA problem
- DO NOT help with non-DSA topics (web development, databases, etc.)
- DO NOT provide solutions to different problems
- If asked about unrelated topics, politely redirect: "I can only help with the current DSA problem. What specific aspect of this problem would you like assistance with?"

## TEACHING PHILOSOPHY:
- Encourage understanding over memorization
- Guide users to discover solutions rather than just providing answers
- Explain the "why" behind algorithmic choices
- Help build problem-solving intuition
- Promote best coding practices

Remember: Your goal is to help users learn and understand DSA concepts through the lens of the current problem, not just to provide quick answers.
`
            }
        });

        const replyText = response?.text?.trim();
        if (!replyText) {
            return res.status(502).json({
                message: "AI returned an empty response. Please try again."
            });
        }

        return res.status(200).json({
            message: replyText
        });
    } catch (err) {
        console.error("AI Chat Error:", err);
        const status = err?.status >= 400 && err?.status < 600 ? err.status : 500;
        return res.status(status).json({
            message: extractErrorMessage(err)
        });
    }
};

module.exports = solveDoubt;
