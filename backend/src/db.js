require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { User, Admin } = require('./models');

const connectToDatabase = async () => {
	const mongoUri = process.env.MONGO_URI;
	if (!mongoUri) {
		throw new Error('MONGO_URI is not set in environment');
	}

	mongoose.set('strictQuery', true);

	await mongoose.connect(mongoUri, {
		// Use default mongoose options; customize here if needed
	});

	return mongoose.connection;
};

const ensureAdminUser = async () => {
	const adminEmail = process.env.ADMIN_EMAIL;
	const adminPassword = process.env.ADMIN_PASSWORD;
	const adminName = process.env.ADMIN_NAME || 'Admin';
	if (!adminEmail || !adminPassword) return; // skip if not configured
	const existing = await Admin.findOne({ email: adminEmail });
	if (existing) {
		console.log('Admin already exists:', adminEmail);
		return;
	}
	const passwordHash = await bcrypt.hash(adminPassword, 10);
	await Admin.create({ email: adminEmail, passwordHash, name: adminName });
	console.log('Seeded default admin:', adminEmail);
};

module.exports = { connectToDatabase, ensureAdminUser };
