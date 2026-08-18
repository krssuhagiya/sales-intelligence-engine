const mongoose = require('mongoose');
const { createProvenanceSchema } = require('./utils');

const ProductSchema = new mongoose.Schema({
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  name: createProvenanceSchema(String),
  description: createProvenanceSchema(String),
  keyFeatures: createProvenanceSchema([String]), // wraps the entire array
  targetUseCase: createProvenanceSchema(String),
  idealCustomerSummary: createProvenanceSchema(String)
}, { timestamps: true });

module.exports = mongoose.model('Product', ProductSchema);
