# LLM Pipeline Prompts & Design Strategy

This document details the system prompts, user prompts, context structures, constraints, and validation schemas for each step in our sales-intelligence pipeline.

---

## Provenance Envelope Design

Every generated or extracted field uses a structured wrapper:
```typescript
interface ProvenanceEnvelope<T> {
  value: T;
  source: 'extractive' | 'generated';
  evidence: string; // Quote/URL from the site, or 'generated' if inferred
  confidence: number; // Scale 0-100
}
```

### Why this design?
- **Auditability**: Sales reps using this tool need to know *why* a pain point or persona was generated. If `source` is `extractive`, they can look at the exact `evidence` quote from the company website to verify the facts.
- **Trustworthiness**: The `confidence` score helps prioritize fields in the UI. Low-confidence fields can be flagged for human review.
- **Integrity**: Standardizing this envelope structure across all models ensures consistent database queries and reusable UI rendering components.

---

## Step 1: Company Research

- **Input**: Scraped text of the website.
- **Context Passed**: The raw scraped text (up to a reasonable token limit, e.g., 20,000 characters).
- **Context Justification**: Scraped text contains the raw facts about the company. We pass it directly because this is the primary source of truth. We do not summarize it first to avoid losing key technical details or product descriptions.

### System Prompt
```text
You are an expert sales intelligence AI. Your task is to analyze scraped website text and extract or infer company details.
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
If a field is inferred, mark source as "generated" and set evidence to "generated".
```

### User Prompt Template
```text
Scraped Website Text:
---
{{scrapedText}}
---

Analyze the text above and output the company details in the specified JSON schema.
```

### Response Schema (Zod)
```typescript
const CompanyResponseSchema = z.object({
  name: ProvenanceSchema(z.string()),
  industry: ProvenanceSchema(z.string()),
  description: ProvenanceSchema(z.string()),
  valueProposition: ProvenanceSchema(z.string()),
  targetMarketSummary: ProvenanceSchema(z.string()),
});
```

---

## Step 2: Product Generation

- **Input**: The researched Company document.
- **Context Passed**: The full Company research details (Name, Industry, Description, Value Proposition, Target Market Summary).
- **Context Justification**: The company object is already a condensed, high-quality summary of the organization. Passing the full object gives the LLM the exact positioning, industry context, and value proposition needed to identify and break down the company's offerings into exactly three distinct products or services.

### System Prompt
```text
You are an expert sales strategist. Based on the company's profile, identify or define exactly 3 products or service lines they offer.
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
- "idealCustomerSummary": A short description of the type of company/team that benefits most from this product.
```

### User Prompt Template
```text
Company Context:
---
Name: {{company.name}}
Industry: {{company.industry}}
Description: {{company.description}}
Value Proposition: {{company.valueProposition}}
Target Market: {{company.targetMarketSummary}}
---

Identify and generate exactly 3 products for this company. Return a JSON object with a single key "products" mapping to an array of exactly 3 product objects.
```

### Response Schema (Zod)
```typescript
const ProductResponseSchema = z.object({
  products: z.array(
    z.object({
      name: ProvenanceSchema(z.string()),
      description: ProvenanceSchema(z.string()),
      keyFeatures: ProvenanceSchema(z.array(z.string())),
      targetUseCase: ProvenanceSchema(z.string()),
      idealCustomerSummary: ProvenanceSchema(z.string()),
    })
  ).length(3) // Constraint: Exactly 3 products
});
```

---

## Step 3: ICP Generation

- **Input**: A single Product record + Company metadata.
- **Context Passed**: Company name and description + the target Product's name, description, key features, and target use case.
- **Context Justification**: Since ICPs are generated *per product*, the LLM needs the product details. We also provide high-level company context (name/description) so the LLM understands the brand and company size. We omit target market summary to prevent the LLM from simply echoing it; we want it to construct specific Ideal Customer Profiles tailored to the product's specific features.

