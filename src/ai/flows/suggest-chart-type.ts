'use server';

/**
 * @fileOverview AI-powered chart suggestion flow. It suggests Mermaid chart types based on a descriptive prompt.
 *
 * - suggestChartType - A function that suggests a chart type based on the user's prompt.
 * - SuggestChartTypeInput - The input type for the suggestChartType function.
 * - SuggestChartTypeOutput - The return type for the suggestChartType function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestChartTypeInputSchema = z.object({
  prompt: z
    .string()
    .describe("A description of the data or relationship the user wants to chart."),
});
export type SuggestChartTypeInput = z.infer<typeof SuggestChartTypeInputSchema>;

const SuggestChartTypeOutputSchema = z.object({
  suggestion: z
    .string()
    .describe("A Mermaid syntax snippet that represents the suggested chart type."),
});
export type SuggestChartTypeOutput = z.infer<typeof SuggestChartTypeOutputSchema>;

export async function suggestChartType(input: SuggestChartTypeInput): Promise<SuggestChartTypeOutput> {
  return suggestChartTypeFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestChartTypePrompt',
  input: {schema: SuggestChartTypeInputSchema},
  output: {schema: SuggestChartTypeOutputSchema},
  prompt: `You are an expert in data visualization and Mermaid syntax. Based on the user's description, suggest a Mermaid syntax snippet for the most appropriate chart type.

Description: {{{prompt}}}

Suggestion:`,
});

const suggestChartTypeFlow = ai.defineFlow(
  {
    name: 'suggestChartTypeFlow',
    inputSchema: SuggestChartTypeInputSchema,
    outputSchema: SuggestChartTypeOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
