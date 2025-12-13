import SerpApi from "google-search-results-nodejs";
import { tool } from "langchain";
const safeParse = (input) => {
    try {
        return JSON.parse(input);
    }
    catch {
        return { query: input };
    }
};
const formatHit = (hit, index) => {
    const title = hit.title?.trim() ?? "Unknown vendor";
    const price = hit.price?.value
        ? `${hit.price.value} ${hit.price.currency?.symbol ?? hit.price.currency?.code ?? ""}`.trim()
        : hit.snippet ?? "Price not listed";
    const link = hit.link ?? hit.source ?? "Link not available";
    return `${index + 1}. ${title} — ${price}\n   ${link}`;
};
export const createSerpPriceTool = (apiKey) => {
    if (!apiKey) {
        throw new Error("SERPAPI_API_KEY is required to use the price search tool");
    }
    const client = new SerpApi.GoogleSearchResults(apiKey);
    return tool(async (input) => {
        const payload = safeParse(input);
        const product = payload.product ?? payload.query;
        if (!product) {
            return "Please provide a product description.";
        }
        const location = payload.location ?? "United States";
        const query = `${product} price ${location}`;
        const searchResponse = await new Promise((resolve, reject) => {
            try {
                client.json({
                    q: query,
                    location,
                    hl: "en",
                    gl: payload.country,
                    num: 5
                }, resolve);
            }
            catch (error) {
                reject(error);
            }
        });
        const hits = (searchResponse?.organic_results ?? [])
            .slice(0, 3)
            .map((hit, index) => formatHit(hit, index));
        if (!hits.length) {
            return `No reliable pricing hits returned for "${query}"`;
        }
        return `Query: ${query}\nLocation: ${location}\nResults:\n${hits.join("\n")}`;
    }, {
        name: "serp_price_search",
        description: "Fetches product pricing snapshots from live web results. Input can be plain text or JSON {product, location}."
    });
};
