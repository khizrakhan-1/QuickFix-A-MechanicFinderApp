import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User.js';

dotenv.config();

const seedAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Check if admin already exists
    const existingAdmin = await User.findOne({ 
      userType: 'admin', 
      email: 'mahnoormukhtar347@gmail.com'
    });

    if (existingAdmin) {
      console.log('Admin user already exists');
      process.exit(0);
    }

    // Create admin user
    const adminUser = await User.create({
      username: 'quickfixadmin',
      email: 'mahnoormukhtar347@gmail.com',
      password: 'mn347@M6',
      fullName: 'QuickFix Administrator',
      phone: '+923184891133',
      countryCode: 'PK',
      userType: 'admin',
      isEmailVerified: true,
      accountStatus: 'active',
      adminProfile: {
        adminLevel: 'super_admin',
        permissions: ['verify_mechanics', 'manage_users', 'view_reports', 'manage_content'],
        isActive: true,
        lastActivity: new Date()
      }
    });

    console.log('✅ Admin user created successfully:');
    console.log('   Email: mahnoormukhtar347@gmail.com');
    console.log('   Password: mn347@M6');
    console.log('   Please change the password after first login!');

    process.exit(0);
  } catch (error) {
    console.error('Error creating admin user:', error);
    process.exit(1);
  }
};

seedAdmin();