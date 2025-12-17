const express = require('express');
const router = express.Router();
const formController = require('../controllers/formController');
const { verifyToken, isAdmin } = require('../middlewares/auth');

// Public submit
router.post('/', formController.create);

// Admin list/search
router.get('/', verifyToken, isAdmin, formController.list);

// Admin update/delete
router.patch('/:id', verifyToken, isAdmin, formController.update);
router.delete('/:id', verifyToken, isAdmin, formController.remove);

module.exports = router;
