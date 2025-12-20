import "./env";
import { entrypoint } from "@langchain/langgraph";
import type { PriceAgentResult } from "./agent/priceAgent";
import { runPriceAgent } from "./agent/priceAgent";

export const graph = entrypoint(
  "price_agent",
  async (input: {
    product: string;
    location?: string;
    context?: string;
  }): Promise<PriceAgentResult> => {
    return runPriceAgent(input);
  }
);

