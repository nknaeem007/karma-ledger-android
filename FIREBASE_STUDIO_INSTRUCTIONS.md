# Getting Your Google Client ID & Fixing Sign-In Errors

To enable Google Sign-In and fix common errors, you need to create and correctly configure an OAuth 2.0 Client ID. Follow these steps carefully.

**Common Errors & Solutions:**
- `400: malformed_request`: Your Client ID is missing or not set in the `.env` file. (See Step 5)
- `400: redirect_uri_mismatch`: Your app's URL is not in the "Authorized redirect URIs". (See Step 3)
- `403: access_denied`: Your email is not added as a "Test User" while the app is in testing mode. (See Step 4)

---

### 1. Go to the Google Cloud Console Credentials Page

*   Open the [Google Cloud Console Credentials page](https://console.cloud.google.com/apis/credentials).
*   Make sure the correct project is selected at the top of the page.

### 2. Find or Create Your OAuth 2.0 Client ID

*   Look for an existing "Web application" Client ID in your list. If you have one, click the pencil icon to edit it.
*   If you don't have one, click **+ CREATE CREDENTIALS** at the top and select **OAuth client ID**.

### 3. Configure the Client ID (Fix for `redirect_uri_mismatch`)

This is the **most important step** for fixing redirect errors.

1.  **Application type:** Select **Web application**.
2.  **Name:** Give it a descriptive name, like `Karma Ledger Web App`.
3.  **Authorized JavaScript origins:** This tells Google which domains are allowed to *show* the sign-in pop-up.
    *   Click **+ ADD URI**.
    *   Enter `http://localhost:3000` (for local development).
    *   **IMPORTANT:** Find the URL you are currently using for this application (e.g., `https://studio--karma-ledger-2e96h.us-central1.hosted.app`) and add that as another URI.
4.  **Authorized redirect URIs:** This tells Google where it's safe to *send the user back to* after they sign in.
    *   Click **+ ADD URI**.
    *   Enter `http://localhost:3000`.
    *   **IMPORTANT:** Add the exact same application URL from the step above here as well (e.g., `https://studio--karma-ledger-2e96h.us-central1.hosted.app`).
5.  Click **SAVE**.

### 4. Add Yourself as a Test User (Fix for `access_denied`)

While your app is new, it's in "testing" mode. You must explicitly grant your own email address access.

1.  In the left-hand menu of the Google Cloud Console, go to **APIs & Services -> OAuth consent screen**.
2.  Look for the "Test users" section.
3.  Click **+ ADD USERS**.
4.  Enter your email address (`nknaeem007@gmail.com`).
5.  Click **SAVE**.

### 5. Get and Set Your Client ID (Fix for `malformed_request`)

*   Go back to the [Credentials page](https://console.cloud.google.com/apis/credentials).
*   Find your Client ID in the "OAuth 2.0 Client IDs" section. It will look like `123456...apps.googleusercontent.com`.
*   Click the copy icon next to it.
*   Go back to your application code and open the `.env` file.
*   Paste your copied Client ID after the equals sign:
  ```
  NEXT_PUBLIC_GOOGLE_CLIENT_ID=123456...apps.googleusercontent.com
  ```

### 6. Publish Your App (The Final Step)

Before your app can be used by the general public, you need to publish your OAuth Consent Screen.

1.  Go back to the **OAuth consent screen** page.
2.  Under "Publishing status," you will see it says "Testing." Click the **"PUBLISH APP"** button.
3.  Google will ask you to confirm. It will also warn you that if your app uses sensitive scopes (which it does for Google Drive), it may need to be verified later. Click **"CONFIRM"**.

After publishing, your app will be live. Note that users might see an "unverified app" warning until you complete Google's optional verification process, which is normal.

### 7. Restart Your App

*   This step is crucial. Find a "Restart", "Rebuild", or "Stop/Start" button in your development environment to restart the server.

After following all these steps, Google Sign-In should work without any errors.

---

## Enabling Cloud Firestore (Your Database)

If you see errors about "Could not reach Cloud Firestore backend", it's likely because you haven't enabled the database in your Firebase project yet.

### 1. Go to the Firestore Database section

*   Open the [Firestore Database page](https://console.firebase.google.com/project/_/firestore) in the Firebase Console.
*   Make sure the correct project is selected.

### 2. Create Your Database

1.  Click the **"Create database"** button.
2.  You'll be asked to choose a mode. Select **"Start in production mode"**. This is more secure and is the right choice for this app. Click **"Next"**.
3.  You'll be asked to choose a location for your data. Pick a location that is geographically closest to you or your users to reduce latency.
4.  Click **"Enable"**.

It may take a minute or two for the database to be provisioned. Once it's ready, your application should be able to connect to it automatically.
