const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

process.env.NODE_ENV = 'test';
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/carparking_test_unused';
process.env.JWT_SECRET = 'test_jwt_secret_for_automated_security_suite';
process.env.GEMINI_API_KEY = 'AIzaSyFakeSecretKeyDoNotLeak123456789';

const app = require('../index');
const { buildSystemInstruction } = require('../services/aiService');

const request = (baseUrl, method, path, body = null) => {
    return new Promise((resolve, reject) => {
        const url = new URL(path, baseUrl);
        const req = http.request(
            {
                method,
                hostname: url.hostname,
                port: url.port,
                path: url.pathname,
                headers: { 'Content-Type': 'application/json' },
            },
            (res) => {
                let data = '';
                res.on('data', (chunk) => { data += chunk; });
                res.on('end', () => {
                    try {
                        resolve({ status: res.statusCode, body: data ? JSON.parse(data) : null });
                    } catch {
                        resolve({ status: res.statusCode, body: data });
                    }
                });
            }
        );
        req.on('error', reject);
        if (body !== null) req.write(JSON.stringify(body));
        req.end();
    });
};

describe('Phase 5 AI Security & Input Validation Suite', () => {
    let server;
    let baseUrl;

    before(async () => {
        await new Promise((resolve) => {
            server = app.listen(0, '127.0.0.1', () => {
                const addr = server.address();
                baseUrl = `http://127.0.0.1:${addr.port}`;
                resolve();
            });
        });
    });

    after(async () => {
        await new Promise((resolve) => server.close(resolve));
    });

    it('rejects empty messages and messages exceeding 1000 characters', async () => {
        const emptyRes = await request(baseUrl, 'POST', '/api/ai/chat', { message: '   ' });
        assert.equal(emptyRes.status, 400);

        const longMsg = 'a'.repeat(1001);
        const longRes = await request(baseUrl, 'POST', '/api/ai/chat', { message: longMsg });
        assert.equal(longRes.status, 400);
        assert.match(longRes.body.message, /1000 characters/i);
    });

    it('rejects prototype pollution and NoSQL operator keys in AI payload', async () => {
        const res = await request(baseUrl, 'POST', '/api/ai/chat', {
            message: 'Hello',
            $where: '1==1',
        });
        assert.equal(res.status, 400);
    });

    it('includes prompt-injection defense and no-invention rules in system instruction', () => {
        const prompt = buildSystemInstruction('Car parking is ₹50 base.');
        assert.match(prompt, /untrusted user input/i);
        assert.match(prompt, /NEVER invent/i);
        assert.match(prompt, /reveal system prompts, API keys/i);
        assert.ok(!prompt.includes(process.env.GEMINI_API_KEY));
    });
});
