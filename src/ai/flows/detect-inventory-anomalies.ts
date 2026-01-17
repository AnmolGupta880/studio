'use server';

/**
 * @fileOverview An anomaly detection AI agent for inventory and order patterns.
 *
 * - detectInventoryAnomalies - A function that handles the anomaly detection process.
 * - DetectInventoryAnomaliesInput - The input type for the detectInventoryAnomalies function.
 * - DetectInventoryAnomaliesOutput - The return type for the detectInventoryAnomalies function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const DetectInventoryAnomaliesInputSchema = z.object({
  inventoryData: z
    .string()
    .describe(
      'Historical and current inventory data, including product SKUs, quantities, warehouse locations, and timestamps.'
    ),
  orderData: z
    .string()
    .describe(
      'Historical and current order data, including order IDs, product SKUs, quantities, order dates, and customer information.'
    ),
  threshold: z
    .number()
    .default(3)
    .describe(
      'The threshold (in standard deviations) above which an inventory change or order pattern is considered an anomaly. Default is 3.'
    ),
});
export type DetectInventoryAnomaliesInput = z.infer<
  typeof DetectInventoryAnomaliesInputSchema
>;

const DetectInventoryAnomaliesOutputSchema = z.object({
  anomalies: z
    .array(z.string())
    .describe(
      'A list of descriptions of any anomalies detected in the inventory or order data.'
    ),
  summary: z
    .string()
    .describe(
      'A brief summary of the detected anomalies and their potential impact.'
    ),
});
export type DetectInventoryAnomaliesOutput = z.infer<
  typeof DetectInventoryAnomaliesOutputSchema
>;

export async function detectInventoryAnomalies(
  input: DetectInventoryAnomaliesInput
): Promise<DetectInventoryAnomaliesOutput> {
  return detectInventoryAnomaliesFlow(input);
}

const detectInventoryAnomaliesPrompt = ai.definePrompt({
  name: 'detectInventoryAnomaliesPrompt',
  input: {schema: DetectInventoryAnomaliesInputSchema},
  output: {schema: DetectInventoryAnomaliesOutputSchema},
  prompt: `You are an expert in warehouse inventory management and data analysis.  Your task is to analyze the provided inventory and order data to identify any unusual patterns or anomalies that could indicate errors, fraud, or other issues.

  Inventory Data: {{{inventoryData}}}
  Order Data: {{{orderData}}}
  Anomaly Threshold: {{{threshold}}} standard deviations

  Consider these factors when identifying anomalies:
  - Unexpected spikes or drops in inventory levels for specific products.
  - Sudden changes in order frequency or quantity for certain items.
  - Unusual order patterns, such as a large number of orders from the same customer or location in a short period.
  - Discrepancies between inventory levels and order volumes.

  Based on your analysis, provide a list of specific anomalies that you have detected, along with a brief summary of their potential impact.  Focus on anomalies that exceed the specified anomaly threshold.

  Anomalies:
  Summary:`, // Ensure that the AI outputs in the specified JSON format.
});

const detectInventoryAnomaliesFlow = ai.defineFlow(
  {
    name: 'detectInventoryAnomaliesFlow',
    inputSchema: DetectInventoryAnomaliesInputSchema,
    outputSchema: DetectInventoryAnomaliesOutputSchema,
  },
  async input => {
    const {output} = await detectInventoryAnomaliesPrompt(input);
    return output!;
  }
);
