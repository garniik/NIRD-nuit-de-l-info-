const express = require('express');
const { dbRun, dbGet, dbAll } = require('../database/db');
const { authenticateToken, optionalAuth } = require('../middleware/auth');

const router = express.Router();

// Get community feed
router.get('/feed', optionalAuth, async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 20;
        const offset = parseInt(req.query.offset) || 0;

        const posts = await dbAll(`
            SELECT
                p.*,
                u.username,
                u.avatar,
                u.level,
                CASE WHEN pl.user_id IS NOT NULL THEN 1 ELSE 0 END as user_liked
            FROM posts p
            JOIN users u ON p.user_id = u.id
            LEFT JOIN post_likes pl ON p.id = pl.post_id AND pl.user_id = ?
            ORDER BY p.created_at DESC
            LIMIT ? OFFSET ?
        `, [req.user?.id || null, limit, offset]);

        res.json(posts);
    } catch (error) {
        console.error('Get feed error:', error);
        res.status(500).json({ error: 'Erreur lors de la récupération du fil d\'actualités' });
    }
});

// Create new post
router.post('/post', authenticateToken, async (req, res) => {
    try {
        const { content, is_solution } = req.body;
        const userId = req.user.id;

        if (!content || content.trim().length === 0) {
            return res.status(400).json({ error: 'Le contenu ne peut pas être vide' });
        }

        if (content.length > 500) {
            return res.status(400).json({ error: 'Le contenu ne peut pas dépasser 500 caractères' });
        }

        const result = await dbRun(
            'INSERT INTO posts (user_id, content, is_solution) VALUES (?, ?, ?)',
            [userId, content.trim(), is_solution ? 1 : 0]
        );

        // Award XP for posting
        await dbRun('UPDATE users SET xp = xp + 10 WHERE id = ?', [userId]);

        const post = await dbGet(`
            SELECT
                p.*,
                u.username,
                u.avatar,
                u.level
            FROM posts p
            JOIN users u ON p.user_id = u.id
            WHERE p.id = ?
        `, [result.id]);

        res.status(201).json({
            message: 'Publication créée',
            post,
            xpGained: 10
        });
    } catch (error) {
        console.error('Create post error:', error);
        res.status(500).json({ error: 'Erreur lors de la création de la publication' });
    }
});

// Like a post
router.post('/post/:postId/like', authenticateToken, async (req, res) => {
    try {
        const { postId } = req.params;
        const userId = req.user.id;

        // Check if post exists
        const post = await dbGet('SELECT * FROM posts WHERE id = ?', [postId]);
        if (!post) {
            return res.status(404).json({ error: 'Publication introuvable' });
        }

        // Check if already liked
        const existing = await dbGet(
            'SELECT * FROM post_likes WHERE user_id = ? AND post_id = ?',
            [userId, postId]
        );

        if (existing) {
            // Unlike
            await dbRun('DELETE FROM post_likes WHERE user_id = ? AND post_id = ?', [userId, postId]);
            await dbRun('UPDATE posts SET likes = likes - 1 WHERE id = ?', [postId]);
            return res.json({ message: 'Like retiré', liked: false });
        } else {
            // Like
            await dbRun('INSERT INTO post_likes (user_id, post_id) VALUES (?, ?)', [userId, postId]);
            await dbRun('UPDATE posts SET likes = likes + 1 WHERE id = ?', [postId]);

            // Award XP to post author if not self-like
            if (post.user_id !== userId) {
                await dbRun('UPDATE users SET xp = xp + 5 WHERE id = ?', [post.user_id]);
            }

            return res.json({ message: 'Publication likée', liked: true });
        }
    } catch (error) {
        console.error('Like post error:', error);
        res.status(500).json({ error: 'Erreur lors du like' });
    }
});

// Get leaderboard
router.get('/leaderboard', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 10;

        const leaderboard = await dbAll(`
            SELECT
                u.id,
                u.username,
                u.avatar,
                u.level,
                u.xp,
                COUNT(DISTINCT uq.quest_id) as completed_quests,
                COUNT(DISTINCT ub.badge_id) as badges_count
            FROM users u
            LEFT JOIN user_quests uq ON u.id = uq.user_id AND uq.status = 'completed'
            LEFT JOIN user_badges ub ON u.id = ub.user_id
            GROUP BY u.id
            ORDER BY u.xp DESC, u.created_at ASC
            LIMIT ?
        `, [limit]);

        res.json(leaderboard);
    } catch (error) {
        console.error('Get leaderboard error:', error);
        res.status(500).json({ error: 'Erreur lors de la récupération du classement' });
    }
});

// Get user profile
router.get('/user/:userId', async (req, res) => {
    try {
        const { userId } = req.params;

        const user = await dbGet(`
            SELECT
                id,
                username,
                avatar,
                level,
                xp,
                created_at
            FROM users
            WHERE id = ?
        `, [userId]);

        if (!user) {
            return res.status(404).json({ error: 'Utilisateur introuvable' });
        }

        // Get badges
        const badges = await dbAll(`
            SELECT b.*, ub.earned_at
            FROM badges b
            JOIN user_badges ub ON b.id = ub.badge_id
            WHERE ub.user_id = ?
            ORDER BY ub.earned_at DESC
        `, [userId]);

        // Get stats
        const stats = await dbGet(`
            SELECT
                COUNT(DISTINCT uq.quest_id) as completed_quests,
                COUNT(DISTINCT p.id) as posts_count
            FROM users u
            LEFT JOIN user_quests uq ON u.id = uq.user_id AND uq.status = 'completed'
            LEFT JOIN posts p ON u.id = p.user_id
            WHERE u.id = ?
        `, [userId]);

        res.json({
            user,
            badges,
            stats
        });
    } catch (error) {
        console.error('Get user profile error:', error);
        res.status(500).json({ error: 'Erreur lors de la récupération du profil' });
    }
});

module.exports = router;