### System Prompt
```text
You are a B2B sales development expert. Based on the parent company and the specific product details, generate exactly 3 Ideal Customer Profiles (ICPs) for this product.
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
- "buyingTriggers": A list of 3-5 business events that trigger a need for this product (e.g., scaling engineering team, audit failures, system migration; value is an array of strings).
```

### User Prompt Template
```text
Company: {{companyName}} ({{companyDescription}})
Product Context:
---
Product Name: {{product.name}}
Description: {{product.description}}
Key Features: {{product.keyFeatures}}
Target Use Case: {{product.targetUseCase}}
---

Generate exactly 3 distinct ICPs that would be ideal buyers for this specific product. Return a JSON object with a single key "icps" mapping to an array of exactly 3 ICP objects.
```

### Response Schema (Zod)
```typescript
const ICPResponseSchema = z.object({
  icps: z.array(
    z.object({
      name: ProvenanceSchema(z.string()),
      industry: ProvenanceSchema(z.string()),
      companySizeRange: ProvenanceSchema(z.string()),
      keyPainPoints: ProvenanceSchema(z.array(z.string())),
      buyingTriggers: ProvenanceSchema(z.array(z.string())),
    })
  ).length(3) // Constraint: Exactly 3 ICPs
});
```

---

## Step 4: Persona Generation

- **Input**: A single ICP record + parent Product details.
- **Context Passed**: Product name and description + the target ICP's name/label, industry, company size range, pain points, and buying triggers.
- **Context Justification**: Personas map to specific decision-makers within the ICP. The LLM must know the ICP's specific pain points and triggers to formulate targeted goals and objections. Product details are included so the objections and channel choices are contextually grounded in what is being sold.

### System Prompt
```text
You are a sales methodology coach. Based on the target ICP and the product being sold, generate exactly 3 buying Personas within that ICP.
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
  }
```

### User Prompt Template
```text
Product: {{productName}} ({{productDescription}})
ICP Context:
---
ICP Name: {{icp.name}}
Industry: {{icp.industry}}
Company Size: {{icp.companySizeRange}}
Pain Points: {{icp.keyPainPoints}}
Buying Triggers: {{icp.buyingTriggers}}
---

Generate exactly 3 distinct decision-maker Personas for this ICP. Return a JSON object with a single key "personas" mapping to an array of exactly 3 persona objects.
```

### Response Schema (Zod)
```typescript
const PreferredChannelSchema = z.object({
  channel: z.enum(['email', 'LinkedIn', 'phone']),
  reason: z.string()
});

const PersonaResponseSchema = z.object({
  personas: z.array(
    z.object({
      name: ProvenanceSchema(z.string()),
      seniorityLevel: ProvenanceSchema(z.string()),
      responsibilities: ProvenanceSchema(z.array(z.string())),
      goals: ProvenanceSchema(z.array(z.string())),
      objections: ProvenanceSchema(z.array(z.string())),
      preferredChannel: ProvenanceSchema(PreferredChannelSchema),
    })
  ).length(3) // Constraint: Exactly 3 Personas
});
```

---

## Over/Under Generation Controls

To enforce the exact tree depth and width:
1. **Strict Array Length Constraints**: The Zod schemas for Product, ICP, and Persona generation explicitly validate that arrays contain *exactly 3 items*. If the model returns 2 or 4 items, validation fails.
2. **Explicit System Directive**: Prompts instruct the LLM that generating anything other than exactly 3 items constitutes a validation failure.
3. **Structured JSON Mode**: Groq/Llama models are called with `response_format: { type: "json_object" }` to ensure they do not return markdown wrappers or conversational intro text, which reduces formatting errors.
4. **Retry Loop with Error Context**: If validation fails, the orchestrator performs a retry, feeding the exact Zod validation error back to the LLM (e.g. `"Expected array of length 3, received length 2"`). This corrective feedback allows the model to self-correct during the retry.
