#### Project: QuickFix - A Mechanic Finder App ####


*** Getting Started ***


> **Note**: Make sure you have completed the [Set Up Your Environment](https://reactnative.dev/docs/set-up-your-environment) guide before proceeding.


*** Step 1. Overview ***


QuickFix is a cross-platform mobile application developed using *** React Native (frontend) ***, *** Node.js/Express (backend) ***, and *** MongoDB (database)***.
The app helps users find nearby mechanics in case of vehicle breakdown, book services, and make secure payments via Stripe.
It supports three roles:
1. Admin: Manages users/customers and mechanics.
2. Mechanic: Provides services and manages bookings.
3. Customer/User: Finds mechanics, requests services, and makes payments.


*** Step 2. Software Requirements ***


1. Node.js (v18+ recommended)

2. npm (comes with Node.js)

3. MongoDB (local or cloud e.g., MongoDB Atlas)

4. React Native CLI

5. Android Studio (for Android emulator) OR a physical Android device

6. Stripe account (for test mode payments)

7. VS Code


*** Step 3. Global Dependencies (before running project) ***

1. Install React Native CLI globally (if not installed):

    npm install -g react-native-cli

2. Install Android Studio and SDK tools (set PATH for adb).

3. Install MongoDB (if examiner runs it locally).


*** Step 4. Installation & Configuration ***


1. Download the project or Extract the Project.

2. Connect an Android device via USB/ Wireless Debugging or start an emulator.

3. Open VS code.

4. From the menu, select*File Open*, then select the extracted project folder.

5. For Backend Setup run the following command from the root of your React Native project.

    cd QuickFix/Backend

    npm install

6. Create .env File (inside Backend folder) with:

    PORT=5000
    MONGO_URI=mongodb://localhost:27017/quickfix
    JWT_SECRET=yourSecretKey
    STRIPE_SECRET_KEY=yourStripeSecretKey

7. Run the Backend Server 

    npm start

8. For Frontend Setup run the following command from the root of your React Native project 

    cd Frontend

    npm install

9. To Start Metro run following command in one terminal.

    npx react-native start 

10. Build and run your app run following command in another terminal.

    npx react-native run-android 

11. Database Setup (MongoDB)

    # If using local MongoDB

    - Import Database/quickfix_db_dump.json (or .bson) into MongoDB.

    # If using MongoDB Atlas

    - mongodb+srv://username:password@cluster0.mongodb.net/quickfix

    - Update MONGO_URI in .env with your Atlas connection string.

If everything is set up correctly, you should see your new app running in the Android Emulator, iOS Simulator, or your connected device.

## Congratulations!
You've successfully run your React Native App. 


*** Step 5. How to Use the Project ***


Login as 
- User
- Mechanic  
- Admin depending on credentials.


*** Step 6. Stripe Test Payment ***


For testing payments, use the following test card:

- Card Number: 4242 4242 4242 4242

- Expiry: 12/34

- CVC: 123

- ZIP: 12345


# Troubleshooting


If you're having issues getting the above steps to work, see the [Troubleshooting](https://reactnative.dev/docs/troubleshooting) page.



# Learn More


To learn more about React Native, take a look at the following resources:

- [React Native Website](https://reactnative.dev) - learn more about React Native.
- [Getting Started](https://reactnative.dev/docs/environment-setup) - an **overview** of React Native and how setup your environment.
- [Learn the Basics](https://reactnative.dev/docs/getting-started) - a **guided tour** of the React Native **basics**.
- [Blog](https://reactnative.dev/blog) - read the latest official React Native **Blog** posts.
- [`@facebook/react-native`](https://github.com/facebook/react-native) - the Open Source; GitHub **repository** for React Native.
# QuickFix-A-MechanicFinderApp
