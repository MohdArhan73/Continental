# Node.js + MySQL Backend (XAMPP)

## Quick Start

1. Start **Apache** and **MySQL** in XAMPP.
2. Import `database.sql` in phpMyAdmin (`http://localhost/phpmyadmin`).
3. Rename `example.env` to `.env` (update credentials if needed).
4. Install dependencies:
   ```bash
   npm install
   ```
5. Start the server:
   ```bash
   npm start
   ```
6. Test the API:
   `GET http://localhost:3000/api/users`
