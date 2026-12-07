This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

Para personalizar la pantalla de inicio, define `APP_OWNER_NAME` en las variables de entorno de cada despliegue. En desarrollo local puedes añadirla a `.env.local`.

```dotenv
APP_OWNER_NAME="María López"
```

La pantalla muestra «Gestión de finanzas familiares de María López». Si la variable está vacía o sin definir, muestra «Gestión de finanzas familiares».

Exporta `DATABASE_URL` con la conexión a PostgreSQL y ejecuta `npm run db:migrate` antes de iniciar la aplicación. Si tienes la variable en `.env`, puedes ejecutar `node --env-file=.env node_modules/drizzle-kit/bin.cjs migrate` con Node 20 o posterior.

Al abrir Family Expenses por primera vez, elige o genera la contraseña familiar y selecciona la moneda por defecto (soles peruanos, dólares estadounidenses o euros). Guarda la contraseña en tu gestor de contraseñas. Family Expenses guarda el hash y la moneda en PostgreSQL. Si la instancia contiene datos o se va a publicar, completa este paso con acceso privado antes de abrirla al público, ya que el primer visitante puede configurar la contraseña.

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

You can start editing the page by modifying `app/page.js`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
