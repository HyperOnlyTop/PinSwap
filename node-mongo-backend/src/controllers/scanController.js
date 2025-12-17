const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const ImageHash = require('../models/imageHashModel');

exports.scanImage = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    const filePath = req.file.path;

    // Generate SHA256 hash of the image file
    const fileBuffer = fs.readFileSync(filePath);
    const imageHash = crypto.createHash('sha256').update(fileBuffer).digest('hex');

    const userId = req.user?._id || req.userId;

    // Check if THIS USER has already uploaded THIS image (hash)
    const existingHash = await ImageHash.findOne({ hash: imageHash, userId });
    if (existingHash) {
      // Remove uploaded file
      try { fs.unlinkSync(filePath); } catch (e) {}
      return res.status(400).json({ error: 'Ảnh này bạn đã từng sử dụng rồi', used: true });
    }

    // Determine project root (workspace) so we can find the top-level `scripts/` and `runs/` folders.
    const candidateRoots = [
      path.resolve(__dirname, '../../'), // backend folder
      path.resolve(__dirname, '../../..'), // one level up
      path.resolve(__dirname, '../../../'), // workspace root when opened from subfolder
      process.cwd(),
    ];

    let projectRoot = candidateRoots.find((p) => p && fs.existsSync(p));
    if (!projectRoot) projectRoot = path.resolve(__dirname, '../../');

    // Prefer script location in workspace root `scripts/detect_and_ocr.py`, fall back to backend/scripts
    let scriptPath = path.join(projectRoot, 'scripts', 'detect_and_ocr.py');
    if (!fs.existsSync(scriptPath)) {
      const alt = path.join(path.resolve(__dirname, '../../'), 'scripts', 'detect_and_ocr.py');
      if (fs.existsSync(alt)) scriptPath = alt;
    }

    const modelPath = path.join(projectRoot, 'runs', 'detect', 'train', 'weights', 'best.pt');

    if (!fs.existsSync(scriptPath)) {
      console.error('scanImage: python script not found at', scriptPath);
      return res.status(500).json({ error: `Python script not found: ${scriptPath}` });
    }
    if (!fs.existsSync(modelPath)) {
      console.error('scanImage: model not found at', modelPath);
      return res.status(500).json({ error: `Model file not found: ${modelPath}` });
    }

    const args = [scriptPath, modelPath, filePath, '0.25', 'ocr'];
    const py = spawn(process.env.PYTHON || 'python', args, { cwd: projectRoot });

    let stdout = '';
    let stderr = '';
    py.stdout.on('data', (d) => stdout += d.toString());
    py.stderr.on('data', (d) => stderr += d.toString());

    py.on('close', async (code) => {
      // optional: remove uploaded file
      // try { fs.unlinkSync(filePath); } catch(e){}

      if (code !== 0) {
        console.error('scanImage: python stderr:', stderr);
        return res.status(500).json({ error: stderr || `python exit ${code}` });
      }
      try {
        let result = null;
        try {
          result = JSON.parse(stdout || '{}');
        } catch (parseErr) {
          // Try to recover JSON if python printed logs before/after JSON
          const firstBrace = (stdout || '').indexOf('{');
          const lastBrace = (stdout || '').lastIndexOf('}');
          if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
            const sub = stdout.slice(firstBrace, lastBrace + 1);
            try {
              result = JSON.parse(sub);
            } catch (subErr) {
              result = null;
            }
          }
        }

        if (!result) throw new Error('Could not parse JSON output from python');

        // map crop file paths to URLs served by this backend. Python writes crops to a folder (e.g. tmp_crops)
        // ensure uploads/tmp_crops exists inside backend uploads
        const uploadsTmp = path.join(__dirname, '../../uploads/tmp_crops');
        if (!fs.existsSync(uploadsTmp)) fs.mkdirSync(uploadsTmp, { recursive: true });

        if (result && Array.isArray(result.detections)) {
          result.crops = result.crops || [];
          result.detections = result.detections.map((d, i) => {
            const out = Object.assign({}, d);
            if (out.crop) {
              const cropPath = path.isAbsolute(out.crop) ? out.crop : path.join(projectRoot, out.crop);
              if (fs.existsSync(cropPath)) {
                const basename = path.basename(cropPath);
                const dest = path.join(uploadsTmp, basename);
                try { fs.copyFileSync(cropPath, dest); } catch (e) { /* ignore */ }
                const url = `${req.protocol}://${req.get('host')}/uploads/tmp_crops/${basename}`;
                out.crop_url = url;
                result.crops[i] = url;
              } else {
                out.crop_url = null;
              }
            }
            return out;
          });
        }

        // Save image hash to database for duplicate detection
        try {
          await ImageHash.create({
            hash: imageHash,
            userId: userId || null,
            fileName: req.file.originalname,
            detections: result.detections || [],
          });
        } catch (hashErr) {
          console.error('Error saving image hash:', hashErr);
          // Don't fail the request if hash saving fails, just log it
        }

        return res.json(result);
      } catch (e) {
        console.error('scanImage: JSON parse error, stdout=', stdout, 'stderr=', stderr);
        return res.status(500).json({ error: 'Invalid JSON from python', raw: stdout, stderr, err: e.message });
      }
    });
  } catch (err) {
    console.error('scanImage error', err);
    return res.status(500).json({ error: 'Server error' });
  }
};

/**
 * Get user's image scan history
 */
exports.getImageHistory = async (req, res) => {
  try {
    const userId = req.user?._id || req.userId;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const history = await ImageHash.find({ userId })
      .sort({ createdAt: -1 })
      .select('hash fileName detections createdAt');

    return res.json({
      success: true,
      data: history,
      total: history.length,
    });
  } catch (err) {
    console.error('getImageHistory error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
};

/**
 * Get user's image scan statistics
 */
exports.getImageStats = async (req, res) => {
  try {
    const userId = req.user?._id || req.userId;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    // Get all images for this user
    const allImages = await ImageHash.find({ userId }).sort({ createdAt: -1 });
    
    // Count total and duplicates
    const totalImages = allImages.length;
    const uniqueImages = new Set(allImages.map(img => img.hash)).size;
    const duplicateCount = totalImages - uniqueImages;
    const duplicateRate = totalImages > 0 ? (duplicateCount / totalImages * 100).toFixed(1) : 0;

    // Prepare image history
    const imageHistory = allImages.map(img => ({
      createdAt: img.createdAt,
      isDuplicate: false, // Mark current as not duplicate (it's already in DB)
      hash: img.hash,
      fileName: img.fileName
    }));

    return res.json({
      success: true,
      totalImages,
      uniqueImages,
      duplicateCount,
      duplicateRate: parseFloat(duplicateRate),
      imageHistory
    });
  } catch (err) {
    console.error('getImageStats error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
};
