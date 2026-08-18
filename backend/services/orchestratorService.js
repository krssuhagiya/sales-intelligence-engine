const PipelineRun = require('../models/PipelineRun');
const companyResearchService = require('./companyResearchService');
const productService = require('./productService');
const icpService = require('./icpService');
const personaService = require('./personaService');

class OrchestratorService {
  /**
   * Triggers the pipeline run asynchronously in the background.
   * @param {string} runId PipelineRun document ID
   */
  async triggerRun(runId) {
    // Run pipeline asynchronously to free up the request thread immediately
    this.runPipeline(runId).catch(err => {
      console.error(`[Orchestrator] Fatal uncaught error in run ID ${runId}:`, err);
    });
  }

  /**
   * Internal sequencer that executes steps and writes status states.
   * @param {string} runId 
   */
  async runPipeline(runId) {
    const run = await PipelineRun.findById(runId);
    if (!run) {
      console.error(`[Orchestrator] Run ID ${runId} not found in database.`);
      return;
    }

    console.log(`[Orchestrator] Starting run ${runId} for URL: ${run.companyUrl}`);

    let companyDoc;
    let productDocs = [];
    let icpDocs = [];

    // --- STEP 1: Company Research ---
    try {
      run.status.company = 'running';
      await run.save();

      companyDoc = await companyResearchService.run(run.companyUrl);
      
      run.companyId = companyDoc._id;
      run.status.company = 'done';
      await run.save();
    } catch (error) {
      console.error(`[Orchestrator] Step 1 (Company) failed:`, error.message);
      run.status.company = 'failed';
      run.errorMessages.company = error.message;
      await run.save();
      return; // Cannot proceed without foundational company research
    }

    // --- STEP 2: Product Generation ---
    try {
      run.status.products = 'running';
      await run.save();

      productDocs = await productService.run(companyDoc);
      
      run.status.products = 'done';
      await run.save();
    } catch (error) {
      console.error(`[Orchestrator] Step 2 (Products) failed:`, error.message);
      run.status.products = 'failed';
      run.errorMessages.products = error.message;
      await run.save();
      return; // Cannot proceed without products
    }

    // --- STEP 3: ICP Generation (runs once per product = 3 calls) ---
    try {
      run.status.icps = 'running';
      await run.save();

      for (const product of productDocs) {
        const productIcpDocs = await icpService.run(product, companyDoc);
        icpDocs.push(...productIcpDocs);
      }
      
      run.status.icps = 'done';
      await run.save();
    } catch (error) {
      console.error(`[Orchestrator] Step 3 (ICPs) failed:`, error.message);
      run.status.icps = 'failed';
      run.errorMessages.icps = error.message;
      await run.save();
      return; // Cannot proceed without ICPs
    }

    // --- STEP 4: Persona Generation (runs once per ICP = 9 calls) ---
    try {
      run.status.personas = 'running';
      await run.save();

      // Loop through products to retrieve parent product details for context
      for (const product of productDocs) {
        // Filter ICPs corresponding to this product
        const associatedIcps = icpDocs.filter(icp => icp.productId.toString() === product._id.toString());
        for (const icp of associatedIcps) {
          await personaService.run(icp, product);
          // 500ms pacing delay to respect Groq free tier TPM limits
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      }
      
      run.status.personas = 'done';
      await run.save();
    } catch (error) {
      console.error(`[Orchestrator] Step 4 (Personas) failed:`, error.message);
      run.status.personas = 'failed';
      run.errorMessages.personas = error.message;
      await run.save();
      return;
    }

    console.log(`[Orchestrator] Run ID ${runId} successfully completed all steps!`);
  }
}

module.exports = new OrchestratorService();
