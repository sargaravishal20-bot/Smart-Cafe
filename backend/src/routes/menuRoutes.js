const express = require("express");
const prisma = require("../config/db");
const { requireStaff } = require("../middleware/auth");
const { AppError, asyncHandler } = require("../middleware/errorHandler");

const router = express.Router();

// GET /api/categories - List all categories
router.get(
  "/categories",
  asyncHandler(async (req, res) => {
    const categories = await prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    });
    res.json({ success: true, data: categories });
  })
);

// POST /api/categories - Create category (Staff/Admin)
router.post(
  "/categories",
  requireStaff,
  asyncHandler(async (req, res) => {
    const name = String(req.body.name || "").trim();
    const sortOrder = Number(req.body.sortOrder || 0);

    if (!name) {
      throw new AppError("Category name is required.", 400);
    }

    const category = await prisma.category.create({
      data: { name, sortOrder },
    });

    res.status(201).json({ success: true, data: category });
  })
);

// PATCH /api/categories/:id - Update category (Staff/Admin)
router.patch(
  "/categories/:id",
  requireStaff,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const name = String(req.body.name || "").trim();
    const sortOrder = req.body.sortOrder !== undefined ? Number(req.body.sortOrder) : undefined;

    if (!name) {
      throw new AppError("Category name is required.", 400);
    }

    const updated = await prisma.category.update({
      where: { id },
      data: { name, ...(sortOrder !== undefined ? { sortOrder } : {}) },
    });

    res.json({ success: true, data: updated });
  })
);

// DELETE /api/categories/:id - Delete category (Staff/Admin)
router.delete(
  "/categories/:id",
  requireStaff,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const itemCount = await prisma.menuItem.count({ where: { categoryId: id } });

    if (itemCount > 0) {
      throw new AppError(
        "Cannot delete a category that still has menu items. Delete or move its items first.",
        400
      );
    }

    await prisma.category.delete({ where: { id } });
    res.json({ success: true, message: "Category deleted." });
  })
);

// GET /api/menu - Search, filter, and sort menu items
router.get(
  "/menu",
  asyncHandler(async (req, res) => {
    const { search, categoryId, isVeg, sort, includeUnavailable } = req.query;

    const where = {};

    // Customers only see available items by default; admin passes includeUnavailable=true
    if (includeUnavailable !== "true") {
      where.isAvailable = true;
    }

    if (categoryId) {
      where.categoryId = Number(categoryId);
    }

    if (isVeg === "true") {
      where.isVeg = true;
    } else if (isVeg === "false") {
      where.isVeg = false;
    }

    if (search && String(search).trim()) {
      const q = String(search).trim();
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
      ];
    }

    let orderBy = [{ category: { sortOrder: "asc" } }, { name: "asc" }];
    if (sort === "price_asc") {
      orderBy = { price: "asc" };
    } else if (sort === "price_desc") {
      orderBy = { price: "desc" };
    }

    const items = await prisma.menuItem.findMany({
      where,
      include: {
        category: true,
        addons: {
          orderBy: { id: "asc" },
        },
      },
      orderBy,
    });

    res.json({ success: true, data: items });
  })
);

// GET /api/menu/:id - Single menu item details
router.get(
  "/menu/:id",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const item = await prisma.menuItem.findUnique({
      where: { id },
      include: { category: true, addons: true },
    });

    if (!item) {
      throw new AppError("Menu item not found.", 404);
    }

    res.json({ success: true, data: item });
  })
);

