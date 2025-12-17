const FormRequest = require('../models/formRequestModel');

class FormController {
  // POST /api/forms - public submit
  async create(req, res) {
    try {
      const { type, data, contact } = req.body;
      if (!type || !['location','voucher','news'].includes(type)) return res.status(400).json({ message: 'Invalid form type' });
      if (!data || typeof data !== 'object') return res.status(400).json({ message: 'Missing form data' });
      const fr = new FormRequest({ type, data, contact: contact || {} });
      await fr.save();
      return res.status(201).json({ message: 'Form submitted', form: fr.toJSON() });
    } catch (err) {
      console.error('form.create error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // GET /api/forms (admin) - list submissions
  async list(req, res) {
    try {
      const page = Math.max(Number(req.query.page) || 1, 1);
      const limit = Math.min(Number(req.query.limit) || 50, 500);
      const skip = (page - 1) * limit;
      const filter = {};
      if (req.query.type) filter.type = req.query.type;
      const [items, total] = await Promise.all([
        FormRequest.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
        FormRequest.countDocuments(filter)
      ]);
      return res.json({ items, total, page, limit });
    } catch (err) {
      console.error('form.list error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // PATCH /api/forms/:id - admin update (status, contact or data)
  async update(req, res) {
    try {
      const { id } = req.params;
      const updates = req.body || {};
      const fr = await FormRequest.findById(id);
      if (!fr) return res.status(404).json({ message: 'Form not found' });
      if (typeof updates.status !== 'undefined') {
        if (!['pending','reviewed','rejected'].includes(updates.status)) return res.status(400).json({ message: 'Invalid status' });
        fr.status = updates.status;
      }
      if (typeof updates.contact !== 'undefined') fr.contact = updates.contact;
      if (typeof updates.data !== 'undefined') fr.data = updates.data;
      await fr.save();
      return res.json({ message: 'Form updated', form: fr.toJSON() });
    } catch (err) {
      console.error('form.update error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }

  // DELETE /api/forms/:id - admin delete
  async remove(req, res) {
    try {
      const { id } = req.params;
      const fr = await FormRequest.findByIdAndDelete(id);
      if (!fr) return res.status(404).json({ message: 'Form not found' });
      return res.json({ message: 'Form deleted' });
    } catch (err) {
      console.error('form.remove error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  }
}

module.exports = new FormController();
