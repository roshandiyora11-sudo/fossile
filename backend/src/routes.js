const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { Product, User, Admin, Category, Order, SupportTicket } = require('./models');

const router = express.Router();

// Configure upload storage for product images
const uploadsDir = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '';
    const base = path.basename(file.originalname, ext).replace(/\s+/g, '-').toLowerCase();
    cb(null, `${Date.now()}-${base}${ext}`);
  }
});

const upload = multer({ storage });

router.get('/health', (req, res) => {
	res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

const signToken = (user) => {
    return jwt.sign({ sub: user._id, email: user.email, isAdmin: !!user.isAdmin }, process.env.JWT_SECRET || 'dev_secret', { expiresIn: '7d' });
};

const toUserResponse = (user, isAdmin = false) => {
    return { _id: user._id, email: user.email, name: user.name, isAdmin: !!isAdmin };
};

// Middleware to verify JWT token
const verifyToken = (req, res, next) => {
    const token = req.headers.authorization?.replace('Bearer ', '') || req.headers.authorization;
    if (!token) return res.status(401).json({ message: 'No token provided' });
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev_secret');
        req.userId = decoded.sub;
        req.userEmail = decoded.email;
        req.isAdmin = !!decoded.isAdmin;
        next();
    } catch (error) {
        return res.status(401).json({ message: 'Invalid token' });
    }
};

// Auth: register
router.post('/auth/register', async (req, res, next) => {
	try {
		const { email, password, name, isAdmin } = req.body;
		if (!email || !password) return res.status(400).json({ message: 'email and password are required' });
		const existing = await User.findOne({ email });
		if (existing) return res.status(409).json({ message: 'Email already in use' });
		const passwordHash = await bcrypt.hash(password, 10);
		// By default, users are not admins unless explicitly requested via UI checkbox
        const user = await User.create({ email, passwordHash, name, isAdmin: !!isAdmin });
		const token = signToken(user);
		res.status(201).json({ token, user: toUserResponse(user) });
	} catch (err) {
		next(err);
	}
});

// Check if current user is blocked (only customers can be blocked; admins use Admin collection)
router.get('/auth/check-status', verifyToken, async (req, res, next) => {
    try {
        if (req.isAdmin) {
            const admin = await Admin.findById(req.userId).select('email').lean();
            return res.json({ isBlocked: false, email: admin?.email });
        }
        const user = await User.findById(req.userId).select('isBlocked email').lean();
        if (!user) return res.status(404).json({ message: 'User not found' });
        res.json({ isBlocked: !!user.isBlocked, email: user.email });
    } catch (error) {
        next(error);
    }
});

// Auth: login — check Admin collection first, then User (customers only). Admins are never "customers".
router.post('/auth/login', async (req, res, next) => {
	try {
		const { email, password } = req.body;
		if (!email || !password) return res.status(400).json({ message: 'email and password are required' });

		// 1) Try admin first — admins are stored separately from customers
		const admin = await Admin.findOne({ email: email.toLowerCase().trim() });
		if (admin) {
			const ok = await bcrypt.compare(password, admin.passwordHash);
			if (!ok) return res.status(401).json({ message: 'Invalid credentials' });
			const token = signToken({ ...admin.toObject(), isAdmin: true });
			return res.json({ token, user: toUserResponse(admin, true) });
		}

		// 2) Otherwise treat as customer (User collection) — legacy admins may still have isAdmin: true here
		const user = await User.findOne({ email: email.toLowerCase().trim() });
		if (!user) return res.status(401).json({ message: 'Invalid credentials' });
		if (user.isBlocked) return res.status(403).json({ message: 'Your account has been blocked by admin.' });
		const ok = await bcrypt.compare(password, user.passwordHash);
		if (!ok) return res.status(401).json({ message: 'Invalid credentials' });
		const isAdmin = !!user.isAdmin;
		const token = signToken({ ...user.toObject(), isAdmin });
		res.json({ token, user: toUserResponse(user, isAdmin) });
	} catch (err) {
		next(err);
	}
});

// Admin management — admins stored in separate Admin collection (not as customers)
router.get('/admins', async (req, res, next) => {
    try {
        const [fromAdmin, fromUser] = await Promise.all([
            Admin.find({}).select('_id email name createdAt').sort({ createdAt: -1 }).lean(),
            User.find({ isAdmin: true }).select('_id email name createdAt').sort({ createdAt: -1 }).lean()
        ]);
        const combined = [...fromAdmin, ...fromUser].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        res.json(combined);
    } catch (error) {
        next(error);
    }
});

router.post('/admins', async (req, res, next) => {
    try {
        const { email, name, password } = req.body;
        if (!email) return res.status(400).json({ message: 'email is required' });
        const normalizedEmail = email.toLowerCase().trim();
        let existingAdmin = await Admin.findOne({ email: normalizedEmail });
        if (existingAdmin) {
            if (name !== undefined) existingAdmin.name = name;
            if (password) existingAdmin.passwordHash = await bcrypt.hash(password, 10);
            await existingAdmin.save();
            return res.status(200).json(toUserResponse(existingAdmin, true));
        }
        const passwordHash = password ? await bcrypt.hash(password, 10) : await bcrypt.hash(Math.random().toString(36).slice(2, 10), 10);
        const admin = await Admin.create({ email: normalizedEmail, name: name || '', passwordHash });
        const userWithSameEmail = await User.findOne({ email: normalizedEmail });
        if (userWithSameEmail) {
            userWithSameEmail.isAdmin = false;
            await userWithSameEmail.save();
        }
        res.status(201).json(toUserResponse(admin, true));
    } catch (error) {
        next(error);
    }
});

router.put('/admins/:id', async (req, res, next) => {
    try {
        const { email, name, password } = req.body;
        const updates = {};
        if (email) updates.email = email.toLowerCase().trim();
        if (name !== undefined) updates.name = name;
        if (password) updates.passwordHash = await bcrypt.hash(password, 10);
        let updated = await Admin.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true }).lean();
        if (updated) return res.json(toUserResponse(updated, true));
        updated = await User.findOneAndUpdate(
            { _id: req.params.id, isAdmin: true },
            updates,
            { new: true, runValidators: true }
        ).lean();
        if (!updated) return res.status(404).json({ message: 'Admin not found' });
        res.json(toUserResponse(updated, true));
    } catch (error) {
        next(error);
    }
});