// POST /api/menu - Create menu item with optional add-ons (Staff/Admin)
router.post(
  "/menu",
  requireStaff,
  asyncHandler(async (req, res) => {
    const { name, description, price, imageUrl, isVeg, isAvailable, categoryId, addons } = req.body;

    if (!name || !String(name).trim()) {
      throw new AppError("Item name is required.", 400);
    }

    const numericPrice = Number(price);
    if (Number.isNaN(numericPrice) || numericPrice <= 0) {
      throw new AppError("Price must be a positive number.", 400);
    }

    if (!categoryId) {
      throw new AppError("Category is required.", 400);
    }

    const cleanAddons = Array.isArray(addons)
      ? addons
          .filter((a) => a.name && Number(a.price) >= 0)
          .map((a) => ({
            name: String(a.name).trim(),
            price: Number(a.price),
            isAvailable: a.isAvailable !== false,
          }))
      : [];

    const item = await prisma.menuItem.create({
      data: {
        name: String(name).trim(),
        description: String(description || "").trim(),
        price: numericPrice,
        imageUrl: String(imageUrl || "").trim(),
        isVeg: isVeg !== false,
        isAvailable: isAvailable !== false,
        categoryId: Number(categoryId),
        addons: cleanAddons.length > 0 ? { create: cleanAddons } : undefined,
      },
      include: { category: true, addons: true },
    });

    res.status(201).json({ success: true, data: item });
  })
);

// PATCH /api/menu/:id - Update menu item details, price, or availability (Staff/Admin)
router.patch(
  "/menu/:id",
  requireStaff,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const { name, description, price, imageUrl, isVeg, isAvailable, categoryId } = req.body;

    const data = {};
    if (name !== undefined) data.name = String(name).trim();
    if (description !== undefined) data.description = String(description).trim();
    if (price !== undefined) {
      const numericPrice = Number(price);
      if (Number.isNaN(numericPrice) || numericPrice <= 0) {
        throw new AppError("Price must be a positive number.", 400);
      }
      data.price = numericPrice;
    }
    if (imageUrl !== undefined) data.imageUrl = String(imageUrl).trim();
    if (isVeg !== undefined) data.isVeg = Boolean(isVeg);
    if (isAvailable !== undefined) data.isAvailable = Boolean(isAvailable);
    if (categoryId !== undefined) data.categoryId = Number(categoryId);

    const updated = await prisma.menuItem.update({
      where: { id },
      data,
      include: { category: true, addons: true },
    });

    res.json({ success: true, data: updated });
  })
);

// DELETE /api/menu/:id - Delete menu item (past orders keep snapshot copies)
router.delete(
  "/menu/:id",
  requireStaff,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    await prisma.menuItem.delete({ where: { id } });
    res.json({ success: true, message: "Menu item deleted." });
  })
);

// POST /api/menu/:id/addons - Add an add-on to a menu item (Staff/Admin)
router.post(
  "/menu/:id/addons",
  requireStaff,
  asyncHandler(async (req, res) => {
    const menuItemId = Number(req.params.id);
    const name = String(req.body.name || "").trim();
    const price = Number(req.body.price);

    if (!name || Number.isNaN(price) || price < 0) {
      throw new AppError("Valid add-on name and non-negative price are required.", 400);
    }

    const addon = await prisma.addon.create({
      data: { menuItemId, name, price, isAvailable: req.body.isAvailable !== false },
    });

    res.status(201).json({ success: true, data: addon });
  })
);

// PATCH /api/addons/:addonId - Update an add-on (Staff/Admin)
router.patch(
  "/addons/:addonId",
  requireStaff,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.addonId);
    const data = {};

    if (req.body.name !== undefined) data.name = String(req.body.name).trim();
    if (req.body.price !== undefined) {
      const price = Number(req.body.price);
      if (Number.isNaN(price) || price < 0) {
        throw new AppError("Add-on price must be 0 or higher.", 400);
      }
      data.price = price;
    }
    if (req.body.isAvailable !== undefined) data.isAvailable = Boolean(req.body.isAvailable);

    const addon = await prisma.addon.update({ where: { id }, data });
    res.json({ success: true, data: addon });
  })
);

// DELETE /api/addons/:addonId - Delete an add-on (Staff/Admin)
router.delete(
  "/addons/:addonId",
  requireStaff,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.addonId);
    await prisma.addon.delete({ where: { id } });
    res.json({ success: true, message: "Add-on deleted." });
  })
);

module.exports = router;
