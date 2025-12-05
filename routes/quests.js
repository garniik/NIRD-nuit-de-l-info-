const express = require('express');
const { dbRun, dbGet, dbAll } = require('../database/db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get all quests with user completion status
router.get('/', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;

        // Get all quests with completion status
        const quests = await dbAll(`
            SELECT
                q.*,
                uq.status as user_status,
                uq.completed_at
            FROM quests q
            LEFT JOIN user_quests uq ON q.id = uq.quest_id AND uq.user_id = ?
            ORDER BY
                CASE q.type
                    WHEN 'daily' THEN 1
                    WHEN 'main' THEN 2
                    WHEN 'community' THEN 3
                END,
                q.created_at DESC
        `, [userId]);

        // Group by type
        const grouped = {
            main: quests.filter(q => q.type === 'main'),
            daily: quests.filter(q => q.type === 'daily'),
            community: quests.filter(q => q.type === 'community')
        };

        res.json(grouped);
    } catch (error) {
        console.error('Get quests error:', error);
        res.status(500).json({ error: 'Erreur lors de la récupération des quêtes' });
    }
});

// Start a quest
router.post('/:questId/start', authenticateToken, async (req, res) => {
    try {
        const { questId } = req.params;
        const userId = req.user.id;

        // Check if quest exists
        const quest = await dbGet('SELECT * FROM quests WHERE id = ?', [questId]);
        if (!quest) {
            return res.status(404).json({ error: 'Quête introuvable' });
        }

        // Check if already started
        const existing = await dbGet(
            'SELECT * FROM user_quests WHERE user_id = ? AND quest_id = ?',
            [userId, questId]
        );

        if (existing) {
            return res.status(400).json({ error: 'Quête déjà démarrée' });
        }

        // Start quest
        await dbRun(
            'INSERT INTO user_quests (user_id, quest_id, status) VALUES (?, ?, ?)',
            [userId, questId, 'active']
        );

        res.json({ message: 'Quête démarrée', quest });
    } catch (error) {
        console.error('Start quest error:', error);
        res.status(500).json({ error: 'Erreur lors du démarrage de la quête' });
    }
});

// Complete a quest
router.post('/:questId/complete', authenticateToken, async (req, res) => {
    try {
        const { questId } = req.params;
        const userId = req.user.id;

        // Get quest details
        const quest = await dbGet('SELECT * FROM quests WHERE id = ?', [questId]);
        if (!quest) {
            return res.status(404).json({ error: 'Quête introuvable' });
        }

        // Check if quest is active
        const userQuest = await dbGet(
            'SELECT * FROM user_quests WHERE user_id = ? AND quest_id = ?',
            [userId, questId]
        );

        if (userQuest && userQuest.status === 'completed') {
            return res.status(400).json({ error: 'Quête déjà complétée' });
        }

        // Update or insert quest completion
        if (userQuest) {
            await dbRun(
                'UPDATE user_quests SET status = ?, completed_at = CURRENT_TIMESTAMP WHERE user_id = ? AND quest_id = ?',
                ['completed', userId, questId]
            );
        } else {
            await dbRun(
                'INSERT INTO user_quests (user_id, quest_id, status, completed_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)',
                [userId, questId, 'completed']
            );
        }

        // Add XP to user
        const currentUser = await dbGet('SELECT xp, level FROM users WHERE id = ?', [userId]);
        const newXp = currentUser.xp + quest.reward_xp;
        const newLevel = Math.floor(newXp / 100) + 1;

        await dbRun(
            'UPDATE users SET xp = ?, level = ? WHERE id = ?',
            [newXp, newLevel, userId]
        );

        // Award badge if applicable
        let badgeEarned = null;
        if (quest.badge_id) {
            const existingBadge = await dbGet(
                'SELECT * FROM user_badges WHERE user_id = ? AND badge_id = ?',
                [userId, quest.badge_id]
            );

            if (!existingBadge) {
                await dbRun(
                    'INSERT INTO user_badges (user_id, badge_id) VALUES (?, ?)',
                    [userId, quest.badge_id]
                );
                badgeEarned = await dbGet('SELECT * FROM badges WHERE id = ?', [quest.badge_id]);
            }
        }

        res.json({
            message: 'Quête complétée !',
            xpGained: quest.reward_xp,
            newXp,
            newLevel,
            levelUp: newLevel > currentUser.level,
            badgeEarned
        });
    } catch (error) {
        console.error('Complete quest error:', error);
        res.status(500).json({ error: 'Erreur lors de la complétion de la quête' });
    }
});

// Get user's completed quests
router.get('/completed', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;

        const completed = await dbAll(`
            SELECT q.*, uq.completed_at
            FROM quests q
            JOIN user_quests uq ON q.id = uq.quest_id
            WHERE uq.user_id = ? AND uq.status = 'completed'
            ORDER BY uq.completed_at DESC
        `, [userId]);

        res.json(completed);
    } catch (error) {
        console.error('Get completed quests error:', error);
        res.status(500).json({ error: 'Erreur lors de la récupération des quêtes complétées' });
    }
});

module.exports = router;
