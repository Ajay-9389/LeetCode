const axios = require('axios');

// Set this in your .env file (e.g., JUDGE0_URL=http://localhost:2358)
const JUDGE0_BASE_URL = process.env.JUDGE0_URL || 'http://localhost:2358';

const getLanguageById = (lang) => {
    const language = {
        "c++": 54,
        "java": 62,
        "javascript": 63
    };

    return language[lang.toLowerCase()];
};

const waiting = (timer) => {
    return new Promise((resolve) => {
        setTimeout(() => {
            resolve();
        }, timer);
    });
};

const submitBatch = async (submissions) => {
    const options = {
        method: 'POST',
        url: `${JUDGE0_BASE_URL}/submissions/batch`,
        params: {
            base64_encoded: 'true'
        },
        headers: {
            'Content-Type': 'application/json'
            // 'X-Auth-Token': process.env.JUDGE0_AUTH_TOKEN,
            // 'X-Auth-User': process.env.JUDGE0_AUTH_USER
        },
        data: {
            submissions
        }
    };

    try {
        const response = await axios.request(options);
        return response.data;
    } catch (error) {
        console.error('Judge0 Batch Submission Error:', error.response?.data || error.message);
        throw error;
    }
};

const submitToken = async (resultToken) => {
    const options = {
        method: 'GET',
        url: `${JUDGE0_BASE_URL}/submissions/batch`,
        params: {
            tokens: resultToken.join(','),
            base64_encoded: 'true',
            fields: '*' // Returns all fields including status, stdout, stderr, time, memory
        },
        headers: {
            'Content-Type': 'application/json'
        }
    };

    const fetchData = async () => {
        try {
            const response = await axios.request(options);
            return response.data;
        } catch (error) {
            console.error('Judge0 Result Fetch Error:', error.response?.data || error.message);
            throw error;
        }
    };

    while (true) {
        const result = await fetchData();

        // Check if every submission has finished (status_id > 2)
        // i.e., NOT In Queue (1) and NOT Processing (2)
        const isResultObtained = result.submissions.every((r) => r.status_id > 2);

        if (isResultObtained) {
            return result.submissions;
        }

        // Wait 1 second before polling again to avoid overloading Judge0
        await waiting(1000);
    }
};

module.exports = { getLanguageById, submitBatch, submitToken };


