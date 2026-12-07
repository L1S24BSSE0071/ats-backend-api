function requestLogger(req, res, next) {
    console.log('Request received:');
    console.log(`Timestamp: ${new Date().toISOString()}`);
    console.log(`Request Method: ${req.method}, Request URL: ${req.url}`);
    next();
}

module.exports = requestLogger;