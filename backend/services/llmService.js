const Groq = require('groq-sdk');
const mockFixtures = require('./mockFixtures');

class LLMService {
  constructor() {
    this.isMock = process.env.MOCK_LLM === 'true';
    if (!this.isMock) {
      if (!process.env.GROQ_API_KEY) {
        console.warn("GROQ_API_KEY is not set. Falling back to MOCK_LLM mode.");
        this.isMock = true;
      } else {
        this.groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
      }
    }
  }

  /**
   * Generates a structured JSON response by executing prompts on the LLM.
   * If MOCK_LLM is true, it returns high-fidelity mock data corresponding to the step.
   * @param {string} systemPrompt The detailed system prompt setting instructions/schemas
   * @param {string} userPrompt The prompt containing the specific content to process
   * @param {string} stepName 'company' | 'products' | 'icps' | 'personas' (used to fetch mocks)
   * @returns {Promise<Object>} parsed JSON output
   */
  async generateJSON(systemPrompt, userPrompt, stepName) {
    if (this.isMock) {
      // Simulate network latency for mock calls
      await new Promise(resolve => setTimeout(resolve, 800));
      
      if (mockFixtures[stepName]) {
        // Deep copy the mock data to prevent modification references in memory
        return JSON.parse(JSON.stringify(mockFixtures[stepName]));
      }
      throw new Error(`No mock fixture defined for step name: ${stepName}`);
    }

    const model = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';

    // Retry loop with backoff for rate limits or transient errors
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const requestBody = {
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ],
          model,
          temperature: 0.1
        };

        const response = await this.groq.chat.completions.create(requestBody);

        const text = response.choices[0]?.message?.content;
        if (!text) {
          throw new Error("Empty message content returned from LLM");
        }
        
        return this.cleanAndParseJSON(text);
      } catch (error) {
        // Groq sometimes returns the full valid JSON inside failed_generation on 400 errors
        const failedGen = error?.failed_generation 
          || error?.error?.failed_generation 
          || error?.error?.error?.failed_generation;

        if (failedGen) {
          try {
            console.log(`[LLM Recovery] Recovering valid JSON from failed_generation on step "${stepName}"...`);
            return this.cleanAndParseJSON(failedGen);
          } catch (parseErr) {
            // If parsing failedGen fails, continue to retry
          }
        }

        // Handle Rate limits (429 or token exhaustion) with backoff
        const isRateLimit = error?.status === 429 || (error?.message && error.message.includes('rate_limit'));
        if (isRateLimit && attempt < 3) {
          const waitTime = attempt * 2500;
          console.warn(`[LLM RateLimit] Step "${stepName}" hit rate limit. Backing off for ${waitTime}ms (Attempt ${attempt}/3)...`);
          await new Promise(r => setTimeout(r, waitTime));
          continue;
        }

        if (attempt === 3) {
          console.error(`LLM Service Error on step "${stepName}":`, error);
          throw error;
        }

        // Short pause before next attempt
        await new Promise(r => setTimeout(r, 1000));
      }
    }
  }

  /**
   * Robust parser that extracts a JSON object from text, handling markdown fences
   * and leading/trailing thinking blocks from reasoning models.
   */
  cleanAndParseJSON(rawText) {
    // Step 0: Strip <think>...</think> reasoning blocks (Qwen, DeepSeek, etc.)
    // Handle both closed blocks and unclosed blocks (where </think> is missing)
    let text = rawText.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
    // If an unclosed <think> block remains, strip from <think> to end or to first {
    if (/<think>/i.test(text)) {
      const braceIdx = text.indexOf('{');
      if (braceIdx !== -1) {
        text = text.substring(braceIdx);
      } else {
        text = text.replace(/<think>[\s\S]*/gi, '').trim();
      }
    }

    // Step 1: Direct parse (fastest path)
    try {
      return JSON.parse(text);
    } catch (e) {
      // Fall through to heuristics
    }

    // Step 2: Extract from ```json ... ``` markdown fences
    const jsonBlockMatch = text.match(/```json\s*([\s\S]*?)\s*```/i);
    if (jsonBlockMatch) {
      try {
        return JSON.parse(jsonBlockMatch[1].trim());
      } catch (innerErr) {
        // Fall through
      }
    }

    // Step 3: Extract from ``` ... ``` generic fences
    const codeBlockMatch = text.match(/```\s*([\s\S]*?)\s*```/);
    if (codeBlockMatch) {
      try {
        return JSON.parse(codeBlockMatch[1].trim());
      } catch (innerErr) {
        // Fall through
      }
    }

    // Step 4: Find outermost { ... } in remaining text
    const firstBrace = text.indexOf('{');
    const lastBrace = text.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      const candidate = text.substring(firstBrace, lastBrace + 1);
      try {
        return JSON.parse(candidate);
      } catch (innerErr) {
        // Fall through
      }
    }

    throw new Error(`Failed to extract valid JSON. Raw output preview: ${text.substring(0, 300)}...`);
  }
}

module.exports = new LLMService();
