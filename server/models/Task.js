const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'عنوان المهمة مطلوب'],
    trim: true,
    maxlength: [160, 'عنوان المهمة طويل جداً'],
  },
  entity: {
    type: String,
    required: [true, 'الجهة مطلوبة'],
    trim: true,
  },
  assigneeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'المسؤول عن المهمة مطلوب'],
  },
  assignedById: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  assignedAt: {
    type: String,
    required: [true, 'تاريخ التكليف مطلوب'],
  },
  dueDate: {
    type: String,
    required: [true, 'الموعد النهائي مطلوب'],
  },
  priority: {
    type: String,
    enum: ['normal', 'high', 'urgent'],
    default: 'normal',
  },
  status: {
    type: String,
    enum: ['new', 'inprogress', 'done'],
    default: 'new',
  },
  description: {
    type: String,
    default: '',
    maxlength: [900, 'وصف المهمة طويل جداً'],
  },
  updates: [
    {
      _id: false,
      id: String,
      by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      at: Date,
      status: String,
      note: String,
      link: String,
    },
  ],
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
  completedAt: {
    type: Date,
    default: null,
  },
  selfCreated: {
    type: Boolean,
    default: false,
  },
});

taskSchema.index({ assigneeId: 1, status: 1 });
taskSchema.index({ entity: 1 });
taskSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Task', taskSchema);
