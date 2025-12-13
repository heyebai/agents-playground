import dotenv from "dotenv";
import path from "node:path";
import {
  createAgent,
  HumanMessage,
  initChatModel,
  type ReactAgent,
} from "langchain";
import { z } from "zod";
import { createPdfReportTool } from "../tools/pdfReportTool";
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
  pdfPath: z
    .string()
    .optional()
    .describe("If created, filesystem path to a PDF report"),
});

export type PriceAgentResult = z.infer<typeof priceSchema>;
type PriceAgent = ReactAgent<PriceAgentResult>;

const geminiKey = process.env.GOOGLE_API_KEY?.trim();
const serpApiKey = process.env.SERPAPI_API_KEY?.trim();

const priceAgentPrefix = [
  "You are PriceAgent, a research assistant that finds the lowest reliable price for a shopper.",
  "Be transparent about uncertainty and cite tool output when used.",
  serpApiKey
    ? "Use the pricing search tool to confirm prices."
    : "You do not have web search access; do not invent prices.",
  "After gathering information, write a human-readable report and call create_pdf_report with that report text.",
  "If you created a PDF, include its path in pdfPath in the final structured response.",
].join("\n\n");

let cachedAgent: Promise<PriceAgent> | null = null;

const buildAgent = async () => {
  const tools = [
    ...(serpApiKey ? [createSerpPriceTool(serpApiKey)] : []),
    createPdfReportTool(),
  ];
  const model = await initChatModel("gemini-2.5-flash", {
    modelProvider: "google-genai",
    apiKey: geminiKey,
    temperature: 0.2,
  });

  return createAgent<PriceAgentResult>({
    model,
    tools,
    systemPrompt: priceAgentPrefix,
    responseFormat: priceSchema,
  });
};

export const getPriceAgentExecutor = (): Promise<PriceAgent> => {
  if (!cachedAgent) cachedAgent = buildAgent();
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
  const customContext = options.context ? `Context: ${options.context}\n` : "";
  const prompt = `Product: ${options.product}\nLocation: ${location}\n${customContext}`;

  const result = await agent.invoke({
    messages: [new HumanMessage(prompt)],
  });

  if (!result.structuredResponse) {
    throw new Error("Price agent did not produce structured output.");
  }

  const structured =
    typeof result.structuredResponse === "string"
      ? JSON.parse(result.structuredResponse)
      : result.structuredResponse;

  return priceSchema.parse(structured);
};
