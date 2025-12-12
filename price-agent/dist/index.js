import { runPriceAgent } from "./agent/priceAgent";
const main = async () => {
    const product = process.env.SAMPLE_PRODUCT ?? "AirPods Pro (2nd generation)";
    const location = process.env.SAMPLE_LOCATION ?? "San Francisco, CA";
    try {
        const response = await runPriceAgent({
            product,
            location,
            context: "Focus on major online retailers and shipping cost transparency."
        });
        console.log("Structured price response:");
        console.log(JSON.stringify(response, null, 2));
    }
    catch (error) {
        console.error("Failed to produce a pricing recommendation:", error);
        process.exit(1);
    }
};
if (import.meta.main) {
    main();
}
