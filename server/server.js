const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);

const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const mongoose = require('mongoose');
const app = express();

app.use(cors());
app.use(express.json());

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Main application routes
app.use('/api/collections', require('./routes/collectionRoutes'));
app.use('/api/reviews', require('./routes/reviewRoutes'));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/ai-search', require('./routes/aiRoutes'));
app.use('/api/dishes', require('./routes/dishRoutes'));

// Restaurant owner, admin and profile routes
app.use('/api/owner', require('./routes/ownerRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/profile', require('./routes/profileRoutes'));
app.use('/api/module-demo', require('./routes/moduleDemoAuthRoutes'));

// Backend test route
app.get('/api/test', (req, res) => {
    res.json({
        message: 'DishDive Backend is working!'
    });
});

const PORT = process.env.PORT || 5000;

mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log('MongoDB connected successfully');

        app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
            // Gives newly added dishes their search tags automatically (needs GEMINI_API_KEY; AUTO_TAG=false turns it off).
            if (require('./services/tagService').startAutoTagging()) console.log('[tags] automatic dish tagging is on');
        });
    })
    .catch(err => {
        console.error('MongoDB connection error:', err);
    });