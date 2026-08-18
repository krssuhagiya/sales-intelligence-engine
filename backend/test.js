require('dotenv').config();
const mongoose = require('mongoose');
const PipelineRun = require('./models/PipelineRun');
const Company = require('./models/Company');
const Product = require('./models/Product');
const ICP = require('./models/ICP');
const Persona = require('./models/Persona');
const orchestratorService = require('./services/orchestratorService');

async function testPipeline() {
  console.log("Starting backend pipeline validation test...");
  
  // Connect to DB
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/sales_intelligence_test';
  await mongoose.connect(mongoUri);
  console.log(`Connected to Database: ${mongoUri}`);

  // Clear existing test collections to ensure a clean slate
  await Promise.all([
    Company.deleteMany({}),
    Product.deleteMany({}),
    ICP.deleteMany({}),
    Persona.deleteMany({}),
    PipelineRun.deleteMany({})
  ]);
  console.log("Database cleared.");

  // 1. Create a PipelineRun
  const run = new PipelineRun({
    companyUrl: "https://example.com/velotech",
    status: {
      company: 'pending',
      products: 'pending',
      icps: 'pending',
      personas: 'pending'
    }
  });
  await run.save();
  const runId = run._id;
  console.log(`Created PipelineRun with ID: ${runId}`);

  // 2. Trigger Orchestrator
  console.log("Triggering orchestrator run...");
  await orchestratorService.runPipeline(runId); // run synchronously for testing

  // 3. Retrieve final PipelineRun status
  const finalRun = await PipelineRun.findById(runId);
  console.log("\nPipeline Execution Status:");
  console.log(JSON.stringify(finalRun.status, null, 2));

  if (finalRun.errorMessages.company || finalRun.errorMessages.products || finalRun.errorMessages.icps || finalRun.errorMessages.personas) {
    console.error("Pipeline finished with errors:");
    console.error(JSON.stringify(finalRun.errorMessages, null, 2));
  } else {
    console.log("\nPipeline finished successfully!");
    
    // 4. Fetch the full nested tree
    const company = await Company.findById(finalRun.companyId).lean();
    const products = await Product.find({ companyId: company._id }).lean();
    const productIds = products.map(p => p._id);
    const icps = await ICP.find({ productId: { $in: productIds } }).lean();
    const icpIds = icps.map(i => i._id);
    const personas = await Persona.find({ icpId: { $in: icpIds } }).lean();

    console.log("\n--- GENERATED TREE DATA STATS ---");
    console.log(`Company Name: ${company.name.value}`);
    console.log(`Products Generated: ${products.length} (Expected: 3)`);
    console.log(`ICPs Generated: ${icps.length} (Expected: 9)`);
    console.log(`Personas Generated: ${personas.length} (Expected: 27)`);

    // Verify lengths
    if (products.length === 3 && icps.length === 9 && personas.length === 27) {
      console.log("\n🎉 ALL GENERATION CONSTRAINTS MET PERFECTLY! (3 Products -> 9 ICPs -> 27 Personas)");
    } else {
      console.error("\n❌ WARNING: Generation constraints were not met!");
    }
  }

  // Close connection
  await mongoose.connection.close();
  console.log("\nDatabase connection closed.");
  process.exit(0);
}

testPipeline().catch(err => {
  console.error("Test execution failed:", err);
  mongoose.connection.close();
  process.exit(1);
});
