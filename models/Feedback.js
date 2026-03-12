const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema({
    studentName: { type: String, required: true },
    course: { type: String, required: true },
    content: { type: String, required: true },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    teacherName: { type: String, required: true },
    aiAnalysis: { type: String },
    teacherResponse: { type: String },
    createdAt: { type: Date, default: Date.now }
});


module.exports = mongoose.model('Feedback', feedbackSchema);
