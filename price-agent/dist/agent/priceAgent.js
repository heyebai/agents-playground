import { StructuredOutputParser } from "langchain/output_parsers";
import { AgentExecutor } from "langchain/agents";
import { createReactAgent } from "langchain/agents/react";
import { GoogleGemini } from "langchain/llms/googlegemini";
import dotenv from "dotenv";
import path from "path";
import { z } from "zod";
import { createSerpPriceTool } from "../tools/serpTool";
dotenv.config({ path: path.resolve(process.cwd(), ".env") });
const priceSchema = z.object({
    product: z.string().describe("Product or category the user wants to buy"),
    location: z.string().describe("Location or market context of the user"),
    bestDeal: z
        .object({
        vendor: z.string(),
        price: z.string(),
        currency: z.string(),
        link: z.string().url().optional(),
        shippingHint: z.string().optional()
    })
        .describe("Primary option with the lowest confirmed price"),
    alternatives: z
        .array(z.object({
        vendor: z.string(),
        price: z.string(),
        currency: z.string(),
        link: z.string().url().optional()
    }))
        .max(3)
        .describe("Backup storefronts or listings with similar pricing"),
    actionPlan: z
        .array(z.string())
        .max(5)
        .describe("Steps to complete the purchase or keep track of price changes"),
    summary: z.string().describe("Short justification for the chosen deal")
});
const parser = StructuredOutputParser.fromZodSchema(priceSchema);
const formatInstructions = parser.getFormatInstructions();
const geminiModel = process.env.GEMINI_MODEL ?? "gemini-1.5-pro";
const geminiKey = process.env.GOOGLE_API_KEY;
const geminiSecret = process.env.GOOGLE_API_SECRET;
const serpApiKey = process.env.SERPAPI_API_KEY;
if (!geminiKey || !geminiSecret) {
    throw new Error("GOOGLE_API_KEY and GOOGLE_API_SECRET must be provided to use Gemini.");
}
if (!serpApiKey) {
    throw new Error("SERPAPI_API_KEY must be provided for price lookup tooling.");
}
const priceAgentPrefix = [
    "You are PriceAgent, a research assistant that always looks for the lowest reliable price for a shopper.",
    "Lint your reasoning against real-world tool output and be transparent about uncertainty.",
    "Adhere to this JSON schema for every final response:",
    formatInstructions
].join("\n\n");
const priceAgentSuffix = "Begin! {input}\n{agent_scratchpad}";
let cachedAgent = null;
const buildGemini = () => new GoogleGemini({
    modelName: geminiModel,
    temperature: 0.2,
    credentials: {
        clientId: geminiKey,
        clientSecret: geminiSecret
    }
});
const buildAgent = async () => {
    const tool = createSerpPriceTool(serpApiKey);
    const agent = await createReactAgent({
        tools: [tool],
        llm: buildGemini(),
        agentArgs: {
            prefix: priceAgentPrefix,
            suffix: priceAgentSuffix,
            inputVariables: ["input", "agent_scratchpad"]
        }
    });
    return AgentExecutor.fromAgentAndTools({
        agent,
        tools: [tool],
        verbose: false
    });
};
export const getPriceAgentExecutor = () => {
    if (!cachedAgent) {
        cachedAgent = buildAgent();
    }
    return cachedAgent;
};
const ensureLocation = (location) => location ?? process.env.DEFAULT_LOCATION ?? "your local market";
export const runPriceAgent = async (options) => {
    const executor = await getPriceAgentExecutor();
    const location = ensureLocation(options.location);
    const customContext = options.context ? `Context: ${options.context}\n` : "";
    const prompt = `Product: ${options.product}\nLocation: ${location}\n${customContext}${formatInstructions}`;
    const result = await executor.call({ input: prompt });
    const answerText = result.output_text ?? result.output;
    if (!answerText) {
        throw new Error("Price agent did not produce output.");
    }
    return parser.parse(answerText);
};
