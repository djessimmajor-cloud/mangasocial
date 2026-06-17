// Client Supabase partagé par toutes les fonctions serverless.
// Les variables d'environnement sont définies dans Vercel (Settings → Environment Variables).
const { createClient } = require('@supabase/supabase-js');

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY;

const supabase = createClient(url, key, {
  auth: { persistSession: false },
});

const BUCKET = 'mangasocial';

// CORS + helpers réponse
function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS');
}

function json(res, code, obj) {
  setCors(res);
  res.status(code).json(obj);
}

// Lit le corps brut d'une requête (pour l'upload de fichiers binaires)
function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

module.exports = { supabase, BUCKET, setCors, json, readRawBody };
