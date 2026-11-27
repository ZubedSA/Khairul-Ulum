/* eslint-disable */
// Run database migration
// Execute: node scripts/migrate.js

const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '..', '.env.local') });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

async function runMigration() {
    const sqlPath = path.join(__dirname, '..', 'supabase', 'complete_setup.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');

    console.log('Running database migration for:', SUPABASE_URL);

    try {
        const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/exec_sql`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'apikey': SERVICE_ROLE_KEY,
                'Authorization': `Bearer ${SERVICE_ROLE_KEY}`
            },
            body: JSON.stringify({ query: sql })
        });

        if (!response.ok) {
            console.log('\n⚠️  Unable to run SQL via REST API (exec_sql rpc is disabled by default).');
            console.log('Silakan jalankan SQL migration secara langsung melalui Supabase Dashboard:');
            console.log('1. Buka https://supabase.com/dashboard');
            console.log('2. Buka proyek Anda');
            console.log('3. Masuk ke menu "SQL Editor"');
            console.log('4. Copy & Paste seluruh isi file: supabase/complete_setup.sql');
            console.log('5. Klik tombol "Run"');
            return;
        }

        const result = await response.json();
        console.log('✅ Migration completed successfully!');
        console.log(result);
    } catch (error) {
        console.error('Error running migration:', error.message);
        console.log('\n⚠️  Silakan jalankan SQL migration melalui Supabase Dashboard:');
        console.log('1. Buka https://supabase.com/dashboard');
        console.log('2. Buka proyek Anda');
        console.log('3. Masuk ke menu "SQL Editor"');
        console.log('4. Copy & Paste seluruh isi file: supabase/complete_setup.sql');
        console.log('5. Klik tombol "Run"');
    }
}

runMigration();