router.delete('/admins/:id', async (req, res, next) => {
    try {
        const deletedFromAdmin = await Admin.findByIdAndDelete(req.params.id).lean();
        if (deletedFromAdmin) return res.json({ success: true });
        const user = await User.findById(req.params.id);
        if (user && user.isAdmin) {
            user.isAdmin = false;
            await user.save();
            return res.json({ success: true });
        }
        return res.status(404).json({ message: 'Admin not found' });
    } catch (error) {
        next(error);
    }
});

// Customers (non-admin users)
router.get('/customers', async (req, res, next) => {
    try {
        const customers = await User.find({ isAdmin: { $ne: true } })
            .select('_id email name createdAt isBlocked')
            .sort({ createdAt: -1 })
            .lean();
        res.json(customers);
    } catch (error) {
        next(error);
    }
});

// Categories
router.get('/categories', async (req, res, next) => {
    try {
        const existing = await Category.find({}).sort({ name: 1 }).lean();
        if (existing.length === 0) {
            const defaults = [
              'View All',
              'Gold Tone Watches',
              'Bracelet Watches',
              'Leather Watches',
              'Watch Rings',
              'Rose Gold Watches',
              'Automatic Watches',
              'Watch Straps',
              'Stainless Steel Watches',
              'Silicone Watches',
              'Classic Watches'
            ];
            const inserted = await Category.insertMany(defaults.map((name) => ({ name })));
            return res.json(inserted.map((c) => ({ _id: c._id, name: c.name })));
        }
        res.json(existing.map((c) => ({ _id: c._id, name: c.name })));
    } catch (error) {
        next(error);
    }
});

