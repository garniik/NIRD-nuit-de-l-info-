require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { initializeDatabase } = require('./database/db');

// Import routes
const authRoutes = require('./routes/auth');
const questsRoutes = require('./routes/quests');
const communityRoutes = require('./routes/community');
const forgeRoutes = require('./routes/forge');
const simulatorRoutes = require('./routes/simulator');
const userRoutes = require('./routes/user');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/quests', questsRoutes);
app.use('/api/community', communityRoutes);
app.use('/api/forge', forgeRoutes);
app.use('/api/simulator', simulatorRoutes);
app.use('/api/user', userRoutes);

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'NIRD Quest API is running' });
});

// Handle 404 for API routes
app.use('/api/*', (req, res) => {
    res.status(404).json({ error: 'Route API non trouvée' });
});

// Serve frontend for all other routes
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(500).json({ error: 'Une erreur est survenue sur le serveur' });
});

// Initialize database and start server
async function startServer() {
    try {
        console.log('Initializing database...');
        await initializeDatabase();

        app.listen(PORT, () => {
            console.log('=================================');
            console.log('🛡️  NIRD Quest Server Started');
            console.log('=================================');
            console.log(`🌐 Server: http://localhost:${PORT}`);
            console.log(`🔌 API: http://localhost:${PORT}/api`);
            console.log('=================================');
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
}

startServer();
