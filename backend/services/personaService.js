const Persona = require('../models/Persona');
const llmService = require('./llmService');
const { PersonaListZodSchema, validateAndRetry } = require('./validationHelper');

class PersonaService {
  /**
   * Generates exactly 3 buying Personas for a given ICP.
   * Leverages caching if the Personas are already present in MongoDB.
   * @param {Object} icp Mongoose ICP document
   * @param {Object} product Mongoose Product document
   * @returns {Promise<Array>} Array of 3 Mongoose Persona documents
   */
  async run(icp, product) {
    // 1. Caching check: if exactly 3 personas exist for this icpId, return them
    const cachedPersonas = await Persona.find({ icpId: icp._id });
    if (cachedPersonas && cachedPersonas.length === 3) {
      console.log(`[Cache Hit] 3 Personas for ICP ${icp.name.value} retrieved from database.`);
      return cachedPersonas;
    }

    // 2. Define prompts matching PROMPTS.md
    const systemPrompt = `You are a sales methodology coach. Based on the target ICP and the product being sold, generate exactly 3 buying Personas within that ICP.
You must return your output strictly in JSON format. Do not include any freeform prose.
The output must contain a "personas" array with EXACTLY 3 items.

Each Persona field must use the Provenance Envelope:
{
  "value": <data_value>,
  "source": "extractive" | "generated",
  "evidence": "<precise quote or 'generated'>",
  "confidence": <0-100>
}

Persona Guidelines:
- "name": The job role/title (e.g. "VP of Infrastructure", "Chief Information Security Officer"). Do NOT use real human names (like "John Doe" or "Sarah").
- "seniorityLevel": e.g., Director, VP, C-Suite, Manager.
- "responsibilities": List of 3-5 core duties (value is array of strings).
- "goals": List of 3-5 goals they care about (value is array of strings).
- "objections": List of 3-5 common objections they would raise against this product (value is array of strings).
- "preferredChannel": Provenance envelope wrapping an object:
  {
    "channel": "email" | "LinkedIn" | "phone",
    "reason": "A one-line strategic explanation of why this channel is preferred for this persona."
  }`;

    const userPrompt = `Product: ${product.name.value} (${product.description.value})
ICP Context:
---
ICP Name: ${icp.name.value}
Industry: ${icp.industry.value}
Company Size: ${icp.companySizeRange.value}
Pain Points: ${JSON.stringify(icp.keyPainPoints.value)}
Buying Triggers: ${JSON.stringify(icp.buyingTriggers.value)}
---

Generate exactly 3 distinct decision-maker Personas for this ICP. Return a JSON object with a single key "personas" mapping to an array of exactly 3 persona objects.`;

    // 3. Execute LLM call with corrective retry validation
    const validatedData = await validateAndRetry(
      PersonaListZodSchema,
      (sys, usr, step) => llmService.generateJSON(sys, usr, step),
      systemPrompt,
      userPrompt,
      'personas'
    );

    // 4. Save to Database
    const savedPersonas = [];
    for (const item of validatedData.personas) {
      const persona = new Persona({
        icpId: icp._id,
        name: item.name,
        seniorityLevel: item.seniorityLevel,
        responsibilities: item.responsibilities,
        goals: item.goals,
        objections: item.objections,
        preferredChannel: item.preferredChannel
      });
      await persona.save();
      savedPersonas.push(persona);
    }

    console.log(`[Step 4] Generated and saved 3 Personas for ICP: ${icp.name.value}`);
    return savedPersonas;
  }
}

module.exports = new PersonaService();
