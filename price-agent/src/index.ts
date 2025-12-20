import "./env";
import { runPriceAgent } from "./agent/priceAgent";

const main = async () => {
  const product = process.env.SAMPLE_PRODUCT ?? "R.M. Williams Craftsman boot";
  const location = process.env.DEFAULT_LOCATION ?? "San Francisco, CA";

  try {
    const response = await runPriceAgent({
      product,
      location,
      context:
        "Focus on major online retailers and shipping cost transparency.",
    });

    console.log("Structured price response:");
    console.log(JSON.stringify(response, null, 2));
  } catch (error) {
    console.error("Failed to produce a pricing recommendation:", error);
    process.exit(1);
  }
};

main();
