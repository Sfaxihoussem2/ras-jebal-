# RAS JEBEL DIGITAL — Laptop Installation

## Requirements

Install Node.js 22 or newer, Git, and pnpm:

```bash
npm install --global pnpm
```

Verify:

```bash
node --version
pnpm --version
```

## 1. Extract the ZIP

Extract this project to a folder such as `rasjebel` and open a terminal in that folder.

## 2. Install dependencies

```bash
pnpm install
```

## 3. Configure MySQL

Create a MySQL database named `rasjebel`, then create a `.env` file in this project folder:

```env
DATABASE_URL=mysql://USERNAME:PASSWORD@127.0.0.1:3306/rasjebel
PORT=3000
NODE_ENV=development
```

Replace `USERNAME` and `PASSWORD` with your MySQL credentials.

## 4. Create tables and import data

```bash
pnpm db:push
pnpm db:seed
```

The included public snapshot contains 175 businesses, 23 products, 62 services, and 54 catalogues.

## 5. Start the application

```bash
pnpm dev
```

Open http://localhost:3000 in your browser.

Health check: http://localhost:3000/api/health

## Production build

```bash
pnpm build
pnpm start
```

## Useful checks

```bash
pnpm check
pnpm test
```

## Important

Do not share your `.env` file. It contains your database password. The ZIP intentionally excludes `node_modules`, build output, Git metadata, and environment files so the archive stays portable and safe to share.
