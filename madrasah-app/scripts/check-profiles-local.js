const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

// Parse .env.local manually
const envPath = path.resolve(__dirname, '..', '.env.local');
console.log('Reading env from:', envPath);
let envContent = '';
try {
    envContent = fs.readFileSync(envPath, 'utf8');
} catch (err) {
    console.error('Could not read .env.local', err);
    process.exit(1);
}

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

console.log('Supabase URL:', supabaseUrl);

const supabase = createClient(supabaseUrl, supabaseKey);
const supabaseAdmin = createClient(supabaseUrl, serviceKey);

async function check() {
    console.log('--- Public Profiles ---');
    const { data: profiles, error: err1 } = await supabase.from('profiles').select('*');
    if (err1) {
        console.error('Error fetching profiles:', err1);
    } else {
        console.log('Profiles:', profiles);
    }

    console.log('\n--- Auth Users (via Service Role) ---');
    const { data: usersData, error: err2 } = await supabaseAdmin.auth.admin.listUsers();
    if (err2) {
        console.error('Error listing auth users:', err2);
    } else {
        console.log('Auth Users count:', usersData.users ? usersData.users.length : 0);
        if (usersData.users) {
            usersData.users.forEach(u => {
                console.log(`- ID: ${u.id}, Email: ${u.email}, Metadata:`, u.user_metadata);
            });
        }
    }
}

check();