// Reset categories to required defaults
router.post('/categories/reset', async (req, res, next) => {
    try {
        await Category.deleteMany({});
        const defaults = [
          'View All',
          'Gold Tone Watches',
          'Bracelet Watches',
          'Leather Watches',
          'Watch Rings',
          'Rose Gold Watches',
          'Automatic Watches',
          'Watch Straps',
          'Stainless Steel Watches',
          'Silicone Watches',
          'Classic Watches'
        ];
        const inserted = await Category.insertMany(defaults.map((name) => ({ name })));
        res.status(201).json(inserted.map((c) => ({ _id: c._id, name: c.name })));
    } catch (error) {
        next(error);
    }
});

// Create category
router.post('/categories', async (req, res, next) => {
    try {
        const { name } = req.body;
        if (!name || !String(name).trim()) return res.status(400).json({ message: 'name is required' });
        const existing = await Category.findOne({ name: String(name).trim() }).lean();
        if (existing) return res.status(409).json({ message: 'Category already exists' });
        const created = await Category.create({ name: String(name).trim() });
        res.status(201).json({ _id: created._id, name: created.name });
    } catch (error) {
        next(error);
    }
});

// Update category name
router.put('/categories/:id', async (req, res, next) => {
    try {
        const { name } = req.body;
        if (!name || !String(name).trim()) return res.status(400).json({ message: 'name is required' });
        const updated = await Category.findByIdAndUpdate(
            req.params.id,
            { name: String(name).trim() },
            { new: true, runValidators: true }
        ).lean();
        if (!updated) return res.status(404).json({ message: 'Category not found' });
        res.json({ _id: updated._id, name: updated.name });
    } catch (error) {
        next(error);
    }
});

// Delete category
router.delete('/categories/:id', async (req, res, next) => {
    try {
        // First, find the category to get its name
        const category = await Category.findById(req.params.id).lean();
        if (!category) return res.status(404).json({ message: 'Category not found' });
        
        // Delete all products with this category name
        const deleteResult = await Product.deleteMany({ category: category.name });
        
        // Then delete the category
        await Category.findByIdAndDelete(req.params.id);
        
        res.json({ 
            success: true, 
            deletedProductsCount: deleteResult.deletedCount,
            categoryName: category.name
        });
    } catch (error) {
        next(error);
    }
});

// Orders
router.post('/orders', async (req, res, next) => {
    try {
        const { items, total, userEmail, userName } = req.body;
        if (!items || !Array.isArray(items) || items.length === 0) {
            return res.status(400).json({ message: 'items are required' });
        }
        const created = await Order.create({ items, total, userEmail, userName });
        res.status(201).json(created);
    } catch (error) {
        next(error);
    }
});

router.get('/orders', async (req, res, next) => {
    try {
        const { userEmail } = req.query;
        const query = userEmail ? { userEmail } : {};
        const orders = await Order.find(query).sort({ createdAt: -1 }).lean();
        res.json(orders);
    } catch (error) {
        next(error);
    }
});

router.put('/orders/:id', async (req, res, next) => {
    try {
        const { status, itemIndex } = req.body;
        const allowed = ['pending', 'accepted', 'cancelled'];
        if (status && !allowed.includes(status)) {
            return res.status(400).json({ message: 'Invalid status. Allowed: pending, accepted, cancelled' });
        }
        let updated;
        if (itemIndex !== undefined && itemIndex !== null) {
            // Update specific item status
            const order = await Order.findById(req.params.id);
            if (!order) return res.status(404).json({ message: 'Order not found' });
            if (order.items[itemIndex]) {
                order.items[itemIndex].status = status;
                await order.save();
                updated = await Order.findById(req.params.id).lean();
            } else {
                return res.status(404).json({ message: 'Item not found' });
            }
        } else {
            // Update order status and all item statuses
            const order = await Order.findById(req.params.id);
            if (!order) return res.status(404).json({ message: 'Order not found' });
            if (status) {
                order.status = status;
                order.items = order.items.map((item) => ({
                    ...item.toObject?.() || item,
                    status,
                }));
            }
            await order.save();
            updated = await Order.findById(req.params.id).lean();
        }
        if (!updated) return res.status(404).json({ message: 'Order not found' });
        res.json(updated);
    } catch (error) {
        next(error);
    }
});

