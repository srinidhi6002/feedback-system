require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
app.use(express.json());
app.use(cors());

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/feedback', require('./routes/feedbackRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));

app.use(express.static('public'));

// 404 Handler
app.use((req, res) => {
    res.status(404).json({ error: 'Route not found' });
});

// Global Error Handler
app.use((err, req, res, next) => {
    console.error('Server Error:', err);
    
    // Handle JSON parsing errors specifically
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
        return res.status(400).json({ error: 'Invalid JSON in request body' });
    }

    // Handle 405 Method Not Allowed (rarely thrown by Express itself, but good to have)
    if (err.status === 405) {
        return res.status(405).json({ error: 'Method Not Allowed' });
    }

    res.status(err.status || 500).json({ 
        error: err.message || 'Internal Server Error'
    });
});


const PORT = process.env.PORT || 3001;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/smart-feedback';

mongoose.connect(MONGODB_URI).then(async () => {
    console.log('Connected to MongoDB');
    
    // Admin Seeding logic
    const User = require('./models/User');
    const bcrypt = require('bcryptjs');
    const adminEmail = 'admin@email.com';
    const adminPassword = 'admin@123';
    
    const adminExists = await User.findOne({ email: adminEmail });
    if (!adminExists) {
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(adminPassword, salt);
        const admin = new User({
            name: 'System Admin',
            email: adminEmail,
            password: hashedPassword,
            role: 'admin',
            isApproved: true
        });
        await admin.save();
        console.log('Admin user seeded successfully');
    } else if (adminExists.role !== 'admin') {
        adminExists.role = 'admin';
        adminExists.isApproved = true;
        await adminExists.save();
        console.log('Existing admin user role updated to admin');
    }


    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
}).catch(err => {
    console.error('MongoDB connection error:', err);
});


