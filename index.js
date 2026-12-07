require('dotenv').config();
const express = require('express');
const connectDB = require('./db');
const requestLogger = require('./middleware/logger');

const app = express();

// Connect to MongoDB
connectDB();

// Middleware
app.use(express.json());
app.use(requestLogger);
