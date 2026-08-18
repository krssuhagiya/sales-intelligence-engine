const Company = require('../models/Company');
const llmService = require('./llmService');
const scraperService = require('./scraperService');
const { CompanyZodSchema, validateAndRetry } = require('./validationHelper');

class CompanyResearchService {
  /**
   * Researches a company based on its website URL.
   * Leverages caching if the website has already been scraped and analyzed.
   * @param {string} url The company website URL
   * @returns {Promise<Object>} Mongoose Company document
   */
  async run(url) {
    // 1. Caching check: if the company already exists, return it
    const cachedCompany = await Company.findOne({ website: url });
    if (cachedCompany) {
      console.log(`[Cache Hit] Company research for ${url} retrieved from database.`);
      return cachedCompany;
    }

    // 2. Scrape the website text
    const scrapedText = await scraperService.scrape(url);

    // 3. Define prompts matching PROMPTS.md
    const systemPrompt = `You are an expert sales intelligence AI. Your task is to analyze scraped website text and extract or infer company details.
You must return your output strictly in JSON format. Do not include any introductory or concluding text.

Every field in the output must use the following Provenance Envelope:
{
  "value": <data_value>,
  "source": "extractive" | "generated",
  "evidence": "<precise quote from the scraped text, or 'generated' if inferred>",
  "confidence": <integer 0-100 based on certainty>
}

Guidelines for fields:
- "name": The official company name. (Prefer extractive)
- "industry": The primary industry vertical or category (e.g., Cybersecurity, Fintech, HR Tech).
- "description": A concise, clear summary of what the company does (1-2 sentences).
- "valueProposition": The core value proposition of the company. What problem do they solve, and for whom?
- "targetMarketSummary": A high-level summary of who their customers are (e.g., enterprise IT, SMB retail, healthcare providers).

If a field is extracted directly from the text, mark source as "extractive" and provide the exact quote in "evidence".
If a field is inferred, mark source as "generated" and set evidence to "generated".`;

    const userPrompt = `Scraped Website Text:
---
${scrapedText}
---

Analyze the text above and output the company details in the specified JSON schema.`;

    // 4. Execute LLM call with corrective retry validation
    const validatedData = await validateAndRetry(
      CompanyZodSchema,
      (sys, usr, step) => llmService.generateJSON(sys, usr, step),
      systemPrompt,
      userPrompt,
      'company'
    );

    // 5. Persist to Database
    const company = new Company({
      website: url,
      name: validatedData.name,
      industry: validatedData.industry,
      description: validatedData.description,
      valueProposition: validatedData.valueProposition,
      targetMarketSummary: validatedData.targetMarketSummary
    });

    await company.save();
    console.log(`[Step 1] Researched and saved company: ${validatedData.name.value}`);
    return company;
  }
}

module.exports = new CompanyResearchService();
