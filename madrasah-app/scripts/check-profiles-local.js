const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

// Parse .env.local manually
const envPath = path.resolve(__dirname, '..', '.env.local');
let envContent = fs.readFileSync(envPath, 'utf8');

const env = {};
envContent.split('\n').forEach(line => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return;
    const parts = trimmed.split('=');
    if (parts.length >= 2) {
        const key = parts[0].trim();
        const value = parts.slice(1).join('=').trim().replace(/^['"]|['"]$/g, '');
        env[key] = value;
    }
});

const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);
const supabaseAdmin = createClient(supabaseUrl, serviceKey);

async function check() {
    const { data: years, error: errY } = await supabase.from('academic_years').select('*');
    console.log('academic_years:', years ? years.length : errY);

    const { data: cat, error: errC } = await supabase.from('categories').select('*');
    console.log('categories:', cat ? cat.length : errC);

    const { data: prof, error: errP } = await supabase.from('profiles').select('*');
    console.log('profiles:', prof);

    console.log('\n--- Trying to create admin via Admin API ---');
    const { data: newUser, error: createErr } = await supabaseAdmin.auth.admin.createUser({
        email: 'admin@madrasah.com',
        password: 'admin123',
        email_confirm: true,
        user_metadata: { role: 'admin', name: 'Admin Madrasah' }
    });
    console.log('createUser result:', createErr || newUser);
}

check();
