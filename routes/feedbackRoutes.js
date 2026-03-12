const express = require('express');
const router = express.Router();
const Feedback = require('../models/Feedback');
const auth = require('../middleware/auth');

// Mock AI analysis function
const generateAIAnalysis = (content) => {
    const text = content.toLowerCase();
    if (text.includes("hard") || text.includes("fast") || text.includes("difficult") || text.includes("confusing")) {
        return "🚨 Alert: Student is struggling with pace or difficulty. Suggestion: Provide supplementary materials or hold a brief one-on-one session.";
    } else if (text.includes("good") || text.includes("great") || text.includes("fun") || text.includes("excellent")) {
        return "✨ Positive Sentiment: Student is highly engaged and understanding the material well.";
    } else if (text.includes("boring") || text.includes("dry")) {
        return "⚠️ Engagement Warning: Material might not be resonating. Suggestion: Try adding more interactive elements.";
    }
    return "ℹ️ Neutral Sentiment: Standard feedback recorded.";
};

// Create a new feedback (Protected - Students only)
router.post('/', auth, async (req, res) => {
    try {
        if (req.user.role !== 'student') {
            return res.status(403).json({ error: 'Only students can submit feedback' });
        }

        const { course, content, teacherId, teacherName } = req.body;
        
        if (!teacherId || !teacherName) {
            return res.status(400).json({ error: 'Teacher ID and Name are required' });
        }

        const aiAnalysis = generateAIAnalysis(content);
        
        const feedback = new Feedback({
            studentName: req.user.name, 
            course,
            content,
            teacherId,
            teacherName,
            aiAnalysis
        });
        
        await feedback.save();
        res.status(201).json(feedback);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get feedback (Protected - Teachers only)
router.get('/', auth, async (req, res) => {
    try {
        let feedbacks;
        if (req.user.role === 'teacher') {
            // Teachers only see feedback assigned to them
            feedbacks = await Feedback.find({ teacherId: req.user.id }).sort({ createdAt: -1 });
        } else if (req.user.role === 'admin') {
            // Admins can see everything
            feedbacks = await Feedback.find().sort({ createdAt: -1 });
        } else {
            return res.status(403).json({ error: 'Access denied' });
        }
        res.json(feedbacks);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});


// Update teacher response (Protected - Teachers only)
router.put('/:id/response', auth, async (req, res) => {
    try {
        if (req.user.role !== 'teacher') {
            return res.status(403).json({ error: 'Only teachers can respond' });
        }
        
        const { teacherResponse } = req.body;
        const feedback = await Feedback.findByIdAndUpdate(
            req.params.id,
            { teacherResponse },
            { new: true }
        );
        res.json(feedback);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
