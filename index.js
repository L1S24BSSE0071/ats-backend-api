require('dotenv').config();
const express = require('express');
const connectDB = require('./db');
const requestLogger = require('./middleware/logger');
const Application = require('./models/Application');
const Job = require('./models/Job');
const User = require('./models/User');

const app = express();

// Connect to MongoDB
connectDB();

// Middleware
app.use(express.json());
app.use(requestLogger);

// Job Endpoints

// Get jobs count
app.get('/api/jobs/count', async (req, res) => {
    try {
        const jobsCount = await Job.countDocuments();
        if (jobsCount === 0) {
            return res.status(404).json({ "success": false, "message": "No jobs found" });
        }
        res.status(200).json({ "success": true, "count": jobsCount });
    } catch (err) {
        return res.status(500).json({ error: 'Server error' });
    }
});

// Search jobs by title
app.get('/api/jobs/search', async (req, res) => {
    try {
        const title = req.query.title;
        if (!title) {
            return res.status(400).json({ "success": false, "message": "Title query parameter is required" });
        }
        const jobs = await Job.find({ title: { $regex: title, $options: 'i' } });
        if (jobs.length === 0) {
            return res.status(404).json({ "success": false, "message": "No jobs found matching the title" });
        }
        res.status(200).json({ "success": true, "data": jobs });
    } catch (err) {
        return res.status(500).json({ error: 'Server error' });
    }
});

// Create a new job
app.post('/api/jobs', async (req, res) => {
    try {
        const job = new Job(req.body);
        if (job.salaryMax >= job.salaryMin) {
            const result = await job.save();
            if (!result) {
                return res.status(400).json({ "success": false, "message": "Job creation failed" });
            }
            return res.status(201).json({ "success": true, "data": result });
        } else {
            return res.status(400).json({ "success": false, "message": "Invalid salary range" });
        }
    } catch (err) {
        return res.status(500).json({ error: 'Server error' });
    }
});

// Get all jobs
app.get('/api/jobs', async (req, res) => {
    try {
        const page = Number(req.query.page ?? 1);
        const limit = Number(req.query.limit ?? 5);
        if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1) {
            return res.status(400).json({ "success": false, "message": "Page and limit must be positive integers" });
        }
        const skip = (page - 1) * limit;
        const jobsCount = await Job.countDocuments();
        const jobs = await Job.find().sort({ createdAt: -1 }).skip(skip).limit(limit);
        const totalPages = Math.ceil(jobsCount / limit);
        return res.status(200).json({ "success": true, "data": jobs, "pagination": { page, limit, totalPages } });
    } catch (err) {
        return res.status(500).json({ error: 'Server error' });
    }
});

// Filter jobs by city, jobType, minSalary, and isOpen
app.get('/api/jobs/filter', async (req, res) => {
    try {
        const { city, jobType, minSalary, isOpen } = req.query;
        const filter = {};
        if (city) {
            filter.city = { $regex: city, $options: 'i' };
        }
        if (jobType) {
            filter.jobType = { $regex: jobType, $options: 'i' };
        }
        if (minSalary !== undefined && !isNaN(minSalary)) {
            filter.salaryMax = { $gte: Number(minSalary) };
        } else {
            return res.status(400).json({ "success": false, "message": "minSalary must be a valid number" });
        }
        if (isOpen !== undefined && (isOpen === 'true' || isOpen === 'false')) {
            filter.isOpen = isOpen === 'true';
        }
        const jobs = await Job.find(filter).sort({ createdAt: -1 });
        if (jobs.length === 0) {
            return res.status(404).json({ "success": false, "message": "No jobs found matching the filter criteria" });
        }
        res.status(200).json({ "success": true, "data": jobs });
    } catch (err) {
        return res.status(500).json({ error: 'Server error' });
    }
});

// Get jobs by city
app.get('/api/jobs/city/:city', async (req, res) => {
    try {
        const city = req.params.city;
        const jobs = await Job.find({ city: { $regex: city, $options: 'i' } });
        if (jobs.length === 0) {
            return res.status(404).json({ "success": false, "message": "No jobs found in the specified city" });
        }
        res.status(200).json({ "success": true, "data": jobs });
    } catch (err) {
        return res.status(500).json({ error: 'Server error' });
    }
});

// Get a job by ID
app.get('/api/jobs/:id', async (req, res) => {
    try {
        const job = await Job.findById(req.params.id);
        if (!job) {
            return res.status(404).json({ "success": false, "message": "Job not found" });
        }
        res.status(200).json({ "success": true, "data": job });
    } catch (err) {
        if (err.name === 'CastError') {
            return res.status(400).json({ "success": false, "message": "Invalid job ID" });
        }
        return res.status(500).json({ error: 'Server error' });
    }
});

// Update a job by ID
app.put('/api/jobs/:id', async (req, res) => {
    try {
        const job = await Job.findById(req.params.id);
        if (!job) {
            return res.status(404).json({ "success": false, "message": "Job not found" });
        }
        const updatedJob = await Job.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
        res.status(200).json({ "success": true, "data": updatedJob });
    } catch (err) {
        if (err.name === 'CastError') {
            return res.status(400).json({ "success": false, "message": "Invalid job ID" });
        }
        if (err.name === 'ValidationError') {
            return res.status(400).json({ "success": false, "message": "Validation error", "details": err.message });
        }
        return res.status(500).json({ error: 'Server error' });
    }
});

// Delete a job by ID
app.delete('/api/jobs/:id', async (req, res) => {
    try {
        const job = await Job.findById(req.params.id);
        if (!job) {
            return res.status(404).json({ "success": false, "message": "Job not found" });
        }
        await Job.findByIdAndDelete(req.params.id);
        res.status(200).json({ "success": true, "message": "Job deleted successfully" });
    } catch (err) {
        if (err.name === 'CastError') {
            return res.status(400).json({ "success": false, "message": "Invalid job ID" });
        }
        return res.status(500).json({ error: 'Server error' });
    }
});

// Application Endpoints

// User Endpoints

app.listen(process.env.PORT || 3000, () => {
    console.log(`Server is running on port ${process.env.PORT || 3000}`);
});