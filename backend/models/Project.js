const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    projectNumber: { type: Number },
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    priority: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },
    status: { type: String, enum: ['Planning', 'In Progress', 'Completed', 'On Hold'], default: 'Planning' },
    startDate: { type: Date, default: null },
    dueDate: { type: Date, default: null },
    progress: { type: Number, min: 0, max: 100, default: 0 },
    isSample: { type: Boolean, default: false },
  },
  { timestamps: true }
);

projectSchema.index({ userId: 1, status: 1 });

module.exports = mongoose.model('Project', projectSchema);
