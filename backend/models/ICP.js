const mongoose = require('mongoose');
const { createProvenanceSchema } = require('./utils');

const ICPSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  name: createProvenanceSchema(String), // label/name of ICP
  industry: createProvenanceSchema(String),
  companySizeRange: createProvenanceSchema(String),
  keyPainPoints: createProvenanceSchema([String]),
  buyingTriggers: createProvenanceSchema([String])
}, { timestamps: true });

module.exports = mongoose.model('ICP', ICPSchema);
