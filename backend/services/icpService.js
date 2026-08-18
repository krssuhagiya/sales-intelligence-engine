const ICP = require('../models/ICP');
const llmService = require('./llmService');
const { ICPListZodSchema, validateAndRetry } = require('./validationHelper');

class ICPService {
  /**
   * Generates exactly 3 Ideal Customer Profiles (ICPs) for a given product.
   * Leverages caching if the ICPs are already present in MongoDB.
   * @param {Object} product Mongoose Product document
   * @param {Object} company Mongoose Company document
   * @returns {Promise<Array>} Array of 3 Mongoose ICP documents
   */
  async run(product, company) {
    // 1. Caching check: if exactly 3 ICPs exist for this productId, return them
    const cachedICPs = await ICP.find({ productId: product._id });
    if (cachedICPs && cachedICPs.length === 3) {
      console.log(`[Cache Hit] 3 ICPs for product ${product.name.value} retrieved from database.`);
      return cachedICPs;
    }

    // 2. Define prompts matching PROMPTS.md
    const systemPrompt = `You are a B2B sales development expert. Based on the parent company and the specific product details, generate exactly 3 Ideal Customer Profiles (ICPs) for this product.
You must return your output strictly in JSON format matching the schema below. Do not include any freeform prose.
The output must contain an "icps" array with EXACTLY 3 items.

Each ICP field must use the Provenance Envelope:
{
  "value": <data_value>,
  "source": "extractive" | "generated",
  "evidence": "<precise quote or 'generated'>",
  "confidence": <0-100>
}

ICPs must include:
- "name": A label/name for the ICP (e.g. "Mid-Market Fintech Firms", "Enterprise Healthcare Networks").
- "industry": The industry this ICP belongs to.
- "companySizeRange": The size range of the company (e.g. "500-1000 employees", "10,000+ employees").
- "keyPainPoints": A list of 3-5 pain points this ICP experiences (value is an array of strings).
- "buyingTriggers": A list of 3-5 business events that trigger a need for this product (e.g., scaling engineering team, audit failures, system migration; value is an array of strings).`;

    const userPrompt = `Company: ${company.name.value} (${company.description.value})
Product Context:
---
Product Name: ${product.name.value}
Description: ${product.description.value}
Key Features: ${JSON.stringify(product.keyFeatures.value)}
Target Use Case: ${product.targetUseCase.value}
---

Generate exactly 3 distinct ICPs that would be ideal buyers for this specific product. Return a JSON object with a single key "icps" mapping to an array of exactly 3 ICP objects.`;

    // 3. Execute LLM call with corrective retry validation
    const validatedData = await validateAndRetry(
      ICPListZodSchema,
      (sys, usr, step) => llmService.generateJSON(sys, usr, step),
      systemPrompt,
      userPrompt,
      'icps'
    );

    // 4. Save to Database
    const savedICPs = [];
    for (const item of validatedData.icps) {
      const icp = new ICP({
        productId: product._id,
        name: item.name,
        industry: item.industry,
        companySizeRange: item.companySizeRange,
        keyPainPoints: item.keyPainPoints,
        buyingTriggers: item.buyingTriggers
      });
      await icp.save();
      savedICPs.push(icp);
    }

    console.log(`[Step 3] Generated and saved 3 ICPs for product: ${product.name.value}`);
    return savedICPs;
  }
}

module.exports = new ICPService();
