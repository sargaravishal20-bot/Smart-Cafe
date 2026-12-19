require("dotenv").config();
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Smart Cafe database...");

  // 1. Create Cafe Tables (for QR code scanning + 4-digit Table Code)
  const tables = [
    { tableNumber: "T1", label: "Window Table 1", tableCode: "4109" },
    { tableNumber: "T2", label: "Window Table 2", tableCode: "5284" },
    { tableNumber: "T3", label: "Center Booth 3", tableCode: "6392" },
    { tableNumber: "T4", label: "Garden Patio 4", tableCode: "7415" },
    { tableNumber: "T5", label: "Corner Lounge 5", tableCode: "8530" },
    { tableNumber: "T6", label: "Counter Seat 6", tableCode: "9641" },
  ];

  for (const table of tables) {
    await prisma.cafeTable.upsert({
      where: { tableNumber: table.tableNumber },
      update: { label: table.label, tableCode: table.tableCode },
      create: table,
    });
  }

  // 2. Create Categories
  const categoryNames = [
    { name: "Coffee & Beverages", sortOrder: 1 },
    { name: "Sandwiches & Snacks", sortOrder: 2 },
    { name: "Bakery & Desserts", sortOrder: 3 },
  ];

  const categoryMap = {};
  for (const cat of categoryNames) {
    const saved = await prisma.category.upsert({
      where: { name: cat.name },
      update: { sortOrder: cat.sortOrder },
      create: cat,
    });
    categoryMap[cat.name] = saved.id;
  }

  // 3. Create Menu Items + Add-ons (only if menu is currently empty to avoid overwriting edits)
  const existingCount = await prisma.menuItem.count();
  if (existingCount > 0) {
    console.log("Menu items already exist, skipping item seed.");
    return;
  }

  const menuItems = [
    {
      name: "Cold Coffee",
      description: "Chilled espresso blended with creamy milk and light foam.",
      price: 120,
      imageUrl: "https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?w=600&q=80",
      isVeg: true,
      isAvailable: true,
      categoryId: categoryMap["Coffee & Beverages"],
      addons: [
        { name: "Extra Chocolate", price: 30 },
        { name: "Ice Cream", price: 40 },
        { name: "Extra Shot", price: 25 },
      ],
    },
    {
      name: "Classic Cappuccino",
      description: "Rich espresso topped with steamed milk and thick microfoam.",
      price: 110,
      imageUrl: "https://images.unsplash.com/photo-1572442388796-11668a67e53d?w=600&q=80",
      isVeg: true,
      isAvailable: true,
      categoryId: categoryMap["Coffee & Beverages"],
      addons: [
        { name: "Extra Shot", price: 25 },
        { name: "Hazelnut Syrup", price: 30 },
        { name: "Oat Milk", price: 35 },
      ],
    },
    {
      name: "Masala Chai",
      description: "Freshly brewed Indian spiced tea with ginger and cardamom.",
      price: 60,
      imageUrl: "https://images.unsplash.com/photo-1561336313-0bd5e0b27ec8?w=600&q=80",
      isVeg: true,
      isAvailable: true,
      categoryId: categoryMap["Coffee & Beverages"],
      addons: [
        { name: "Extra Ginger", price: 10 },
      ],
    },
    {
      name: "Paneer Tikka Sandwich",
      description: "Grilled sourdough packed with spiced paneer, peppers, and mint mayo.",
      price: 160,
      imageUrl: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=600&q=80",
      isVeg: true,
      isAvailable: true,
      categoryId: categoryMap["Sandwiches & Snacks"],
      addons: [
        { name: "Extra Cheese", price: 30 },
        { name: "Peri-Peri Fries Side", price: 60 },
      ],
    },
    {
      name: "Smoked Chicken Club",
      description: "Toasted triple-decker sandwich with herb chicken, egg, and lettuce.",
      price: 210,
      imageUrl: "https://images.unsplash.com/photo-1550507992-eb63ffee0847?w=600&q=80",
      isVeg: false,
      isAvailable: true,
      categoryId: categoryMap["Sandwiches & Snacks"],
      addons: [
        { name: "Extra Cheese", price: 30 },
        { name: "Garlic Dip", price: 20 },
      ],
    },
    {
      name: "Loaded Peri-Peri Fries",
      description: "Crispy golden fries tossed in peri-peri spice with cheese drizzle.",
      price: 130,
      imageUrl: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=600&q=80",
      isVeg: true,
      isAvailable: true,
      categoryId: categoryMap["Sandwiches & Snacks"],
      addons: [
        { name: "Jalapenos", price: 20 },
        { name: "Extra Cheese Dip", price: 30 },
      ],
    },
    {
      name: "Warm Chocolate Brownie",
      description: "Fudgy dark chocolate brownie baked fresh every morning.",
      price: 140,
      imageUrl: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=600&q=80",
      isVeg: true,
      isAvailable: true,
      categoryId: categoryMap["Bakery & Desserts"],
      addons: [
        { name: "Vanilla Ice Cream Scoop", price: 45 },
        { name: "Hot Chocolate Fudge", price: 25 },
      ],
    },
    {
      name: "Butter Croissant",
      description: "Flaky French-style laminated pastry served warm with butter.",
      price: 95,
      imageUrl: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=600&q=80",
      isVeg: true,
      isAvailable: true,
      categoryId: categoryMap["Bakery & Desserts"],
      addons: [
        { name: "Nutella Drizzle", price: 35 },
      ],
    },
  ];

  for (const item of menuItems) {
    const { addons, ...itemData } = item;
    await prisma.menuItem.create({
      data: {
        ...itemData,
        addons: {
          create: addons,
        },
      },
    });
  }

  console.log("Seed completed successfully!");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
