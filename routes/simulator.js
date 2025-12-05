const express = require('express');
const { dbRun, dbGet } = require('../database/db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Save simulation result
router.post('/calculate', authenticateToken, async (req, res) => {
    try {
        const { computers, age, usage, actions_enabled } = req.body;
        const userId = req.user.id;

        // Validate input
        if (!computers || !age || !usage || !actions_enabled) {
            return res.status(400).json({ error: 'Tous les paramètres sont requis' });
        }

        // Calculate impact
        const costBefore = computers * 200; // 200€/an per machine
        const co2Before = computers * usage * 0.2 * 365; // 0.2kg CO2 per hour
        const wasteBefore = Math.floor(computers * age / 5);

        // Calculate reduction based on enabled actions
        let reductionPercent = 0;
        const actionsMap = {
            'linux': 30,
            'sobriete': 20,
            'reemploi': 25,
            'libre': 15,
            'forge': 10,
            'transition': 15
        };

        actions_enabled.forEach(action => {
            reductionPercent += actionsMap[action] || 0;
        });

        // Cap reduction at 80%
        reductionPercent = Math.min(reductionPercent, 80);

        const costAfter = Math.round(costBefore * (1 - reductionPercent / 100));
        const co2After = Math.round(co2Before * (1 - reductionPercent / 100));
        const wasteAfter = Math.floor(wasteBefore * (1 - (actions_enabled.includes('reemploi') ? 0.5 : 0.2)));

        const savingsMoney = Math.round((costBefore - costAfter) * 5); // 5 years
        const savingsCo2 = Math.round((co2Before - co2After) * 5);
        const savingsDevices = (wasteBefore - wasteAfter) * 5;

        // Save result to database
        await dbRun(`
            INSERT INTO simulator_results
            (user_id, computers, age, usage, actions_enabled, money_saved, co2_saved, devices_saved)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `, [
            userId,
            computers,
            age,
            usage,
            JSON.stringify(actions_enabled),
            savingsMoney,
            savingsCo2,
            savingsDevices
        ]);

        // Award XP for using simulator
        await dbRun('UPDATE users SET xp = xp + 25 WHERE id = ?', [userId]);

        res.json({
            before: {
                cost: costBefore,
                co2: Math.round(co2Before),
                waste: wasteBefore
            },
            after: {
                cost: costAfter,
                co2: co2After,
                waste: wasteAfter
            },
            savings: {
                money: savingsMoney,
                co2: savingsCo2,
                devices: savingsDevices
            },
            reduction: reductionPercent,
            xpGained: 25
        });
    } catch (error) {
        console.error('Calculate simulation error:', error);
        res.status(500).json({ error: 'Erreur lors du calcul de la simulation' });
    }
});

// Get user's simulation history
router.get('/history', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;

        const history = await dbAll(`
            SELECT *
            FROM simulator_results
            WHERE user_id = ?
            ORDER BY created_at DESC
            LIMIT 10
        `, [userId]);

        // Parse JSON actions_enabled
        history.forEach(result => {
            result.actions_enabled = JSON.parse(result.actions_enabled);
        });

        res.json(history);
    } catch (error) {
        console.error('Get simulation history error:', error);
        res.status(500).json({ error: 'Erreur lors de la récupération de l\'historique' });
    }
});

// Get global simulation stats
router.get('/stats', async (req, res) => {
    try {
        const stats = await dbGet(`
            SELECT
                COUNT(*) as total_simulations,
                SUM(money_saved) as total_money_saved,
                SUM(co2_saved) as total_co2_saved,
                SUM(devices_saved) as total_devices_saved,
                AVG(money_saved) as avg_money_saved,
                AVG(co2_saved) as avg_co2_saved
            FROM simulator_results
        `);

        res.json(stats);
    } catch (error) {
        console.error('Get simulation stats error:', error);
        res.status(500).json({ error: 'Erreur lors de la récupération des statistiques' });
    }
});

module.exports = router;
