# Getting Your Google Client ID & Fixing Sign-In Errors

To enable Google Sign-In and fix common errors like `400: malformed_request` or `400: redirect_uri_mismatch`, you need to create and correctly configure an OAuth 2.0 Client ID.

Follow these steps carefully:

### 1. Go to the Google Cloud Console

*   Open the [Google Cloud Console Credentials page](https://console.cloud.google.com/apis/credentials).
*   Make sure the correct project is selected at the top of the page. If you've been using Firebase, this should be the same project.

### 2. Find or Create Your OAuth 2.0 Client ID

*   Look for an existing "Web application" Client ID in your list. If you have one, click the pencil icon to edit it.
*   If you don't have one, click **+ CREATE CREDENTIALS** at the top and select **OAuth client ID**.

### 3. Configure the Client ID

You will be taken to a configuration screen. Fill it out as follows:

1.  **Application type:** Select **Web application**.
2.  **Name:** Give it a descriptive name, like `Karma Ledger Web App`.

3.  **Authorized JavaScript origins:** This section is for security. It tells Google which domains are allowed to show the sign-in pop-up.
    *   Click **+ ADD URI**.
    *   Enter `http://localhost:3000` (for standard local development).
    *   **IMPORTANT:** Find the URL you are currently using for this application (it might be in your browser's address bar) and add that as another URI. It might be different from `localhost:3000`.

4.  **Authorized redirect URIs:** This is the **most important step** for fixing the `redirect_uri_mismatch` error. This tells Google where it's safe to send the user back to after they sign in.
    *   Click **+ ADD URI**.
    *   Enter `http://localhost:3000`.
    *   **IMPORTANT:** Add the exact same application URL from step 3 here as well. The URLs in both the "origins" and "redirect URIs" lists should usually be the same.

5.  Click **SAVE**.

### 4. Get Your Client ID

*   After saving, you'll be taken back to the credentials list. Find your Client ID in the "OAuth 2.0 Client IDs" section.
*   It will look something like `1234567890-abcdefghijklmnopqrstuvwxyz.apps.googleusercontent.com`.
*   Click the copy icon next to it.

### 5. Add the Client ID to Your Project

*   Go back to your application code.
*   Open the `.env` file in the root of your project.
*   Paste your copied Client ID directly after the equals sign. The line should now look like this:

  ```
  NEXT_PUBLIC_GOOGLE_CLIENT_ID=1234567890-abcdefghijklmnopqrstuvwxyz.apps.googleusercontent.com
  ```

### 6. Restart Your App

*   This step is crucial after changing the `.env` file or your Google Console settings.
*   Find a "Restart", "Rebuild", or "Stop/Start" button in your development environment to restart the server. If you are running locally in a terminal, stop the server with `Ctrl + C` and start it again with `npm run dev`.

The Google Sign-In should now work without any `400` errors.