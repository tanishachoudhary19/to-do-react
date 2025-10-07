import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const DashboardPage = () => {
    const [tasks, setTasks] = useState([]);
    const [newTaskTitle, setNewTaskTitle] = useState('');
    const navigate = useNavigate();

    const fetchTasks = async () => {
        const token = localStorage.getItem('token');
        try {
            const response = await axios.get('http://localhost:3001/api/tasks', {
                headers: { Authorization: `Bearer ${token}` }
            });
            setTasks(response.data);
        } catch (error) {
            console.error('Failed to fetch tasks', error);
        }
    };

    useEffect(() => {
        fetchTasks();
    }, []);

    const handleLogout = () => {
        localStorage.removeItem('token');
        navigate('/login');
    };

    const handleAddTask = async (e) => {
        e.preventDefault();
        if (!newTaskTitle.trim()) return;
        
        const token = localStorage.getItem('token');
        try {
            const response = await axios.post('http://localhost:3001/api/tasks', 
                { title: newTaskTitle },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setTasks([...tasks, response.data]);
            setNewTaskTitle('');
        } catch (error) {
            console.error('Failed to add task', error);
        }
    };

    const handleDeleteTask = async (taskId) => {
        const token = localStorage.getItem('token');
        try {
            await axios.delete(`http://localhost:3001/api/tasks/${taskId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setTasks(tasks.filter(task => task.id !== taskId));
        } catch (error) {
            console.error('Failed to delete task', error);
        }
    };

    const handleToggleStatus = async (task) => {
        const token = localStorage.getItem('token');
        const newStatus = task.status === 'pending' ? 'completed' : 'pending';
        try {
            const response = await axios.put(`http://localhost:3001/api/tasks/${task.id}`, 
                { status: newStatus },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setTasks(tasks.map(t => t.id === task.id ? response.data : t));
        } catch (error) {
            console.error('Failed to update task status', error);
        }
    };

    return (
        <div>
            <h2>Dashboard</h2>
            <button onClick={handleLogout} style={{float: 'right', marginBottom: '1rem'}}>Logout</button>
            <form onSubmit={handleAddTask}>
                 <div className="form-group">
                    <input 
                        type="text" 
                        value={newTaskTitle}
                        onChange={(e) => setNewTaskTitle(e.target.value)}
                        placeholder="Add a new task..."
                    />
                 </div>
                 <button type="submit">Add Task</button>
            </form>

            <ul className="task-list">
                {tasks.map(task => (
                    <li key={task.id} className={`task-item ${task.status === 'completed' ? 'completed' : ''}`}>
                        <span>{task.title}</span>
                        <div>
                            <button className="toggle-btn" onClick={() => handleToggleStatus(task)}>
                                {task.status === 'pending' ? 'Complete' : 'Undo'}
                            </button>
                             <button className="delete-btn" onClick={() => handleDeleteTask(task.id)}>Delete</button>
                        </div>
                    </li>
                ))}
            </ul>
        </div>
    );
};

export default DashboardPage;