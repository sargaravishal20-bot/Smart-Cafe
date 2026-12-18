const { PrismaClient } = require("@prisma/client");

// Reuse one PrismaClient instance across the app
const prisma = new PrismaClient();

module.exports = prisma;
