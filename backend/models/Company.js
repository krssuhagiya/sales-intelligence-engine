const mongoose = require('mongoose');
const { createProvenanceSchema } = require('./utils');

const CompanySchema = new mongoose.Schema({
  website: { type: String, required: true, unique: true },
  name: createProvenanceSchema(String),
  industry: createProvenanceSchema(String),
  description: createProvenanceSchema(String),
  valueProposition: createProvenanceSchema(String),
  targetMarketSummary: createProvenanceSchema(String)
}, { timestamps: true });

module.exports = mongoose.model('Company', CompanySchema);
