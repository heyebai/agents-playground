import {
  createAgent,
  HumanMessage,
  initChatModel,
  type ReactAgent,
} from "langchain";
import dotenv from "dotenv";
import path from "path";
import { z } from "zod";
import { createSerpPriceTool } from "../tools/serpTool";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { StructuredOutputParser } from "@langchain/core/dist/output_parsers";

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
      shippingHint: z.string().optional(),
    })
    .describe("Primary option with the lowest confirmed price"),
  alternatives: z
    .array(
      z.object({
        vendor: z.string(),
        price: z.string(),
        currency: z.string(),
        link: z.string().url().optional(),
      })
    )
    .max(3)
    .describe("Backup storefronts or listings with similar pricing"),
  actionPlan: z
    .array(z.string())
    .max(5)
    .describe("Steps to complete the purchase or keep track of price changes"),
  summary: z.string().describe("Short justification for the chosen deal"),
});

type PriceAgent = ReactAgent<PriceAgentResult>;

const geminiModel = process.env.GEMINI_MODEL ?? "gemini-1.5-pro";
const geminiKey = process.env.GOOGLE_API_KEY;
const serpApiKey = process.env.SERPAPI_API_KEY;

if (!geminiKey) {
  throw new Error("GOOGLE_API_KEY must be provided to use Gemini.");
}

if (!serpApiKey) {
  throw new Error("SERPAPI_API_KEY must be provided for price lookup tooling.");
}

const priceAgentPrefix = [
  "You are PriceAgent, a research assistant that always looks for the lowest reliable price for a shopper.",
  "Lint your reasoning against real-world tool output and be transparent about uncertainty.",
  "Return a structured response that matches the provided schema.",
].join("\n\n");

let cachedAgent: Promise<PriceAgent> | null = null;
// const parser = StructuredOutputParser.fromZodSchema(priceSchema);
const buildAgent = async () => {
  const tool = createSerpPriceTool(serpApiKey);
  const model = await initChatModel("gemini-2.5-flash", {
    modelProvider: "google-genai",
    apiKey: geminiKey,
    temperature: 0.2,
  });

  return createAgent<PriceAgentResult>({
    model: model,
    tools: [tool],
    systemPrompt: priceAgentPrefix,
    responseFormat: priceSchema,
  });
};

export type PriceAgentResult = z.infer<typeof priceSchema>;

export const getPriceAgentExecutor = (): Promise<PriceAgent> => {
  if (!cachedAgent) {
    cachedAgent = buildAgent();
  }

  return cachedAgent;
};

const ensureLocation = (location?: string) =>
  location ?? process.env.DEFAULT_LOCATION ?? "your local market";

export const runPriceAgent = async (options: {
  product: string;
  location?: string;
  context?: string;
}): Promise<PriceAgentResult> => {
  const agent = await getPriceAgentExecutor();
  const location = ensureLocation(options.location);
  console.log("Using location:", location);
  const customContext = options.context ? `Context: ${options.context}\n` : "";
  const prompt = `Product: ${options.product}\nLocation: ${location}\n${customContext}`;
  console.log("Price agent prompt:", prompt);
  const result = await agent.invoke({
    messages: [new HumanMessage(prompt)],
  });
  console.log("Raw price agent result:", result);
  if (!result.structuredResponse) {
    throw new Error("Price agent did not produce structured output.");
  }

  const structured =
    typeof result.structuredResponse === "string"
      ? JSON.parse(result.structuredResponse)
      : result.structuredResponse;

  return priceSchema.parse(structured);
};
