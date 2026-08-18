const express = require('express');
const router = express.Router();
const PipelineRun = require('../models/PipelineRun');
const Company = require('../models/Company');
const Product = require('../models/Product');
const ICP = require('../models/ICP');
const Persona = require('../models/Persona');
const orchestratorService = require('../services/orchestratorService');

/**
 * POST /api/pipeline/run
 * Initiates a new pipeline run for a target company URL.
 * Returns the runId immediately.
 */
router.post('/run', async (req, res) => {
  try {
    const { companyUrl } = req.body;
    if (!companyUrl) {
      return res.status(400).json({ error: 'companyUrl is required' });
    }

    // Instantiate pipeline tracking record
    const run = new PipelineRun({
      companyUrl,
      status: {
        company: 'pending',
        products: 'pending',
        icps: 'pending',
        personas: 'pending'
      }
    });

    await run.save();

    // Trigger async execution, returning 201 immediately
    orchestratorService.triggerRun(run._id);

    res.status(201).json({ runId: run._id });
  } catch (error) {
    console.error("POST /run error:", error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/pipeline/run/:id
 * Returns current status and errors per step for polling.
 */
router.get('/run/:id', async (req, res) => {
  try {
    const run = await PipelineRun.findById(req.params.id);
    if (!run) {
      return res.status(404).json({ error: 'PipelineRun not found' });
    }
    res.json({
      id: run._id,
      companyUrl: run.companyUrl,
      status: run.status,
      errorMessages: run.errorMessages,
      companyId: run.companyId
    });
  } catch (error) {
    console.error("GET /run/:id error:", error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/pipeline/run/:id/tree
 * Renders the fully resolved hierarchy tree: Company -> Products -> ICPs -> Personas.
 */
router.get('/run/:id/tree', async (req, res) => {
  try {
    const run = await PipelineRun.findById(req.params.id);
    if (!run) {
      return res.status(404).json({ error: 'PipelineRun not found' });
    }

    if (!run.companyId) {
      return res.status(400).json({ error: 'Company research has not been established yet for this run.' });
    }

    // Fetch the company profile
    const company = await Company.findById(run.companyId).lean();
    if (!company) {
      return res.status(404).json({ error: 'Associated company profile not found.' });
    }

    // Fetch products
    const products = await Product.find({ companyId: company._id }).lean();
    const productIds = products.map(p => p._id);

    // Fetch ICPs mapping to those products
    const icps = await ICP.find({ productId: { $in: productIds } }).lean();
    const icpIds = icps.map(i => i._id);

    // Fetch Personas mapping to those ICPs
    const personas = await Persona.find({ icpId: { $in: icpIds } }).lean();

    // Map nested relations in-memory
    const icpsWithPersonas = icps.map(icp => {
      const nestedPersonas = personas.filter(p => p.icpId.toString() === icp._id.toString());
      return {
        ...icp,
        personas: nestedPersonas
      };
    });

    const productsWithIcps = products.map(product => {
      const nestedIcps = icpsWithPersonas.filter(icp => icp.productId.toString() === product._id.toString());
      return {
        ...product,
        icps: nestedIcps
      };
    });

    const hierarchyTree = {
      ...company,
      products: productsWithIcps
    };

    res.json(hierarchyTree);
  } catch (error) {
    console.error("GET /run/:id/tree error:", error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
