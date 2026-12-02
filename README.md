# Victoria Creation — full-stack handmade art storefront

A React + Vite storefront with a Node/Express API, MongoDB persistence, Cloudinary image storage, owner authentication, order management and automatic owner email notifications.

## What is included

- Public storefront and responsive product collection
- Custom order form with customer contact and full delivery address
- Optional customer reference photo upload
- Owner-only login using a server-side bcrypt password hash and an HttpOnly session cookie
- Dashboard metrics: total orders, pending/in-progress, completed and payments received
- Product create/edit/delete tools; delete confirmation
- Four order stages: Pending, In Progress, Completed, Delivered
- MongoDB storage for products, owner account and orders
- Signed Cloudinary uploads (API secret remains on the backend)
- Automatic email notification from the backend when a new order is saved

## Requirements

Install Node.js 20 LTS or newer. You also need a MongoDB database, a Cloudinary account, and an SMTP email account. You can run the app locally without Cloudinary/email configured, but image uploads and email notifications require those services.

## 1. Create MongoDB database

1. Open https://www.mongodb.com/atlas/database and create a free cluster.
2. In **Database Access**, create a database user and password. This is separate from your MongoDB website login.
3. In **Network Access**, add your current IP address. For local development, avoid opening access to everyone unless you understand the security implications.
4. Choose **Connect → Drivers → Node.js** and copy the connection string.
5. Replace the username, password and cluster host. Add `/victoria_creation` as the database name, for example:

   `mongodb+srv://DB_USER:DB_PASSWORD@cluster0.xxxxx.mongodb.net/victoria_creation?retryWrites=true&w=majority`

   URL-encode special characters in the database password.

## 2. Create Cloudinary account

1. Sign up at https://cloudinary.com/.
2. Open the Cloudinary Console / Dashboard.
3. Copy **Cloud name**, **API Key**, and **API Secret**.
4. Put all three values in `server/.env` (never put the API Secret in frontend code or share it publicly).
5. The backend creates short-lived signed upload requests. Product and customer reference images are stored in the `victoria-creation` folder tree.

## 3. Configure email notifications

The project uses SMTP via Nodemailer. For Gmail:

1. Turn on 2-Step Verification on the Google account used by the studio.
2. Create an App Password from Google Account → Security → 2-Step Verification → App passwords (if available for your account).
3. Use that 16-character App Password as `SMTP_PASS`; do not use your normal Gmail password.
4. Set `SMTP_USER` to the sending Gmail address and `OWNER_NOTIFICATION_EMAIL` to the inbox that should receive new-order alerts. They can be different addresses.

For another email provider, use its SMTP host, port and TLS settings. The customer email is set as `Reply-To` so you can reply directly.

## 4. Configure environment variables

Copy `server/.env.example` to `server/.env` and fill in:

- `MONGODB_URI`
- `JWT_SECRET` — use a long random secret (32+ characters). Example generator in PowerShell: `-join ((1..48) | ForEach-Object { [char](Get-Random -Minimum 33 -Maximum 127) })`
- Cloudinary credentials
- SMTP credentials and owner notification inbox

For local development, keep `CLIENT_URL=http://localhost:5173` and `COOKIE_SECURE=false`. Do not commit `.env` to Git.

Optional: create `client/.env` with `VITE_API_URL=http://localhost:5000/api` if your API runs somewhere else. Only public URLs belong in `VITE_` variables.

## 5. Install and run

Open a terminal in the project root (`victoria-creation`) and run:

```bash
npm install
npm install --prefix server
npm install --prefix client
```

Create the owner account (the command prompts you for the email and password; no default password is built into the app):

```bash
npm run create-owner --prefix server
```

Start frontend and backend together:

```bash
npm run dev
```

Open http://localhost:5173. The backend health check is http://localhost:5000/api/health.

### Windows PowerShell directory check

Make sure your terminal is in the folder that contains the root `package.json`. You can check with:

```powershell
Get-Location
Get-ChildItem package.json
```

If you extracted the ZIP into a nested folder, `cd` into the inner `victoria-creation` folder that contains `package.json` before running npm commands.

## 6. Owner login

1. Run the `create-owner` command in step 5.
2. Enter the owner email and a strong password of at least 12 characters.
3. Open the storefront and click the lock icon in the top-right corner.
4. Sign in with the same email and password.

To change the password, run the create-owner command again using the same email and the new password. The password is stored as a bcrypt hash in MongoDB.

## 7. Order and earnings behavior

- Orders are saved in MongoDB before the email is attempted.
- The owner receives an email with order number, customer details, address, item, customization and reference image link.
- If SMTP is not configured or mail delivery fails, the order is still saved; the customer sees a notice that the studio email notification could not be sent. Check server logs and SMTP settings.
- `Earnings received` is the sum of the **amount received** field. New orders start at ₹0 received. In the Orders view, edit the Received amount for an order and move focus away from the field to save it.
- Product prices are indicative quotes; confirm custom-order pricing with the customer before accepting payment.

## 8. Deploying online

Deploy the frontend and backend separately (for example, a static frontend host plus a Node host). Use a managed MongoDB Atlas database and production Cloudinary/SMTP credentials.

For production:

- Set `CLIENT_URL` to the exact HTTPS frontend origin.
- Set `COOKIE_SECURE=true` and serve the API over HTTPS.
- Configure the frontend `VITE_API_URL` to the deployed API URL.
- If frontend and API use different sites/domains, cookie `SameSite` and CORS settings may need to be changed to `SameSite=None; Secure` and exact allowed origins. Keep credentials enabled and never use wildcard CORS with cookies.
- Add a CSRF protection strategy before accepting authenticated state-changing requests cross-site.
- Use strong unique secrets, backups, and a dedicated studio email account.
- Restrict upload formats/size in your Cloudinary account and periodically review uploaded assets.

## Project structure

```text
victoria-creation/
  client/                 React + Vite storefront and owner dashboard
  server/                 Express API
    src/models/           MongoDB models
    src/routes/           auth, products, orders, upload-signature routes
    src/middleware/       owner authentication
    src/utils/            email notification helper
    src/scripts-create-owner.js
  server/.env.example
  README.md
```

## Troubleshooting

- **MongoDB connection error:** verify the Atlas user/password, URL-encode special characters, and allow your current IP in Network Access.
- **Owner login fails:** run `npm run create-owner --prefix server` and use the exact email/password you entered.
- **Image upload error:** verify Cloudinary cloud name, API key and API secret in `server/.env`.
- **Email not arriving:** check spam, SMTP host/port, Gmail App Password, and `OWNER_NOTIFICATION_EMAIL`; inspect backend terminal output.
- **npm ENOENT:** run npm from the directory containing the relevant `package.json`.

This is a practical starter implementation. Before taking real customer payments or launching publicly, add payment processing, privacy/terms pages, CSRF protection, stronger upload validation, backups, monitoring and a production deployment review.
