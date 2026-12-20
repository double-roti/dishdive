const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);


const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());
app.use('/api/collections', require('./routes/collectionRoutes'));
app.use('/api/reviews', require('./routes/reviewRoutes'));

// Ayaan: Auth & RBAC and AI Craving Search
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/ai-search', require('./routes/aiRoutes'));

// test link to prove the backend works
app.get('/api/test', (req, res) => {
    res.json({ message: 'DishDive Backend is working!' });
});

app.use('/api/dishes', require('./routes/dishRoutes'));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server is running on port ${PORT}`));

const mongoose = require('mongoose');

mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('MongoDB connected successfully'))
    .catch(err => console.error('MongoDB connection error:', err));