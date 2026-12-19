This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Optional live AI and customer memory

The support chat keeps working with localized demo replies when no Groq key is configured. To enable live responses, copy `.env.example` to `.env.local` and set `GROQ_API_KEY` to a Groq API key. `GROQ_MODEL` can be changed to any chat-completions model enabled for your Groq account.

To enable persistent Hindsight memory as well, set `HINDSIGHT_API_KEY`. The default base URL is Hindsight Cloud (`https://api.hindsight.ai`); set `HINDSIGHT_BASE_URL` for another deployment. `HINDSIGHT_ID_SECRET` is optional and is used only to derive opaque, customer-specific memory-bank IDs; if omitted, the Hindsight key is used. Hindsight receives support message and reply text, but not the customer's phone number. Groq receives the current question and recent conversation context.

Keep all keys in server-side `.env.local` or your deployment's secret manager. Never expose them through `NEXT_PUBLIC_*`, commit them, or paste them into chat. Human assistance and live translation are still demo-only. The sample login/OTP and browser-stored history are not production authentication or storage; add real authentication, rate limiting, and privacy controls before exposing live API keys to public traffic.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