router.delete('/orders/:id', async (req, res, next) => {
    try {
        const deleted = await Order.findByIdAndDelete(req.params.id).lean();
        if (!deleted) return res.status(404).json({ message: 'Order not found' });
        res.json({ success: true });
    } catch (error) {
        next(error);
    }
});

// Support tickets
router.post('/support', async (req, res, next) => {
    try {
        const { subject, message, userEmail, userName } = req.body;
        if (!message) return res.status(400).json({ message: 'message is required' });
        const ticketData = { message: String(message).trim(), userEmail, userName };
        if (subject) ticketData.subject = String(subject).trim();
        const created = await SupportTicket.create(ticketData);
        res.status(201).json(created);
    } catch (error) {
        next(error);
    }
});

router.get('/support', async (req, res, next) => {
    try {
        const tickets = await SupportTicket.find({}).sort({ createdAt: -1 }).lean();
        res.json(tickets);
    } catch (error) {
        next(error);
    }
});

router.put('/support/:id', async (req, res, next) => {
    try {
        const { status } = req.body;
        const allowed = ['open', 'closed', 'solved'];
        if (status && !allowed.includes(status)) return res.status(400).json({ message: 'invalid status' });
        const updated = await SupportTicket.findByIdAndUpdate(req.params.id, { status }, { new: true, runValidators: true }).lean();
        if (!updated) return res.status(404).json({ message: 'Ticket not found' });
        res.json(updated);
    } catch (error) {
        next(error);
    }
});

router.delete('/support/:id', async (req, res, next) => {
    try {
        const deleted = await SupportTicket.findByIdAndDelete(req.params.id).lean();
        if (!deleted) return res.status(404).json({ message: 'Ticket not found' });
        res.json({ success: true });
    } catch (error) {
        next(error);
    }
});

router.delete('/support', async (req, res, next) => {
    try {
        const result = await SupportTicket.deleteMany({});
        res.json({ success: true, deletedCount: result.deletedCount });
    } catch (error) {
        next(error);
    }
});
router.get('/customers/:id', async (req, res, next) => {
    try {
        const user = await User.findOne({ _id: req.params.id, isAdmin: { $ne: true } })
            .select('_id email name createdAt updatedAt isBlocked')
            .lean();
        if (!user) return res.status(404).json({ message: 'Customer not found' });
        res.json(user);
    } catch (error) {
        next(error);
    }
});

router.post('/customers/:id/block', async (req, res, next) => {
    try {
        const updated = await User.findOneAndUpdate(
            { _id: req.params.id, isAdmin: { $ne: true } },
            { $set: { isBlocked: true } },
            { new: true }
        ).lean();
        if (!updated) return res.status(404).json({ message: 'Customer not found' });
        res.json({ success: true });
    } catch (error) {
        next(error);
    }
});

router.post('/customers/:id/unblock', async (req, res, next) => {
    try {
        const updated = await User.findOneAndUpdate(
            { _id: req.params.id, isAdmin: { $ne: true } },
            { $set: { isBlocked: false } },
            { new: true }
        ).lean();
        if (!updated) return res.status(404).json({ message: 'Customer not found' });
        res.json({ success: true });
    } catch (error) {
        next(error);
    }
});

router.delete('/customers/:id', async (req, res, next) => {
    try {
        const deleted = await User.findOneAndDelete({ _id: req.params.id, isAdmin: { $ne: true } }).lean();
        if (!deleted) return res.status(404).json({ message: 'Customer not found' });
        res.json({ success: true });
    } catch (error) {
        next(error);
    }
});

// Upload single product image
// Returns only the stored filename so frontend doesn't need to deal with URLs
router.post('/upload-image', upload.single('image'), (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'image file is required' });
    }
    const filename = req.file.filename;
    res.status(201).json({ filename });
  } catch (error) {
    next(error);
  }
});

