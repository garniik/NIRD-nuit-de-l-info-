const express = require('express');
const { dbRun, dbGet, dbAll } = require('../database/db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get current user profile
router.get('/profile', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;

        // Get user data
        const user = await dbGet(`
            SELECT id, username, email, xp, level, avatar, created_at, last_login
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

        // Get completed quests count
        const questsStats = await dbGet(`
            SELECT
                COUNT(*) as total_completed,
                SUM(CASE WHEN q.type = 'main' THEN 1 ELSE 0 END) as main_completed,
                SUM(CASE WHEN q.type = 'daily' THEN 1 ELSE 0 END) as daily_completed
            FROM user_quests uq
            JOIN quests q ON uq.quest_id = q.id
            WHERE uq.user_id = ? AND uq.status = 'completed'
        `, [userId]);

        // Get impact stats
        const impactStats = await dbGet(`
            SELECT
                SUM(money_saved) as total_money_saved,
                SUM(co2_saved) as total_co2_saved,
                SUM(devices_saved) as total_devices_saved
            FROM simulator_results
            WHERE user_id = ?
        `, [userId]);

        res.json({
            user,
            badges,
            stats: {
                quests: questsStats,
                impact: impactStats || { total_money_saved: 0, total_co2_saved: 0, total_devices_saved: 0 }
            }
        });
    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({ error: 'Erreur lors de la récupération du profil' });
    }
});

// Update user profile
router.patch('/profile', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const { avatar } = req.body;

        // Only allow updating avatar for now
        if (avatar) {
            await dbRun('UPDATE users SET avatar = ? WHERE id = ?', [avatar, userId]);
        }

        const user = await dbGet(`
            SELECT id, username, email, xp, level, avatar, created_at
            FROM users
            WHERE id = ?
        `, [userId]);

        res.json({
            message: 'Profil mis à jour',
            user
        });
    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({ error: 'Erreur lors de la mise à jour du profil' });
    }
});

// Get user's badges
router.get('/badges', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;

        const earnedBadges = await dbAll(`
            SELECT b.*, ub.earned_at
            FROM badges b
            JOIN user_badges ub ON b.id = ub.badge_id
            WHERE ub.user_id = ?
            ORDER BY ub.earned_at DESC
        `, [userId]);

        const allBadges = await dbAll('SELECT * FROM badges');

        // Mark which badges are earned
        const badges = allBadges.map(badge => {
            const earned = earnedBadges.find(eb => eb.id === badge.id);
            return {
                ...badge,
                earned: !!earned,
                earned_at: earned?.earned_at || null
            };
        });

        res.json(badges);
    } catch (error) {
        console.error('Get badges error:', error);
        res.status(500).json({ error: 'Erreur lors de la récupération des badges' });
    }
});

// Get user's activity feed
router.get('/activity', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const limit = parseInt(req.query.limit) || 20;

        // Get recent activity (quests completed, posts, resources)
        const activity = [];

        // Recent quests
        const recentQuests = await dbAll(`
            SELECT q.title, uq.completed_at as created_at, 'quest_complete' as type
            FROM user_quests uq
            JOIN quests q ON uq.quest_id = q.id
            WHERE uq.user_id = ? AND uq.status = 'completed'
            ORDER BY uq.completed_at DESC
            LIMIT ?
        `, [userId, limit]);

        // Recent posts
        const recentPosts = await dbAll(`
            SELECT content as title, created_at, 'post_created' as type
            FROM posts
            WHERE user_id = ?
            ORDER BY created_at DESC
            LIMIT ?
        `, [userId, limit]);

        // Recent resources
        const recentResources = await dbAll(`
            SELECT title, created_at, 'resource_shared' as type
            FROM forge_resources
            WHERE author_id = ?
            ORDER BY created_at DESC
            LIMIT ?
        `, [userId, limit]);

        // Format activities with descriptions
        const formatActivity = (item) => ({
            type: item.type,
            description: item.type === 'quest_complete' ? `Quête "${item.title}" complétée` :
                        item.type === 'post_created' ? `Nouveau post créé` :
                        item.type === 'resource_shared' ? `Ressource "${item.title}" partagée` :
                        item.title,
            created_at: item.created_at
        });

        // Combine and sort
        const allActivities = [
            ...recentQuests.map(formatActivity),
            ...recentPosts.map(formatActivity),
            ...recentResources.map(formatActivity)
        ];

        allActivities.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

        res.json(allActivities.slice(0, limit));
    } catch (error) {
        console.error('Get activity error:', error);
        res.status(500).json({ error: 'Erreur lors de la récupération de l\'activité' });
    }
});

module.exports = router;
