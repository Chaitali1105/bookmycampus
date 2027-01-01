const express = require('express');
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const db = require('../db');

const token = ({id,name,role})=>require('jsonwebtoken').sign({id,name,role},process.env.SESSION_SECRET,{expiresIn:'8h'});
const router = express.Router();

// Admin secret key - only known to authorized administrators
const ADMIN_SECRET_KEY = process.env.ADMIN_SECRET_KEY;

// Register endpoint
router.post('/register', async (req, res) => {
    try {
        const { name, email, password, role, secretKey } = req.body;

        // Validate fields
        if (!name || !email || typeof password!=='string' || password.length<8 || !role) {
            return res.status(400).json({ 
                success: false, 
                message: 'All fields are required' 
            });
        }

        // Validate role
        const validRoles = ['admin', 'student', 'faculty'];
        if (!validRoles.includes(role)) {
            return res.status(400).json({ 
                success: false, 
                message: 'Invalid role selected' 
            });
        }

        if(role==='faculty' && (!process.env.FACULTY_SECRET_KEY||secretKey!==process.env.FACULTY_SECRET_KEY))
            return res.status(403).json({message:'A faculty invitation key is required'});
        // Validate admin secret key
        if (role === 'admin') {
            if (!ADMIN_SECRET_KEY || !secretKey || secretKey !== ADMIN_SECRET_KEY) {
                return res.status(403).json({
                    success: false,
                    message: 'Invalid admin secret key. Contact the system administrator.'
                });
            }
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ 
                success: false, 
                message: 'Invalid email format' 
            });
        }

        // Check if email already exists
        const [existingUsers] = await db.query(
            'SELECT id FROM users WHERE email = ?',
            [email]
        );

        if (existingUsers.length > 0) {
            return res.status(409).json({ 
                success: false, 
                message: 'Email already registered' 
            });
        }

        // Hash password
        const saltRounds = 10;
        const password_hash = await bcrypt.hash(password, saltRounds);

        // Insert user into database
        await db.query(
            'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
            [name, email, password_hash, role]
        );

        res.status(201).json({ 
            success: true, 
            message: 'Registration successful' 
        });

    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Server error during registration' 
        });
    }
});

// Login endpoint
router.post('/login', async (req, res) => {
    try {
        const { email, password, secretKey } = req.body;

        // Validate fields
        if (!email || !password) {
            return res.status(400).json({ 
                success: false, 
                message: 'Email and password are required' 
            });
        }

        // Find user by email
        const [users] = await db.query(
            'SELECT id, name, email, password_hash, role FROM users WHERE email = ?',
            [email]
        );

        if (users.length === 0) {
            return res.status(401).json({ 
                success: false, 
                message: 'Invalid email or password' 
            });
        }

        const user = users[0];

        // Compare password
        const passwordMatch = await bcrypt.compare(password, user.password_hash);

        if (!passwordMatch) {
            return res.status(401).json({ 
                success: false, 
                message: 'Invalid email or password' 
            });
        }

        // Validate admin secret key for admin users
        if (user.role === 'admin') {
            if (!ADMIN_SECRET_KEY || !secretKey || secretKey !== ADMIN_SECRET_KEY) {
                return res.status(403).json({
                    success: false,
                    message: 'Admin secret key is required and must be correct to login as admin.'
                });
            }
        }

        // Return user info (excluding password hash)
        res.status(200).json({ 
            success: true, 
            message: 'Login successful',
            user: {
                token: token(user),
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Server error during login' 
        });
    }
});

// Google Login endpoint
router.post('/google-login', async (req, res) => {
    try {
        const access=req.body.accessToken;
        if(typeof access!=='string'||!access) return res.sendStatus(401);
        const info=await fetch('https://oauth2.googleapis.com/tokeninfo?access_token='+encodeURIComponent(access),{signal:AbortSignal.timeout(8000)});
        const data=await info.json();
        if(!info.ok||(data.aud||data.audience||data.issued_to)!=='318187560137-4s1i592vrd241ct8ctb8ueakpum270ei.apps.googleusercontent.com') return res.sendStatus(401);
        const profile=await fetch('https://www.googleapis.com/oauth2/v3/userinfo',{headers:{Authorization:'Bearer '+access},signal:AbortSignal.timeout(8000)});
        const {email,name,email_verified}=await profile.json();
        if(!profile.ok||email_verified!==true)return res.sendStatus(401);
        
        if (!email || !name) {
            return res.status(400).json({ success: false, message: 'Email and name are required' });
        }

        // Check if user exists
        let [users] = await db.query('SELECT id, name, email, role FROM users WHERE email = ?', [email]);
        
        let user;
        if (users.length === 0) {
            // Register new user from Google
            const dummyPassword = await bcrypt.hash(crypto.randomUUID(), 10);
            const userRole = 'student'; // default to student
            
            const [result] = await db.query(
                'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
                [name, email, dummyPassword, userRole]
            );
            
            user = {
                id: result.insertId,
                name,
                email,
                role: userRole
            };
        } else {
            user = users[0];
            if(user.role==="admin")return res.sendStatus(403);
        }

        res.status(200).json({ 
            success: true, 
            message: 'Google Login successful',
            user: {...user,token:token(user)}
        });
    } catch (error) {
        console.error('Google Login error:', error);
        res.status(500).json({ success: false, message: 'Server error during Google login' });
    }
});

module.exports = router;
