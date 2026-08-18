const mongoose = require('mongoose');
const { createProvenanceSchema } = require('./utils');

const PreferredChannelSchema = new mongoose.Schema({
  channel: { type: String, enum: ['email', 'LinkedIn', 'phone'], required: true },
  reason: { type: String, required: true }
}, { _id: false });

const PersonaSchema = new mongoose.Schema({
  icpId: { type: mongoose.Schema.Types.ObjectId, ref: 'ICP', required: true },
  name: createProvenanceSchema(String), // role name, e.g. "VP of Sales" (never a real name)
  seniorityLevel: createProvenanceSchema(String),
  responsibilities: createProvenanceSchema([String]),
  goals: createProvenanceSchema([String]),
  objections: createProvenanceSchema([String]),
  preferredChannel: createProvenanceSchema(PreferredChannelSchema)
}, { timestamps: true });

module.exports = mongoose.model('Persona', PersonaSchema);
