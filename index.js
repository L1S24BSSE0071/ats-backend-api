require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./db');
const requestLogger = require('./middleware/logger');
const Application = require('./models/Application');
const Job = require('./models/Job');
const User = require('./models/User');

const app = express();

connectDB();

app.use(express.json());
app.use(cors());
app.use(requestLogger);

// 1. JOB ENDPOINTS (/api/jobs)

// Create a new job
app.post('/api/jobs', async (req, res) => {
    try {
        const recruiterId = req.body.recruiterId;
        if (!recruiterId) {
            return res.status(400).json({ success: false, message: 'Recruiter ID is required' });
        }
        const recruiter = await User.findById(recruiterId);
        if (!recruiter) {
            return res.status(404).json({ success: false, message: 'Recruiter not found' });
        }
        if (recruiter.role !== 'recruiter' && recruiter.role !== 'admin') {
            return res.status(403).json({ success: false, message: 'Only recruiters or admins can create jobs' });
        }
        const job = new Job(req.body);
        if (job.salaryMin !== undefined && job.salaryMax !== undefined && job.salaryMax < job.salaryMin) {
            return res.status(400).json({ success: false, message: 'salaryMax must be greater than or equal to salaryMin' });
        }
        const savedJob = await job.save();
        return res.status(201).json({ success: true, data: savedJob });
    } catch (err) {
        if (err.name === 'CastError') {
            return res.status(400).json({ success: false, message: 'Invalid recruiter ID format' });
        }
        if (err.name === 'ValidationError') {
            return res.status(400).json({ success: false, message: err.message });
        }
        return res.status(500).json({ success: false, message: err.message || 'Internal Server Error' });
    }
});

// Get all jobs (paginated, newest first)
app.get('/api/jobs', async (req, res) => {
    try {
        const page = req.query.page === undefined ? 1 : Number(req.query.page);
        const limit = req.query.limit === undefined ? 5 : Number(req.query.limit);
        if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1) {
            return res.status(400).json({ success: false, message: 'Page and limit must be positive integers' });
        }
        const skip = (page - 1) * limit;
        const total = await Job.countDocuments();
        const totalPages = Math.ceil(total / limit);
        const jobs = await Job.find()
            .sort({ createdAt: -1 })
            .skip(skip).limit(limit)
            .populate('recruiterId', 'name email -_id');
        return res.status(200).json({
            success: true,
            total: total,
            page: page,
            totalPages: totalPages,
            data: jobs
        });
    } catch (err) {
        return res.status(500).json({ success: false, message: err.message || 'Internal Server Error' });
    }
});

// Get total jobs count
app.get('/api/jobs/count', async (req, res) => {
    try {
        const count = await Job.countDocuments();
        return res.status(200).json({ success: true, data: { count: count } });
    } catch (err) {
        return res.status(500).json({ success: false, message: err.message || 'Internal Server Error' });
    }
});

// Search jobs by title
app.get('/api/jobs/search', async (req, res) => {
    try {
        const title = req.query.title;
        if (!title || title.trim() === '') {
            return res.status(400).json({ success: false, message: 'Title query parameter is required' });
        }
        const allJobs = await Job.find()
            .sort({ createdAt: -1 })
            .populate('recruiterId', 'name email -_id');
        const searchTerm = title.trim().toLowerCase();
        const jobs = allJobs.filter((job) => {
            return job.title.toLowerCase().includes(searchTerm);
        });
        if (jobs.length === 0) {
            return res.status(404).json({ success: false, message: 'No jobs found matching the title' });
        }
        return res.status(200).json({ success: true, data: jobs });
    } catch (err) {
        return res.status(500).json({ success: false, message: err.message || 'Internal Server Error' });
    }
});

// Filter jobs by city, jobType, minSalary, and isOpen
app.get('/api/jobs/filter', async (req, res) => {
    try {
        const { city, jobType, minSalary, isOpen } = req.query;
        const filter = {};
        if (city) {
            filter.city = city.trim();
        }
        if (jobType) {
            filter.jobType = jobType.trim();
        }
        if (minSalary !== undefined) {
            if (minSalary.trim() === '' || isNaN(minSalary) || Number(minSalary) < 0) {
                return res.status(400).json({ success: false, message: 'minSalary must be a valid non-negative number' });
            }
            filter.salaryMax = { $gte: Number(minSalary) };
        }
        if (isOpen !== undefined) {
            if (isOpen !== 'true' && isOpen !== 'false') {
                return res.status(400).json({ success: false, message: 'isOpen must be true or false' });
            }
            filter.isOpen = isOpen === 'true';
        }
        const jobs = await Job.find(filter)
            .sort({ createdAt: -1 })
            .populate('recruiterId', 'name email -_id');
        if (jobs.length === 0) {
            return res.status(404).json({ success: false, message: 'No jobs found matching the filter criteria' });
        }
        return res.status(200).json({ success: true, data: jobs });
    } catch (err) {
        return res.status(500).json({ success: false, message: err.message || 'Internal Server Error' });
    }
});

