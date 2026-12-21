# Store app (Android)

An Android app for the Shopify store. It has a native home bar (Home, The Kit, Our Story, Cart, Account), a splash screen, pull-to-refresh and an offline screen. UPI payments (GPay, PhonePe, Paytm), WhatsApp, phone and email links open in their own apps. Store pages, cart and checkout open inside the app, and any change you make in Shopify shows up in the app straight away.

## Change the name, domain or version

Everything you need is in **gradle.properties**:

| Setting | What it is |
|---|---|
| `APP_NAME` | Name under the icon on the phone |
| `STORE_URL` | Store address. Leave it on the myshopify address: it forwards to your real domain automatically. |
| `APP_ID` | Play Store ID. **Fix this before the first upload: it can never change after that.** |
| `VERSION_CODE` / `VERSION_NAME` | Increase both (e.g. 2 / 1.0.1) for every Play Store update |

## Build it on GitHub (free)

1. Put these files in a **private** GitHub repository (or ask Claude to push them for you).
2. Open the repo's **Actions** tab. The **Build app** workflow runs on every change.
3. When it shows a green tick, open the run, scroll to **Artifacts**, and download **test-apk**. Unzip it and install the `.apk` on your phone to try the app.

## Make the Play Store file (once)

1. In **Actions**, choose **Create upload key (run once)**, then **Run workflow**.
2. Download the artifact **upload-key-SAVE-THIS-SAFELY**. Keep a copy in Google Drive: if you lose it, you can't update the app.
3. In the repo, go to **Settings → Secrets and variables → Actions → New repository secret** and add four secrets. Copy the contents of each text file into its secret:
   - `KEYSTORE_BASE64`
   - `KEYSTORE_PASSWORD`
   - `KEY_ALIAS`
   - `KEY_PASSWORD`
4. Run **Build app** again. Download **play-store-bundle**. The `.aab` file inside is what you upload to the Google Play Console.

## Before publishing on Google Play

- Create a Google Play developer account ($25, one-time, with identity verification).
- Privacy policy link: `https://<your-domain>/pages/privacy-policy`
- Fill in the Data safety form: the app itself collects nothing; the store collects name, address, phone and email for orders.
- Product wording must make no cure or treatment claims; the same rules apply as on the website.
