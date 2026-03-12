const express = require('express');
const router = express.Router();
const User = require('../models/User');
const auth = require('../middleware/auth');

// Middleware to check for Admin role
const isAdmin = (req, res, next) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Access denied. Admin only.' });
    }
    next();
};

// Get all teachers (pending approval)
router.get('/pending-teachers', auth, isAdmin, async (req, res) => {
    try {
        // Use $ne: true to catch both 'false' and documents missing the field
        const teachers = await User.find({ 
            role: 'teacher', 
            isApproved: { $ne: true } 
        }).select('-password');
        res.json(teachers);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});


// Approve a teacher
router.put('/approve-teacher/:id', auth, isAdmin, async (req, res) => {
    try {
        const teacher = await User.findByIdAndUpdate(req.params.id, { isApproved: true }, { new: true });
        if (!teacher) return res.status(404).json({ error: 'Teacher not found' });
        res.json({ msg: 'Teacher approved successfully', teacher });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get all approved teachers (for dropdowns)
router.get('/teachers', auth, async (req, res) => {
    try {
        const teachers = await User.find({ role: 'teacher', isApproved: true }).select('name _id');
        res.json(teachers);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Delete a teacher
router.delete('/teacher/:id', auth, isAdmin, async (req, res) => {
    try {
        const teacher = await User.findByIdAndDelete(req.params.id);
        if (!teacher) return res.status(404).json({ error: 'Teacher not found' });
        res.json({ msg: 'Teacher deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});


module.exports = router;