// Get jobs by city
app.get('/api/jobs/city/:city', async (req, res) => {
    try {
        const city = req.params.city.trim();
        const jobs = await Job.find({ city: city })
            .sort({ createdAt: -1 })
            .populate('recruiterId', 'name email -_id');
        if (jobs.length === 0) {
            return res.status(404).json({ success: false, message: 'No jobs found in the specified city' });
        }
        return res.status(200).json({ success: true, data: jobs });
    } catch (err) {
        return res.status(500).json({ success: false, message: err.message || 'Internal Server Error' });
    }
});

// Get a job by ID
app.get('/api/jobs/:id', async (req, res) => {
    try {
        const job = await Job.findById(req.params.id)
            .populate('recruiterId', 'name email role');
        if (!job) {
            return res.status(404).json({ success: false, message: 'Job not found' });
        }
        return res.status(200).json({ success: true, data: job });
    } catch (err) {
        if (err.name === 'CastError') {
            return res.status(400).json({ success: false, message: 'Invalid job ID' });
        }
        return res.status(500).json({ success: false, message: err.message || 'Internal Server Error' });
    }
});

// Update a job by ID
app.put('/api/jobs/:id', async (req, res) => {
    try {
        const existingJob = await Job.findById(req.params.id);
        if (!existingJob) {
            return res.status(404).json({ success: false, message: 'Job not found' });
        }
        const newSalaryMin = req.body.salaryMin !== undefined ? Number(req.body.salaryMin) : existingJob.salaryMin;
        const newSalaryMax = req.body.salaryMax !== undefined ? Number(req.body.salaryMax) : existingJob.salaryMax;
        if (!isNaN(newSalaryMin) && !isNaN(newSalaryMax) && newSalaryMax < newSalaryMin) {
            return res.status(400).json({ success: false, message: 'salaryMax must be greater than or equal to salaryMin' });
        }
        const updatedJob = await Job.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );
        return res.status(200).json({ success: true, data: updatedJob });
    } catch (err) {
        if (err.name === 'CastError') {
            return res.status(400).json({ success: false, message: 'Invalid job ID' });
        }
        if (err.name === 'ValidationError') {
            return res.status(400).json({ success: false, message: err.message });
        }
        return res.status(500).json({ success: false, message: err.message || 'Internal Server Error' });
    }
});

// Delete a job by ID
app.delete('/api/jobs/:id', async (req, res) => {
    try {
        const deletedJob = await Job.findByIdAndDelete(req.params.id);
        if (!deletedJob) {
            return res.status(404).json({ success: false, message: 'Job not found' });
        }
        return res.status(200).json({ success: true, message: 'Job deleted successfully', data: deletedJob });
    } catch (err) {
        if (err.name === 'CastError') {
            return res.status(400).json({ success: false, message: 'Invalid job ID' });
        }
        return res.status(500).json({ success: false, message: err.message || 'Internal Server Error' });
    }
});

// 2. APPLICATION ENDPOINTS (/api/applications)

// Create a new application
app.post('/api/applications', async (req, res) => {
    try {
        const { jobId, candidateId } = req.body;
        if (!jobId) {
            return res.status(400).json({ success: false, message: 'Job ID is required' });
        }
        if (!candidateId) {
            return res.status(400).json({ success: false, message: 'Candidate ID is required' });
        }
        const job = await Job.findById(jobId);
        if (!job) {
            return res.status(404).json({ success: false, message: 'Job not found' });
        }
        if (job.isOpen === false) {
            return res.status(400).json({ success: false, message: 'Job is closed' });
        }
        const candidate = await User.findById(candidateId);
        if (!candidate) {
            return res.status(404).json({ success: false, message: 'Candidate not found' });
        }
        if (candidate.role !== 'candidate') {
            return res.status(403).json({ success: false, message: 'Only candidates can apply for jobs' });
        }
        const duplicateApplicant = await Application.findOne({
            jobId: jobId,
            candidateId: candidateId
        });
        if (duplicateApplicant) {
            return res.status(409).json({ success: false, message: 'Conflict! You have already applied for this job' });
        }
        const application = new Application(req.body);
        const savedApplication = await application.save();
        return res.status(201).json({ success: true, data: savedApplication });
    } catch (err) {
        if (err.name === 'CastError') {
            return res.status(400).json({ success: false, message: 'Invalid job ID or candidate ID format' });
        }
        if (err.name === 'ValidationError') {
            return res.status(400).json({ success: false, message: err.message });
        }
        return res.status(500).json({ success: false, message: err.message || 'Internal Server Error' });
    }
});

// Get all applications or filter by status
app.get('/api/applications', async (req, res) => {
    try {
        const applicationStatus = req.query.status;
        if (applicationStatus) {
            const applications = await Application.find({ status: applicationStatus })
                .sort({ createdAt: -1 })
                .populate('jobId', 'title company city jobType')
                .populate('candidateId', 'name email');
            if (applications.length === 0) {
                return res.status(404).json({ success: false, message: 'No applications found with the specified status' });
            }
            return res.status(200).json({ success: true, data: applications });
        }
        const applications = await Application.find().sort({
            createdAt: -1
        }).populate('jobId', 'title company city jobType').populate('candidateId', 'name email');
        return res.status(200).json({ success: true, data: applications });
    } catch (err) {
        return res.status(500).json({ success: false, message: err.message || 'Internal Server Error' });
    }
});

