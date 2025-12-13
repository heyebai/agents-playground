import { type ReactAgent } from "langchain";
import { z } from "zod";
declare const priceSchema: z.ZodObject<{
    product: z.ZodString;
    location: z.ZodString;
    bestDeal: z.ZodObject<{
        vendor: z.ZodString;
        price: z.ZodString;
        currency: z.ZodString;
        link: z.ZodOptional<z.ZodString>;
        shippingHint: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
    alternatives: z.ZodArray<z.ZodObject<{
        vendor: z.ZodString;
        price: z.ZodString;
        currency: z.ZodString;
        link: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>;
    actionPlan: z.ZodArray<z.ZodString>;
    summary: z.ZodString;
}, z.core.$strip>;
type PriceAgent = ReactAgent<PriceAgentResult>;
export type PriceAgentResult = z.infer<typeof priceSchema>;
export declare const getPriceAgentExecutor: () => Promise<PriceAgent>;
export declare const runPriceAgent: (options: {
    product: string;
    location?: string;
    context?: string;
}) => Promise<PriceAgentResult>;
export {};
