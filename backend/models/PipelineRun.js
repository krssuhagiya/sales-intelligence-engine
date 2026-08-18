const mongoose = require('mongoose');

const PipelineRunSchema = new mongoose.Schema({
  companyUrl: { type: String, required: true },
  status: {
    company: { type: String, enum: ['pending', 'running', 'done', 'failed'], default: 'pending' },
    products: { type: String, enum: ['pending', 'running', 'done', 'failed'], default: 'pending' },
    icps: { type: String, enum: ['pending', 'running', 'done', 'failed'], default: 'pending' },
    personas: { type: String, enum: ['pending', 'running', 'done', 'failed'], default: 'pending' }
  },
  errorMessages: {
    company: { type: String, default: null },
    products: { type: String, default: null },
    icps: { type: String, default: null },
    personas: { type: String, default: null }
  },
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', default: null }
}, { timestamps: true });

module.exports = mongoose.model('PipelineRun', PipelineRunSchema);
