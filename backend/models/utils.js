const mongoose = require('mongoose');

/**
 * Creates a reusable subdocument schema for tracking the provenance (source, evidence, confidence)
 * of AI-extracted or generated fields.
 * @param {*} valueType The mongoose type (e.g., String, [String], Object, etc.)
 * @returns {mongoose.Schema}
 */
function createProvenanceSchema(valueType) {
  return new mongoose.Schema({
    value: { type: valueType, required: true },
    source: { type: String, enum: ['extractive', 'generated'], required: true },
    evidence: { type: String, required: true },
    confidence: { type: Number, required: true, min: 0, max: 100 }
  }, { _id: false });
}

module.exports = { createProvenanceSchema };
