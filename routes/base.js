/*

name: Caleb Thomas
date: 9/29/26
updated: 9/29/26
class: Senior Capstone Project
file: ./routes/base.js
========================================================
the routes files for basic routes for the website coming out of the base url
========================================================
*/

const express = require('express');
const path = require('path');
const fs = require('fs');
const rateLimit = require('express-rate-limit');
const router = express.Router();

const plagiarismCheckLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many plagiarism checks. Please try again later.' }
});


router.get('/', (req, res) => {
    res.render('index', { title: 'Home' });
});

router.get('/about', (req, res) => {
    res.render('about', { title: 'About' });
});

router.get('/contact', (req, res) => {
    res.render('contact', { title: 'Contact' });
});


// Routes for writup viewing

router.get('/writeups', (req, res) => {
    res.render('writeups/writeups', { title: 'Writeups' });
});

router.get('/writeups/:id', (req, res) => {
    const writeupId = req.params.id;
    const writeupFile = path.join(__dirname, '..', 'docs/writeups', `${writeupId}.md`);
    if (fs.existsSync(writeupFile)) {
        res.render('writeups/writeup', { title: `Writeup ${writeupId}`, writeupFile: `${req.get('host')}/docs/writeups/${writeupId}.md` });
    } else {
        res.status(404).send('Writeup not found');
    }

   
});

// Docs pages using js doc
router.get('/docs', (req, res) => {
    res.redirect('https://calebs-personal-organization.gitbook.io/mcc-capstone/');
})


// english pages


router.get('/english', (req, res) => {
    res.render('english/paperScore', { title: 'Paper Score' });
});

router.post('/english/check-plagiarism', plagiarismCheckLimiter, async (req, res) => {
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!text) {
        return res.status(400).json({ error: 'Enter paper text before checking.' });
    }

    const paragraphs = text.split(/\n\s*\n/).map((paragraph) => paragraph.trim()).filter(Boolean);
    if (paragraphs.length > 20) {
        return res.status(413).json({ error: 'Check up to 20 paragraphs at a time.' });
    }

    const oversizedParagraph = paragraphs.findIndex((paragraph) => (paragraph.match(/\b[\w'-]+\b/g) || []).length > 1000);
    if (oversizedParagraph !== -1) {
        return res.status(413).json({ error: `Paragraph ${oversizedParagraph + 1} exceeds the 1,000-word limit. Split it into shorter paragraphs and try again.` });
    }

    const results = new Array(paragraphs.length);
    let nextParagraph = 0;

    const checkNextParagraph = async () => {
        while (nextParagraph < paragraphs.length) {
            const index = nextParagraph++;
            const paragraph = paragraphs[index];

            try {
                const apiResponse = await fetch('https://plagiarismchecker.freeapihub.workers.dev/check', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ text: paragraph }),
                    signal: AbortSignal.timeout(60000)
                });
                const result = await apiResponse.json();

                if (!apiResponse.ok || result.status !== 'success' || !Array.isArray(result.sentences)) {
                    throw new Error('The plagiarism service could not complete this paragraph check.');
                }

                results[index] = {
                    paragraphNumber: index + 1,
                    plagiarismPercent: result.plagiarism_percent,
                    uniquePercent: result.unique_percent,
                    totalWords: result.total_words,
                    sentences: result.sentences
                };
            } catch (error) {
                console.error(`Plagiarism check failed for paragraph ${index + 1}:`, error.message);
                const timedOut = error.name === 'TimeoutError' || /timed out|timeout|aborted/i.test(error.message);
                results[index] = {
                    paragraphNumber: index + 1,
                    error: timedOut
                        ? 'The service took too long to check this paragraph.'
                        : 'The service could not check this paragraph.'
                };
            }
        }
    };

    await Promise.all(Array.from({ length: Math.min(3, paragraphs.length) }, () => checkNextParagraph()));
    res.json({ paragraphs: results });
});









// Auth pages
router.get('/login', (req, res) => {
    res.render('auth/login', { title: 'Login' });
});
router.get('/register', (req, res) => {
    res.render('auth/register', { title: 'Register' });
});








module.exports = router;