const axios = require('axios');

// Set this in your .env file (e.g., JUDGE0_URL=http://localhost:2358)
const JUDGE0_BASE_URL = process.env.JUDGE0_URL || 'http://localhost:2358';

const encodeBase64 = (value) => {
    if (value == null) return value;
    return Buffer.from(String(value), 'utf8').toString('base64');
};

const decodeBase64 = (value) => {
    if (value == null) return value;
    return Buffer.from(String(value), 'base64').toString('utf8');
};

const getLanguageById = (lang) => {
    const language = {
        "c++": 54,
        "cpp": 54,
        "java": 62,
        "javascript": 63
    };

    return language[lang?.toLowerCase()];
};

const waiting = (timer) => {
    return new Promise((resolve) => {
        setTimeout(() => {
            resolve();
        }, timer);
    });
};

const submitBatch = async (submissions) => {
    const encodedSubmissions = submissions.map((sub) => ({
        ...sub,
        source_code: encodeBase64(sub.source_code),
        stdin: encodeBase64(sub.stdin),
        expected_output: encodeBase64(sub.expected_output)
    }));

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
            submissions: encodedSubmissions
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

    const maxAttempts = 30;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const result = await fetchData();

        // Check if every submission has finished (status_id > 2)
        // i.e., NOT In Queue (1) and NOT Processing (2)
        const isResultObtained =
            Array.isArray(result.submissions) &&
            result.submissions.every((r) => r && r.status_id > 2);

        if (isResultObtained) {
            return result.submissions.map((r) => ({
                ...r,
                source_code: decodeBase64(r.source_code),
                stdin: decodeBase64(r.stdin),
                expected_output: decodeBase64(r.expected_output),
                stdout: decodeBase64(r.stdout),
                stderr: decodeBase64(r.stderr),
                compile_output: decodeBase64(r.compile_output),
                message: decodeBase64(r.message)
            }));
        }

        // Wait 1 second before polling again to avoid overloading Judge0
        await waiting(1000);
    }

    throw new Error('Judge0 execution timed out');
};

module.exports = { getLanguageById, submitBatch, submitToken };


