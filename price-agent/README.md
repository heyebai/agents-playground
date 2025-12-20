# Price Agent

This workspace contains a LangChain 1.x powered React-style agent (built with `createAgent`) that runs on Gemini and presents structured, location-aware pricing intelligence for shopper queries.

## Layout

- `src/agent/priceAgent.ts` — instantiates the React agent via `createAgent`, connects Gemini, wires up tools, and enforces structured output.
- `src/graph.ts` — LangGraph entrypoint export (`graph`) for LangGraph Studio and LangSmith tracing.
- `src/tools/serpTool.ts` — defines a SerpAPI-based tool that fetches competitive pricing hints and metadata.
- `src/index.ts` — example runtime script showing how to call the agent with a product/location.

## Setup

1. Copy `.env.example` to `.env` and fill in:
   - `GEMINI_MODEL` for your desired Gemini deployment.
   - `GOOGLE_API_KEY` for the Gemini client credentials.
   - `SERPAPI_API_KEY` to use the search tool.
   - Optional: `DEFAULT_LOCATION` to serve as fallback when none is provided.
2. Run `npm install` from the `agent` folder.

### Optional: LangSmith integration

- To enable tracing in LangSmith (so runs show up in the LangSmith UI/Studio), set the following environment variables in your `.env`:
  - `LANGSMITH_TRACING=true`
  - `LANGSMITH_ENDPOINT=https://api.smith.langchain.com`
  - `LANGSMITH_API_KEY=...`
  - `LANGSMITH_PROJECT=price-agent` (optional)

This project loads `.env` automatically via `src/env.ts`, including when importing the graph from `langgraph.json`.

## Usage

- `npm run dev` executes `src/index.ts`, which prompts the agent with a sample product and location.
- Import `runPriceAgent` from `src/agent/priceAgent.ts` to integrate the agent inside your workflow or test harness.

The agent always returns a structured JSON object (captured by the Zod schema in `priceAgent.ts`) describing:

1. The requested `product` and `location`.
2. The `bestDeal` entry for the most competitive vendor.
3. Up to three `alternatives` for comparison.
4. An `actionPlan` of follow-up steps.
5. A short `summary` that ties everything to the requested location.

Sample response:

```json
{
  "product": "MacBook Air M3",
  "location": "San Francisco, CA",
  "bestDeal": {
    "vendor": "Example Electronics",
    "price": "1,049.00",
    "currency": "USD",
    "link": "https://example.com/macbook-air-m3"
  },
  "alternatives": [
    {
      "vendor": "Another Store",
      "price": "1,059.99",
      "currency": "USD",
      "link": "https://another.com/macbook-air-m3"
    }
  ],
  "actionPlan": [
    "Check the Example Electronics cart for the promotional code PRICE-LOWER.",
    "Watch the price for 6 hours before buying in case a flash sale hits."
  ],
  "summary": "San Francisco shoppers still save most with Example Electronics after factoring in free local pickup."
}
```
