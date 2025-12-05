const express = require('express');
const { dbRun, dbGet, dbAll } = require('../database/db');
const { authenticateToken, optionalAuth } = require('../middleware/auth');

const router = express.Router();

// Get all resources
router.get('/resources', optionalAuth, async (req, res) => {
    try {
        const category = req.query.category;
        const limit = parseInt(req.query.limit) || 50;
        const offset = parseInt(req.query.offset) || 0;

        let sql = `
            SELECT
                r.*,
                u.username as author_name,
                CASE WHEN rl.user_id IS NOT NULL THEN 1 ELSE 0 END as user_liked
            FROM forge_resources r
            JOIN users u ON r.author_id = u.id
            LEFT JOIN resource_likes rl ON r.id = rl.resource_id AND rl.user_id = ?
        `;

        const params = [req.user?.id || null];

        if (category) {
            sql += ' WHERE r.category = ?';
            params.push(category);
        }

        sql += ' ORDER BY r.created_at DESC LIMIT ? OFFSET ?';
        params.push(limit, offset);

        const resources = await dbAll(sql, params);

        res.json(resources);
    } catch (error) {
        console.error('Get resources error:', error);
        res.status(500).json({ error: 'Erreur lors de la récupération des ressources' });
    }
});

// Create new resource
router.post('/resource', authenticateToken, async (req, res) => {
    try {
        const { title, category, description, file_url } = req.body;
        const userId = req.user.id;

        // Validate input
        if (!title || !category || !description) {
            return res.status(400).json({ error: 'Titre, catégorie et description requis' });
        }

        const validCategories = ['guides', 'outils', 'configurations', 'scripts'];
        if (!validCategories.includes(category)) {
            return res.status(400).json({ error: 'Catégorie invalide' });
        }

        // Create resource
        const result = await dbRun(
            'INSERT INTO forge_resources (title, category, description, author_id, file_url) VALUES (?, ?, ?, ?, ?)',
            [title, category, description, userId, file_url || null]
        );

        // Award XP for contribution
        await dbRun('UPDATE users SET xp = xp + 50 WHERE id = ?', [userId]);

        // Check if user earned Forgeron badge (5 resources)
        const resourceCount = await dbGet(
            'SELECT COUNT(*) as count FROM forge_resources WHERE author_id = ?',
            [userId]
        );

        let badgeEarned = null;
        if (resourceCount.count >= 5) {
            const existingBadge = await dbGet(
                'SELECT * FROM user_badges WHERE user_id = ? AND badge_id = ?',
                [userId, 'forgeron']
            );

            if (!existingBadge) {
                await dbRun(
                    'INSERT INTO user_badges (user_id, badge_id) VALUES (?, ?)',
                    [userId, 'forgeron']
                );
                badgeEarned = await dbGet('SELECT * FROM badges WHERE id = ?', ['forgeron']);
            }
        }

        const resource = await dbGet(`
            SELECT
                r.*,
                u.username as author_name
            FROM forge_resources r
            JOIN users u ON r.author_id = u.id
            WHERE r.id = ?
        `, [result.id]);

        res.status(201).json({
            message: 'Ressource créée',
            resource,
            xpGained: 50,
            badgeEarned
        });
    } catch (error) {
        console.error('Create resource error:', error);
        res.status(500).json({ error: 'Erreur lors de la création de la ressource' });
    }
});

// Like a resource
router.post('/resource/:resourceId/like', authenticateToken, async (req, res) => {
    try {
        const { resourceId } = req.params;
        const userId = req.user.id;

        // Check if resource exists
        const resource = await dbGet('SELECT * FROM forge_resources WHERE id = ?', [resourceId]);
        if (!resource) {
            return res.status(404).json({ error: 'Ressource introuvable' });
        }

        // Check if already liked
        const existing = await dbGet(
            'SELECT * FROM resource_likes WHERE user_id = ? AND resource_id = ?',
            [userId, resourceId]
        );

        if (existing) {
            // Unlike
            await dbRun('DELETE FROM resource_likes WHERE user_id = ? AND resource_id = ?', [userId, resourceId]);
            await dbRun('UPDATE forge_resources SET likes = likes - 1 WHERE id = ?', [resourceId]);
            return res.json({ message: 'Like retiré', liked: false });
        } else {
            // Like
            await dbRun('INSERT INTO resource_likes (user_id, resource_id) VALUES (?, ?)', [userId, resourceId]);
            await dbRun('UPDATE forge_resources SET likes = likes + 1 WHERE id = ?', [resourceId]);

            // Award XP to author
            if (resource.author_id !== userId) {
                await dbRun('UPDATE users SET xp = xp + 5 WHERE id = ?', [resource.author_id]);
            }

            return res.json({ message: 'Ressource likée', liked: true });
        }
    } catch (error) {
        console.error('Like resource error:', error);
        res.status(500).json({ error: 'Erreur lors du like' });
    }
});

// Track resource download
router.post('/resource/:resourceId/download', authenticateToken, async (req, res) => {
    try {
        const { resourceId } = req.params;
        const userId = req.user.id;

        // Check if resource exists
        const resource = await dbGet('SELECT * FROM forge_resources WHERE id = ?', [resourceId]);
        if (!resource) {
            return res.status(404).json({ error: 'Ressource introuvable' });
        }

        // Increment download count
        await dbRun('UPDATE forge_resources SET downloads = downloads + 1 WHERE id = ?', [resourceId]);

        // Award XP for downloading (first time completion of daily quest)
        await dbRun('UPDATE users SET xp = xp + 15 WHERE id = ?', [userId]);

        res.json({
            message: 'Téléchargement enregistré',
            xpGained: 15
        });
    } catch (error) {
        console.error('Download resource error:', error);
        res.status(500).json({ error: 'Erreur lors de l\'enregistrement du téléchargement' });
    }
});

// Get resource by ID
router.get('/resource/:resourceId', async (req, res) => {
    try {
        const { resourceId } = req.params;

        const resource = await dbGet(`
            SELECT
                r.*,
                u.username as author_name,
                u.level as author_level
            FROM forge_resources r
            JOIN users u ON r.author_id = u.id
            WHERE r.id = ?
        `, [resourceId]);

        if (!resource) {
            return res.status(404).json({ error: 'Ressource introuvable' });
        }

        res.json(resource);
    } catch (error) {
        console.error('Get resource error:', error);
        res.status(500).json({ error: 'Erreur lors de la récupération de la ressource' });
    }
});

module.exports = router;
