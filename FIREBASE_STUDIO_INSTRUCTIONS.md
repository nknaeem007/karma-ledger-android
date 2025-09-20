# Getting Your Google Client ID

To fix the `400: malformed_request` error and enable Google Sign-In for features like Google Drive backup, you need to create an OAuth 2.0 Client ID and add it to your project.

Follow these steps carefully:

### 1. Go to the Google Cloud Console

- Open the [Google Cloud Console Credentials page](https://console.cloud.google.com/apis/credentials).
- Make sure the correct project is selected at the top of the page. If you've been using Firebase, this should be the same project.

### 2. Create OAuth 2.0 Client ID

- Click the **+ CREATE CREDENTIALS** button at the top of the page.
- Select **OAuth client ID** from the dropdown menu.

### 3. Configure the Client ID

You will be taken to a configuration screen. Fill it out as follows:

1.  **Application type:** Select **Web application**.
2.  **Name:** Give it a descriptive name, like `Karma Ledger Web App`.

3.  **Authorized JavaScript origins:** This is the most important step for fixing the error. You need to tell Google which URLs are allowed to make authentication requests.
    - Click **+ ADD URI**.
    - Enter `http://localhost:3000` (for running the app locally).
    - If you have deployed your app, you will also need to add its live URL here.

4.  **Authorized redirect URIs:** While often handled automatically by the library for pop-up sign-ins, it's good practice to add your origins here as well.
    - Click **+ ADD URI**.
    - Enter `http://localhost:3000`.

5.  Click **CREATE**.

### 4. Get Your Client ID

- A pop-up will appear showing you **Your Client ID**. It will look something like `1234567890-abcdefghijklmnopqrstuvwxyz.apps.googleusercontent.com`.
- Click the copy icon next to it.

### 5. Add the Client ID to Your Project

- Go back to your application code.
- Open the `.env` file in the root of your project.
- You will see a line that looks like this: `NEXT_PUBLIC_GOOGLE_CLIENT_ID=`
- Paste your copied Client ID directly after the equals sign. The line should now look like this:

  ```
  NEXT_PUBLIC_GOOGLE_CLIENT_ID=1234567890-abcdefghijklmnopqrstuvwxyz.apps.googleusercontent.com
  ```

### 6. Restart Your App

- Stop your development server if it's running.
- Restart it (`npm run dev`).

The Google Sign-In should now work without the `400` error. This is because your app is now sending a valid, registered Client ID to Google, and Google recognizes `http://localhost:3000` as an authorized origin for that ID.
