require('dotenv').config();
const mongoose = require('mongoose');
const { Product } = require('./src/models');

async function seedProducts() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected to MongoDB');

        // Clear ALL existing products – start with empty catalog
        await Product.deleteMany({});
        console.log('Cleared existing products. Database now has 0 products.');

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await mongoose.disconnect();
        console.log('Disconnected from MongoDB');
    }
}

seedProducts();