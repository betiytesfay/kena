const crypto = require('crypto');
const db = require('../config/db');
const env = require('../config/env');

async function initializeDonation(req, res, next) {
    try {
        const amount = Number(req.body?.amountEtb);
        if (!Number.isInteger(amount) || amount < 10) {
            return res.status(400).json({ error: 'Minimum donation amount is 10 ETB.' });
        }

        const email =
            typeof req.body?.email === 'string' && req.body.email.includes('@')
                ? req.body.email.trim()
                : 'supporter@kena.org';

        const txRef = `kena-${crypto.randomUUID()}`;

        const { rows } = await db.query(
            `INSERT INTO donation (amount_etb, currency, status, tx_ref)
             VALUES ($1, 'ETB', 'pledged', $2)
             RETURNING id, amount_etb, currency, status, tx_ref, created_at`,
            [amount, txRef]
        );
        const donation = rows[0];

        if (!env.chapaSecretKey) {
            return res.status(503).json({
                error: 'CHAPA_SECRET_KEY is not configured yet.',
                donation,
                checkoutUrl: null,
            });
        }

        const chapaRes = await fetch('https://api.chapa.co/v1/transaction/initialize', {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${env.chapaSecretKey}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                amount: String(amount),
                currency: 'ETB',
                email,
                first_name: 'Kena',
                last_name: 'Supporter',
                tx_ref: txRef,
                return_url: `${env.corsOrigin}/?tx_ref=${encodeURIComponent(txRef)}`,
                customization: {
                    title: 'Kena Support',
                    description: 'Support safe shelters for women',
                },
            }),
        });

        const chapaData = await chapaRes.json();
        const checkoutUrl = chapaData?.data?.checkout_url || null;

        if (!chapaRes.ok || !checkoutUrl) {
            await db.query(`UPDATE donation SET status = 'failed' WHERE id = $1`, [donation.id]);
            const errMsg = typeof chapaData?.message === 'string'
                ? chapaData.message
                : chapaData?.message
                ? Object.values(chapaData.message).flat().join(' ')
                : 'Chapa payment initialization failed.';
            return res.status(502).json({
                error: errMsg,
            });
        }

        await db.query(`UPDATE donation SET checkout_url = $1 WHERE id = $2`, [checkoutUrl, donation.id]);

        return res.status(201).json({
            donation: { ...donation, checkout_url: checkoutUrl },
            checkoutUrl,
        });
    } catch (err) {
        return next(err);
    }
}

async function verifyDonation(req, res, next) {
    try {
        const { txRef } = req.params;
        if (!txRef || !/^kena-[0-9a-f-]+$/i.test(txRef)) {
            return res.status(400).json({ error: 'Invalid transaction reference.' });
        }

        if (!env.chapaSecretKey) {
            return res.status(503).json({ error: 'CHAPA_SECRET_KEY is not configured.' });
        }

        const chapaRes = await fetch(`https://api.chapa.co/v1/transaction/verify/${encodeURIComponent(txRef)}`, {
            headers: { Authorization: `Bearer ${env.chapaSecretKey}` },
        });
        const chapaData = await chapaRes.json();

        const isPaid = chapaRes.ok && chapaData?.status === 'success' && chapaData?.data?.status === 'success';
        const newStatus = isPaid ? 'completed' : 'failed';

        const { rows } = await db.query(
            `UPDATE donation
             SET status = $1
             WHERE tx_ref = $2
             RETURNING id, amount_etb, currency, status, tx_ref, created_at`,
            [newStatus, txRef]
        );

        if (!rows[0]) {
            return res.status(404).json({ error: 'Donation not found.' });
        }

        return res.json({ verified: isPaid, donation: rows[0] });
    } catch (err) {
        return next(err);
    }
}

module.exports = {
    initializeDonation,
    verifyDonation,
};
