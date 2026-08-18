const { z } = require('zod');

// Generic Zod Provenance Wrapper matching mongoose utils
const ZodProvenanceSchema = (valueSchema) => z.object({
  value: valueSchema,
  source: z.enum(['extractive', 'generated']),
  evidence: z.string(),
  confidence: z.number().min(0).max(100)
});

// Step 1: Company Research Schema
const CompanyZodSchema = z.object({
  name: ZodProvenanceSchema(z.string()),
  industry: ZodProvenanceSchema(z.string()),
  description: ZodProvenanceSchema(z.string()),
  valueProposition: ZodProvenanceSchema(z.string()),
  targetMarketSummary: ZodProvenanceSchema(z.string()),
});

// Step 2: Product List Schema (Exactly 3 Products)
const ProductZodSchema = z.object({
  name: ZodProvenanceSchema(z.string()),
  description: ZodProvenanceSchema(z.string()),
  keyFeatures: ZodProvenanceSchema(z.array(z.string())),
  targetUseCase: ZodProvenanceSchema(z.string()),
  idealCustomerSummary: ZodProvenanceSchema(z.string()),
});
const ProductListZodSchema = z.object({
  products: z.array(ProductZodSchema).length(3)
});

// Step 3: ICP List Schema (Exactly 3 ICPs)
const ICPZodSchema = z.object({
  name: ZodProvenanceSchema(z.string()),
  industry: ZodProvenanceSchema(z.string()),
  companySizeRange: ZodProvenanceSchema(z.string()),
  keyPainPoints: ZodProvenanceSchema(z.array(z.string())),
  buyingTriggers: ZodProvenanceSchema(z.array(z.string())),
});
const ICPListZodSchema = z.object({
  icps: z.array(ICPZodSchema).length(3)
});

// Step 4: Persona List Schema (Exactly 3 Personas)
const PreferredChannelZodSchema = z.object({
  channel: z.enum(['email', 'LinkedIn', 'phone']),
  reason: z.string()
});
const PersonaZodSchema = z.object({
  name: ZodProvenanceSchema(z.string()),
  seniorityLevel: ZodProvenanceSchema(z.string()),
  responsibilities: ZodProvenanceSchema(z.array(z.string())),
  goals: ZodProvenanceSchema(z.array(z.string())),
  objections: ZodProvenanceSchema(z.array(z.string())),
  preferredChannel: ZodProvenanceSchema(PreferredChannelZodSchema),
});
const PersonaListZodSchema = z.object({
  personas: z.array(PersonaZodSchema).length(3)
});

/**
 * Handles Zod parsing and executes corrective re-prompting on failure.
 * @param {z.ZodSchema} schema Zod schema to validate against
 * @param {Function} llmCallFn Async function to make the LLM call: (system, user, stepName) => JSON
 * @param {string} systemPrompt The step's system instructions
 * @param {string} userPrompt The step's user prompt template
 * @param {string} stepName Identifier for logging/mock mapping
 * @returns {Promise<Object>} The validated JSON data
 */
async function validateAndRetry(schema, llmCallFn, systemPrompt, userPrompt, stepName) {
  let responseJson;
  try {
    // 1. Initial attempt
    responseJson = await llmCallFn(systemPrompt, userPrompt, stepName);
    
    // Validate
    const result = schema.safeParse(responseJson);
    if (result.success) {
      return result.data;
    }

    console.warn(`[Retry System] Validation failed for step "${stepName}" on first attempt. Zod Errors:`, result.error.errors);

    // 2. Format corrective user prompt
    const correctiveUserPrompt = `${userPrompt}

[CRITICAL: SCHEMA VALIDATION ATTEMPT 1 FAILED]
Your previous response did not match the required Zod schema. 
Validation Errors:
${JSON.stringify(result.error.errors, null, 2)}

Your previous invalid JSON response:
---
${JSON.stringify(responseJson, null, 2)}
---

Please correct the errors and output a valid JSON object matching the original instructions exactly. 
Double check:
- Ensure lists (products, icps, personas) have EXACTLY 3 elements.
- Ensure all provenance envelopes are fully filled.
- Ensure channel is strictly one of: "email", "LinkedIn", "phone".
`;

    console.log(`[Retry System] Re-prompting LLM for step "${stepName}" with schema corrections...`);
    
    // 3. Retry attempt
    responseJson = await llmCallFn(systemPrompt, correctiveUserPrompt, stepName);
    
    // Validate again
    const retryResult = schema.safeParse(responseJson);
    if (retryResult.success) {
      console.log(`[Retry System] Step "${stepName}" successfully validated on retry!`);
      return retryResult.data;
    }

    // If it fails again, throw error
    throw new Error(`Zod validation failed twice. Second-run errors: ${JSON.stringify(retryResult.error.errors)}`);
  } catch (error) {
    console.error(`[Retry System] Error executing step "${stepName}":`, error.message);
    throw error;
  }
}

module.exports = {
  CompanyZodSchema,
  ProductListZodSchema,
  ICPListZodSchema,
  PersonaListZodSchema,
  validateAndRetry
};
