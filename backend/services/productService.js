const Product = require('../models/Product');
const llmService = require('./llmService');
const { ProductListZodSchema, validateAndRetry } = require('./validationHelper');

class ProductService {
  /**
   * Identifies/generates exactly 3 products for a given company.
   * Leverages caching if the products are already present in MongoDB.
   * @param {Object} company Mongoose Company document
   * @returns {Promise<Array>} Array of 3 Mongoose Product documents
   */
  async run(company) {
    // 1. Caching check: if exactly 3 products exist for this companyId, return them
    const cachedProducts = await Product.find({ companyId: company._id });
    if (cachedProducts && cachedProducts.length === 3) {
      console.log(`[Cache Hit] 3 Products for company ${company.name.value} retrieved from database.`);
      return cachedProducts;
    }

    // 2. Define prompts matching PROMPTS.md
    const systemPrompt = `You are an expert sales strategist. Based on the company's profile, identify or define exactly 3 products or service lines they offer.
You must return your output strictly in JSON format matching the schema below. Do not include any freeform prose.
The output must contain a "products" array with EXACTLY 3 items. Over-generation or under-generation will fail validation.

Each product field must use the Provenance Envelope:
{
  "value": <data_value>,
  "source": "extractive" | "generated",
  "evidence": "<precise quote or 'generated'>",
  "confidence": <0-100>
}

Products must include:
- "name": Product name.
- "description": Description of the product.
- "keyFeatures": A list of 3-5 key features of the product (value is an array of strings).
- "targetUseCase": A primary use case or scenario where this product is used.
- "idealCustomerSummary": A short description of the type of company/team that benefits most from this product.`;

    const userPrompt = `Company Context:
---
Name: ${company.name.value}
Industry: ${company.industry.value}
Description: ${company.description.value}
Value Proposition: ${company.valueProposition.value}
Target Market: ${company.targetMarketSummary.value}
---

Identify and generate exactly 3 products for this company. Return a JSON object with a single key "products" mapping to an array of exactly 3 product objects.`;

    // 3. Execute LLM call with corrective retry validation
    const validatedData = await validateAndRetry(
      ProductListZodSchema,
      (sys, usr, step) => llmService.generateJSON(sys, usr, step),
      systemPrompt,
      userPrompt,
      'products'
    );

    // 4. Save to Database
    const savedProducts = [];
    for (const p of validatedData.products) {
      const product = new Product({
        companyId: company._id,
        name: p.name,
        description: p.description,
        keyFeatures: p.keyFeatures,
        targetUseCase: p.targetUseCase,
        idealCustomerSummary: p.idealCustomerSummary
      });
      await product.save();
      savedProducts.push(product);
    }

    console.log(`[Step 2] Generated and saved 3 products for: ${company.name.value}`);
    return savedProducts;
  }
}

module.exports = new ProductService();
