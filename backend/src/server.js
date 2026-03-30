const express = require('express');
const path = require('path');
const cors = require('cors');
const morgan = require('morgan');
const helmet = require('helmet');
const compression = require('compression');
require('dotenv').config();

const { connectToDatabase, ensureAdminUser } = require('./db');
const routes = require('./routes');

const app = express();

// Middleware
app.use(helmet());
app.use(cors({
	origin: process.env.FRONTEND_ORIGIN || '*',
	credentials: false,
}));
app.use(express.json({ limit: '10mb' }));
// Serve frontend public and static assets if needed
app.use('/public', express.static('public'));
// Serve uploaded product images
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(compression());
app.use(morgan('dev'));

// Routes
app.use('/api', routes);

// Error handler
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
	const status = err.status || 500;
	res.status(status).json({
		error: {
			message: err.message || 'Internal Server Error',
			status,
		},
	});
});

const PORT = process.env.PORT || 5000;

const start = async () => {
	try {
		await connectToDatabase();
		await ensureAdminUser();
		console.log('Connected to MongoDB');
		app.listen(PORT, () => {
			console.log(`Server listening on http://localhost:${PORT}`);
		});
	} catch (error) {
		console.error('Failed to start server:', error);
		process.exit(1);
	}
};

if (require.main === module) {
	start();
}

module.exports = app;
