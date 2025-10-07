const express = require('express');
const fs = require('fs/promises');
const path = require('path');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = 3001;
const JWT_SECRET = 'your-super-secret-key'; // Change this to a secure key

const usersFilePath = path.join(__dirname, 'data', 'users.json');
const tasksFilePath = path.join(__dirname, 'data', 'tasks.json');

// Middleware
app.use(cors());
app.use(express.json());

// Helper function to read data
const readData = async (filePath) => {
    try {
        const data = await fs.readFile(filePath, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        if (error.code === 'ENOENT') return []; // If file doesn't exist, return empty array
        throw error;
    }
};

// Helper function to write data
const writeData = async (filePath, data) => {
    await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf8');
};

// --- Authentication Routes ---

// 1. User Registration (Signup)
app.post('/api/auth/register', async (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
        return res.status(400).json({ message: 'Username and password are required.' });
    }

    const users = await readData(usersFilePath);
    if (users.find(u => u.username === username)) {
        return res.status(400).json({ message: 'Username already exists.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = { id: uuidv4(), username, password: hashedPassword };

    users.push(newUser);
    await writeData(usersFilePath, users);

    res.status(201).json({ message: 'User registered successfully!' });
});

// 2. User Login
app.post('/api/auth/login', async (req, res) => {
    const { username, password } = req.body;
    const users = await readData(usersFilePath);
    const user = users.find(u => u.username === username);

    if (!user || !await bcrypt.compare(password, user.password)) {
        return res.status(401).json({ message: 'Invalid credentials.' });
    }

    const token = jwt.sign({ userId: user.id, username: user.username }, JWT_SECRET, { expiresIn: '1h' });
    res.json({ token, userId: user.id, username: user.username });
});

// --- Middleware to protect routes ---
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (token == null) return res.sendStatus(401); // No token

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.sendStatus(403); // Invalid token
        req.user = user;
        next();
    });
};


// --- Task Routes (Protected) ---

// 1. Get all tasks for the logged-in user
app.get('/api/tasks', authenticateToken, async (req, res) => {
    const tasks = await readData(tasksFilePath);
    const userTasks = tasks.filter(task => task.userId === req.user.userId);
    res.json(userTasks);
});

// 2. Add a new task
app.post('/api/tasks', authenticateToken, async (req, res) => {
    const { title } = req.body;
    if (!title) {
        return res.status(400).json({ message: 'Title is required.' });
    }

    const tasks = await readData(tasksFilePath);
    const newTask = {
        id: uuidv4(),
        userId: req.user.userId,
        title,
        status: 'pending' // Default status
    };

    tasks.push(newTask);
    await writeData(tasksFilePath, tasks);

    res.status(201).json(newTask);
});

// 3. Update a task (e.g., change status)
app.put('/api/tasks/:id', authenticateToken, async (req, res) => {
    const { id } = req.params;
    const { title, status } = req.body;

    const tasks = await readData(tasksFilePath);
    const taskIndex = tasks.findIndex(t => t.id === id && t.userId === req.user.userId);

    if (taskIndex === -1) {
        return res.status(404).json({ message: 'Task not found or you do not have permission.' });
    }

    tasks[taskIndex] = { ...tasks[taskIndex], title: title || tasks[taskIndex].title, status: status || tasks[taskIndex].status };
    await writeData(tasksFilePath, tasks);

    res.json(tasks[taskIndex]);
});

// 4. Delete a task
app.delete('/api/tasks/:id', authenticateToken, async (req, res) => {
    const { id } = req.params;
    let tasks = await readData(tasksFilePath);
    const initialLength = tasks.length;

    tasks = tasks.filter(t => t.id !== id || t.userId !== req.user.userId);

    if (tasks.length === initialLength) {
         return res.status(404).json({ message: 'Task not found or you do not have permission.' });
    }

    await writeData(tasksFilePath, tasks);
    res.status(204).send(); // No Content
});


app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});