// Get applications by job ID
app.get('/api/applications/job/:jobId', async (req, res) => {
    try {
        const applications = await Application.find({ jobId: req.params.jobId })
            .sort({ createdAt: -1 })
            .populate('jobId', 'title company city jobType')
            .populate('candidateId', 'name email');
        if (applications.length === 0) {
            return res.status(404).json({ success: false, message: 'No applications found for the specified job' });
        }
        return res.status(200).json({ success: true, data: applications });
    } catch (err) {
        if (err.name === 'CastError') {
            return res.status(400).json({ success: false, message: 'Invalid job ID' });
        }
        return res.status(500).json({ success: false, message: err.message || 'Internal Server Error' });
    }
});

// Get an application by ID
app.get('/api/applications/:id', async (req, res) => {
    try {
        const application = await Application.findById(req.params.id)
            .populate('jobId', 'title company city salaryMin salaryMax isOpen')
            .populate('candidateId', 'name email role');
        if (!application) {
            return res.status(404).json({ success: false, message: 'Application not found' });
        }
        return res.status(200).json({ success: true, data: application });
    } catch (err) {
        if (err.name === 'CastError') {
            return res.status(400).json({ success: false, message: 'Invalid application ID' });
        }
        return res.status(500).json({ success: false, message: err.message || 'Internal Server Error' });
    }
});

// Update application status by ID
app.put('/api/applications/:id/status', async (req, res) => {
    try {
        if (!req.body.status) {
            return res.status(400).json({ success: false, message: 'Status is required' });
        }
        const updatedApplication = await Application.findByIdAndUpdate(
            req.params.id,
            { status: req.body.status },
            { new: true, runValidators: true }
        );
        if (!updatedApplication) {
            return res.status(404).json({ success: false, message: 'Application not found' });
        }
        return res.status(200).json({ success: true, data: updatedApplication });
    } catch (err) {
        if (err.name === 'CastError') {
            return res.status(400).json({ success: false, message: 'Invalid application ID' });
        }
        if (err.name === 'ValidationError') {
            return res.status(400).json({ success: false, message: err.message });
        }
        return res.status(500).json({ success: false, message: err.message || 'Internal Server Error' });
    }
});

// Delete an application by ID
app.delete('/api/applications/:id', async (req, res) => {
    try {
        const deletedApplication = await Application.findByIdAndDelete(req.params.id);
        if (!deletedApplication) {
            return res.status(404).json({ success: false, message: 'Application not found' });
        }
        return res.status(200).json({ success: true, message: 'Application deleted successfully', data: deletedApplication });
    } catch (err) {
        if (err.name === 'CastError') {
            return res.status(400).json({ success: false, message: 'Invalid application ID' });
        }
        return res.status(500).json({ success: false, message: err.message || 'Internal Server Error' });
    }
});

// 3. USER / AUTH ENDPOINTS (Phase 3 & 4)
// Register a new user
app.post('/api/auth/register', async (req, res) => {
    try {
        const { name, email, password, role } = req.body;
        if (!name || !email || !password) {
            return res.status(400).json({ success: false, message: 'Name, email, and password are required' });
        }
        if (password.length < 8) {
            return res.status(400).json({ success: false, message: 'Password must be at least 8 characters long' });
        }
        if (role === 'admin') {
            return res.status(403).json({ success: false, message: 'Admin accounts cannot be registered publicly' });
        }
        const normalizedEmail = email.toLowerCase().trim();
        const existingUser = await User.findOne({ email: normalizedEmail });
        if (existingUser) {
            return res.status(409).json({ success: false, message: 'Email already registered' });
        }
        const user = await new User({
            name,
            email: normalizedEmail,
            password,
            role
        }).save();
        return res.status(201).json({
            success: true, message: 'User registered successfully', data: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({ success: false, message: 'Email already registered' });
        }
        if (err.name === 'ValidationError') {
            return res.status(400).json({ success: false, message: err.message });
        }
        return res.status(500).json({ success: false, message: err.message || 'Internal Server Error' });
    }
});

// User login
app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ success: false, message: 'Email and password are required' });
        }
        const user = await User.findOne({ email: email.toLowerCase().trim() });
        if (!user) {
            return res.status(401).json({ success: false, message: 'Invalid email or password' });
        }
        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'Invalid email or password' });
        }
        // Phase 3B: Sign JWT and attach HTTP-only cookie here.
        return res.status(200).json({
            success: true, message: 'Login successful', data: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch (err) {
        return res.status(500).json({ success: false, message: err.message || 'Internal Server Error' });
    }
});

// Catch-all 404 handler for unknown routes
app.use((req, res) => {
    return res.status(404).json({ success: false, message: 'API route not found' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});