// Products CRUD
router.get('/products', async (req, res, next) => {
	try {
		// Check if request is from admin (has Authorization header)
		const authHeader = req.headers.authorization || req.headers.Authorization;
		// If Authorization header exists and is not empty, it's an admin request
		const isAdminRequest = authHeader && String(authHeader).trim().length > 0;
		
		console.log(`[GET /products] Auth header present: ${!!authHeader}, isAdminRequest: ${isAdminRequest}`);
		if (authHeader) {
			console.log(`[GET /products] Auth header value: ${String(authHeader).substring(0, 20)}...`);
		}
		
		// IMPORTANT: Admin sees ALL products (including deactivated with isActive: false)
		// Client sees only active products (isActive !== false, meaning true, undefined, or null)
		let products;
		if (isAdminRequest) {
			// Admin: Return ALL products without ANY filter - this includes deactivated products
			// Use empty query {} to get everything, no matter what isActive value is
			// DO NOT filter by isActive for admin requests
			products = await Product.find({}).sort({ createdAt: -1 }).lean();
			
			// Verify we got all products including deactivated
			const deactivatedCount = products.filter(p => p.isActive === false).length;
			const activeCount = products.filter(p => p.isActive !== false).length;
			
			console.log(`[GET /products] ✓ ADMIN REQUEST: Returning ${products.length} total products`);
			console.log(`[GET /products]   - Active: ${activeCount}`);
			console.log(`[GET /products]   - Deactivated: ${deactivatedCount}`);
			
			// Double-check: Make sure we're not filtering
			if (products.length === 0) {
				const totalInDb = await Product.countDocuments({});
				console.log(`[GET /products] WARNING: No products returned, but ${totalInDb} exist in database`);
			}
		} else {
			// Client: Return only active products (exclude isActive: false)
			products = await Product.find({ isActive: { $ne: false } }).sort({ createdAt: -1 }).lean();
			console.log(`[GET /products] CLIENT REQUEST: Returning ${products.length} products (only active)`);
		}
		
		res.json(products);
	} catch (error) {
		console.error('[GET /products] Error:', error);
		next(error);
	}
});

router.get('/products/:id', async (req, res, next) => {
	try {
		const authHeader = req.headers.authorization;
		const isAdmin = authHeader && authHeader.startsWith('Bearer ');
		// Admin can see ANY product (including deactivated), clients only see active products
		const query = isAdmin ? { _id: req.params.id } : { _id: req.params.id, isActive: { $ne: false } };
		const product = await Product.findOne(query).lean();
		if (!product) return res.status(404).json({ message: 'Product not found' });
		res.json(product);
	} catch (error) {
		next(error);
	}
});

router.post('/products', async (req, res, next) => {
	try {
        const { name, price, image, description, category, target } = req.body;
		if (!name || price == null) {
			return res.status(400).json({ message: 'name and price are required' });
		}
        const created = await Product.create({ name, price, image, description, category, target });
		res.status(201).json(created);
	} catch (error) {
		next(error);
	}
});

router.put('/products/:id', async (req, res, next) => {
	try {
        const { name, price, image, description, category, target, isActive } = req.body;
		const updateData = {};
		if (name !== undefined) updateData.name = name;
		if (price !== undefined) updateData.price = price;
		if (image !== undefined) updateData.image = image;
		if (description !== undefined) updateData.description = description;
		if (category !== undefined) updateData.category = category;
		if (target !== undefined) updateData.target = target;
		if (isActive !== undefined) updateData.isActive = isActive;
		const updated = await Product.findByIdAndUpdate(
			req.params.id,
			updateData,
			{ new: true, runValidators: true }
		).lean();
		if (!updated) return res.status(404).json({ message: 'Product not found' });
		res.json(updated);
	} catch (error) {
		next(error);
	}
});

router.put('/products/:id/toggle-active', async (req, res, next) => {
	try {
		const product = await Product.findById(req.params.id).lean();
		if (!product) return res.status(404).json({ message: 'Product not found' });
		// Treat undefined/null as true (active by default)
		const currentStatus = product.isActive !== false;
		const updated = await Product.findByIdAndUpdate(
			req.params.id,
			{ isActive: !currentStatus },
			{ new: true, runValidators: true }
		).lean();
		res.json(updated);
	} catch (error) {
		next(error);
	}
});

router.delete('/products/:id', async (req, res, next) => {
	try {
		const deleted = await Product.findByIdAndDelete(req.params.id).lean();
		if (!deleted) return res.status(404).json({ message: 'Product not found' });
		res.json({ success: true });
	} catch (error) {
		next(error);
	}
});

module.exports = router;
