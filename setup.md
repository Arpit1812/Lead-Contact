# Backend Setup Guide

This guide will help you set up the Lead Contact backend API.

## Prerequisites

- Node.js 20 or higher
- PostgreSQL database (Neon recommended)
- Google Cloud Project with OAuth credentials
- (Optional) Trigger.dev account for background job processing

## Installation Steps

### 1. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your credentials:

```bash
cp .env.example .env
```

Edit `.env` with your actual values. See `.env.example` for required variables.

### 4. Set Up PostgreSQL (Neon)

Set `DATABASE_URL` in `.env`:

```bash
DATABASE_URL=postgresql://neondb_owner:npg_c28PIlgKkxZV@ep-fancy-sky-an8btit2-pooler.c-6.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require
```

Then sync schema:

```bash
npm run prisma:generate
npm run prisma:push
```

### 5. Set Up Google OAuth

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Enable Gmail API
4. Create OAuth 2.0 credentials:
   - Go to "APIs & Services" > "Credentials"
   - Click "Create Credentials" > "OAuth client ID"
   - Choose "Web application"
   - Add authorized redirect URIs (e.g., `http://localhost:8000/api/oauth/callback/google`)
5. Copy Client ID and Client Secret to `.env`

### 6. (Optional) Set Up Google Generative AI

If you want to use AI features:

1. Enable Generative AI API in Google Cloud Console
2. Create an API key
3. Add `GOOGLE_GENERATIVE_AI_API_KEY` to `.env`

### 7. (Optional) Set Up Trigger.dev

If you want background job processing:

1. Sign up at [Trigger.dev](https://trigger.dev)
2. Create a new project
3. Get your API key and project ID
4. Add `TRIGGER_API_KEY` and update `TRIGGER_API_URL` in `.env`

## Running the Application

### Development Mode

```bash
npm run dev
```

The API will be available at:
- API: http://localhost:8000

### Production Mode

```bash
npm run build
npm start
```

## Project Structure

```
backend/
├── prisma/                 # SQL schema
├── src/
│   ├── app.ts             # Express app + routes
│   ├── db.ts              # Prisma client setup
│   ├── user.ts            # User header middleware
│   └── server.ts          # Runtime entry point
└── tests/                  # Jest + Supertest tests
```

## API Endpoints

### Authentication
- `POST /api/auth/sign-up/email` - Better Auth email/password sign up
- `POST /api/auth/sign-in/email` - Better Auth email/password sign in
- `POST /api/auth/sign-out` - Better Auth sign out
- `GET /api/auth/session` - Better Auth current session
- `GET /api/me` - Backend user/session view used by app routes
- `GET /api/providers/google/url` - Generate Google OAuth URL (requires session)
- `GET /api/oauth/callback/google` - OAuth callback and provider token storage

### Providers
- `GET /api/providers` - List all providers
- `POST /api/providers` - Add a provider
- `DELETE /api/providers/{id}` - Remove a provider

### Contacts
- `GET /api/contacts` - List contacts
- `POST /api/contacts` - Create contact
- `GET /api/contacts/by-source/{source}` - Get contacts by CSV source
- `DELETE /api/contacts/{id}` - Delete contact

### Templates
- `GET /api/templates` - List templates
- `POST /api/templates` - Create template
- `GET /api/templates/{id}` - Get template
- `PUT /api/templates/{id}` - Update template
- `DELETE /api/templates/{id}` - Delete template

### Campaigns
- `GET /api/campaigns` - List campaigns
- `POST /api/campaigns` - Create campaign
- `GET /api/campaigns/{id}` - Get campaign details
- `PUT /api/campaigns/{id}` - Update campaign

### Prompts
- `GET /api/prompts` - List prompts
- `POST /api/prompts` - Create prompt
- `PUT /api/prompts/{id}` - Update prompt
- `DELETE /api/prompts/{id}` - Delete prompt

### Calendar
- `GET /api/calendar/availability` - Get calendar availability
- `POST /api/calendar/book` - Book a meeting

## Testing

### Health Check

```bash
curl http://localhost:8000/health
```

### Test Authentication Flow

1. Create account:
   ```bash
   curl -X POST http://localhost:8000/api/auth/sign-up/email \
     -H "Content-Type: application/json" \
     -d '{"email":"test@example.com","password":"Passw0rd!","name":"Test User"}'
   ```
2. Sign in and keep cookie/session.
3. Open `http://localhost:8000/api/providers/google/url` to get OAuth URL.
4. Complete OAuth flow and verify callback is received at `/api/oauth/callback/google`.

## Troubleshooting

### Database Connection Issues

- Verify `DATABASE_URL` is valid
- Ensure Neon DB is reachable from your network
- Run `npm run prisma:push` after schema changes

### OAuth Issues

- Verify redirect URI matches Google Cloud Console settings
- Check that Gmail API is enabled
- Ensure OAuth consent screen is configured

### Better Auth Issues

- Ensure `BETTER_AUTH_SECRET` is set (at least 32 random characters)
- Ensure `BETTER_AUTH_URL` matches your backend origin (e.g., `http://localhost:8000`)
- Ensure `FRONTEND_URL` is present in trusted origins

### Import Errors

- Ensure virtual environment is activated
- Run `pip install -r requirements.txt` again
- Check Python version compatibility

## Environment Variables

See `.env.example` for all required and optional environment variables.

## Additional Resources

- [Express Documentation](https://expressjs.com/)
- [Prisma Documentation](https://www.prisma.io/docs)
- [Google OAuth Documentation](https://developers.google.com/identity/protocols/oauth2)
