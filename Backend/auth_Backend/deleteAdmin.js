import mongoose from 'mongoose';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Import your User model
import User from './models/User.js'; // Adjust the path to where your User model is defined

async function deleteUser(identifier) {
  // **SAFETY FEATURE: SIMULATION MODE**
  // Set this to `false` only when you are sure you want to delete
  const SIMULATION_MODE = true;

  try {
    console.log('🔗 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB successfully');

    // Use your static method to find the user
    const userToDelete = await User.findByEmailOrUsername(identifier);

    if (!userToDelete) {
      console.log('❌ No user found with that username or email.');
      await mongoose.connection.close();
      return;
    }

    // Display user info for confirmation
    console.log('\n📋 User Found:');
    console.log(`   User ID: ${userToDelete._id}`);
    console.log(`   Username: ${userToDelete.username}`);
    console.log(`   Email: ${userToDelete.email}`);
    console.log(`   User Type: ${userToDelete.userType}`);
    console.log(`   Full Name: ${userToDelete.fullName}`);
    console.log(`   Account Status: ${userToDelete.accountStatus}`);

    if (userToDelete.isAdmin()) {
      console.log(`   Admin Level: ${userToDelete.adminProfile?.adminLevel}`);
      console.log('   ⚠️  WARNING: This is an administrative account.');
    }

    // SIMULATION MODE CHECK
    if (SIMULATION_MODE) {
      console.log('\n🔒 SIMULATION MODE: User was NOT deleted.');
      console.log('   To perform actual deletion, set `SIMULATION_MODE = false` in the script.');
      await mongoose.connection.close();
      return;
    }

    // Perform the deletion
    const deletionResult = await User.deleteOne({ _id: userToDelete._id });

    if (deletionResult.deletedCount === 1) {
      console.log('\n✅ User successfully deleted from the database.');
    } else {
      console.log('\n❌ Unexpected error: User could not be deleted.');
    }

    await mongoose.connection.close();
    console.log('\n📤 Connection closed.');

  } catch (error) {
    console.error('❌ A critical error occurred:', error.message);
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.close();
    }
    process.exit(1);
  }
}

// Get the identifier from the command line argument
const userIdentifier = process.argv[2];

if (!userIdentifier) {
  console.error('❌ Error: Please provide a username or email as an argument.');
  console.log('   Usage: node deleteUser.js <username_or_email>');
  process.exit(1);
}

// Run the function
deleteUser(userIdentifier);