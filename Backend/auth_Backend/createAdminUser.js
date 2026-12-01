import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';

// Load environment variables
dotenv.config();

// Import your User model (ensure the path is correct)
import User from './models/User.js'; // Adjust the path to where your User model is defined

async function createAdminUser(userData) {
  try {
    console.log('🔗 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB successfully');

    // Check if a user with the same username or email already exists
    const existingUser = await User.findByEmailOrUsername(userData.email) || await User.findByEmailOrUsername(userData.username);
    
    if (existingUser) {
      console.log('❌ A user with that email or username already exists.');
      console.log(`   Email: ${existingUser.email}, Username: ${existingUser.username}`);
      await mongoose.connection.close();
      return;
    }

    // Create the new admin user using the User model
    // The pre-save middleware will automatically hash the password
    const newAdmin = new User({
      username: userData.username,
      email: userData.email,
      password: userData.password, // Will be hashed by the pre('save') hook
      fullName: userData.fullName,
      phone: userData.phone,
      countryCode: userData.countryCode || 'PK',
      userType: 'admin',
      accountStatus: 'active',
      isEmailVerified: true,
      adminProfile: {
        adminLevel: userData.adminLevel || 'admin',
        permissions: userData.permissions || ['manage_users', 'view_reports'],
        isActive: true,
        lastActivity: new Date()
      }
    });

    // Save the new user to the database
    await newAdmin.save();
    console.log('✅ Admin user created successfully!');
    console.log(`   Username: ${newAdmin.username}`);
    console.log(`   Email: ${newAdmin.email}`);
    console.log(`   Admin Level: ${newAdmin.adminProfile.adminLevel}`);

    await mongoose.connection.close();
    console.log('📤 Connection closed.');

  } catch (error) {
    console.error('❌ Error creating admin user:', error.message);
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.close();
    }
    process.exit(1);
  }
}

// Define the admin user details here
const adminUserData = {
  username: 'quickfix_superadmin', // Choose a unique username
  email: 'mahnoorrajpout347@gmail.com', // Choose a unique email
  password: 'mn347@M6', // Will be hashed. Change this immediately after first login!
  fullName: 'QuickFix Super Administrator',
  phone: '0184891133',
  countryCode: 'PK',
  adminLevel: 'super_admin', // 'super_admin', 'admin', or 'moderator'
  permissions: ['verify_mechanics', 'manage_users', 'view_reports', 'manage_content'] // Choose from enum
};

// Run the function
createAdminUser(adminUserData);