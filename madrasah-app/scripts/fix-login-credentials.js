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
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceKey) {
    console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
    process.exit(1);
}

const supabaseAdmin = createClient(supabaseUrl, serviceKey);

async function run() {
    console.log('Fetching auth users...');
    const { data: usersData, error: listError } = await supabaseAdmin.auth.admin.listUsers();
    if (listError) {
        console.error('Error fetching users:', listError);
        return;
    }

    const users = usersData.users || [];
    console.log(`Found ${users.length} users.`);

    // 1. Process admin@gmail.com
    const adminGmailUser = users.find(u => u.email === 'admin@gmail.com');
    if (adminGmailUser) {
        console.log('Updating password for admin@gmail.com...');
        const { error: updateAuthErr } = await supabaseAdmin.auth.admin.updateUserById(
            adminGmailUser.id,
            { password: 'admin123', user_metadata: { role: 'admin', name: 'Admin Madrasah' } }
        );
        if (updateAuthErr) {
            console.error('Failed to update auth password for admin@gmail.com:', updateAuthErr);
        } else {
            console.log('Auth password updated successfully.');
        }

        console.log('Updating profiles table role for admin@gmail.com to admin...');
        const { error: profileErr } = await supabaseAdmin
            .from('profiles')
            .update({ role: 'admin', roles: ['admin', 'guru', 'bendahara'], name: 'Admin Madrasah' })
            .eq('id', adminGmailUser.id);

        if (profileErr) {
            console.error('Failed to update profile for admin@gmail.com:', profileErr);
        } else {
            console.log('Profile role updated successfully.');
        }
    } else {
        console.log('admin@gmail.com user not found in auth.');
    }

    // 2. Process bendahara@gmail.com
    const bendaharaUser = users.find(u => u.email === 'bendahara@gmail.com');
    if (bendaharaUser) {
        console.log('Updating password for bendahara@gmail.com...');
        const { error: updateAuthErr } = await supabaseAdmin.auth.admin.updateUserById(
            bendaharaUser.id,
            { password: 'admin123', user_metadata: { role: 'bendahara', name: 'PAK BENDAHARA' } }
        );
        if (updateAuthErr) {
            console.error('Failed to update auth password for bendahara@gmail.com:', updateAuthErr);
        } else {
            console.log('Auth password updated successfully.');
        }

        console.log('Ensuring profiles table role for bendahara@gmail.com...');
        const { error: profileErr } = await supabaseAdmin
            .from('profiles')
            .update({ role: 'bendahara', roles: ['bendahara'], name: 'PAK BENDAHARA' })
            .eq('id', bendaharaUser.id);

        if (profileErr) {
            console.error('Failed to update profile for bendahara@gmail.com:', profileErr);
        } else {
            console.log('Profile updated successfully.');
        }
    }

    // 3. Process admin@madrasah.com (Create if not exists)
    const adminMadrasahUser = users.find(u => u.email === 'admin@madrasah.com');
    if (!adminMadrasahUser) {
        console.log('Creating admin@madrasah.com user...');
        const { data: newUser, error: createErr } = await supabaseAdmin.auth.admin.createUser({
            email: 'admin@madrasah.com',
            password: 'admin123',
            email_confirm: true,
            user_metadata: { role: 'admin', name: 'Admin Madrasah' }
        });

        if (createErr) {
            console.error('Failed to create admin@madrasah.com:', createErr);
        } else if (newUser && newUser.user) {
            console.log('Created auth user successfully. ID:', newUser.user.id);
            // Trigger should automatically create profile, but let's upsert to be safe
            const { error: profileErr } = await supabaseAdmin
                .from('profiles')
                .upsert({
                    id: newUser.user.id,
                    name: 'Admin Madrasah',
                    role: 'admin',
                    roles: ['admin', 'guru', 'bendahara']
                });

            if (profileErr) {
                console.error('Failed to upsert profile for admin@madrasah.com:', profileErr);
            } else {
                console.log('Profile created successfully.');
            }
        }
    } else {
        console.log('admin@madrasah.com already exists. Updating password...');
        const { error: updateAuthErr } = await supabaseAdmin.auth.admin.updateUserById(
            adminMadrasahUser.id,
            { password: 'admin123', user_metadata: { role: 'admin', name: 'Admin Madrasah' } }
        );
        if (updateAuthErr) {
            console.error('Failed to update auth password for admin@madrasah.com:', updateAuthErr);
        } else {
            console.log('Auth password updated successfully.');
        }

        const { error: profileErr } = await supabaseAdmin
            .from('profiles')
            .update({ role: 'admin', roles: ['admin', 'guru', 'bendahara'], name: 'Admin Madrasah' })
            .eq('id', adminMadrasahUser.id);

        if (profileErr) {
            console.error('Failed to update profile for admin@madrasah.com:', profileErr);
        } else {
            console.log('Profile updated successfully.');
        }
    }

    console.log('\n--- Final Verification ---');
    const { data: profiles } = await supabaseAdmin.from('profiles').select('*');
    console.log('Profiles currently in DB:', profiles);
}

run();
