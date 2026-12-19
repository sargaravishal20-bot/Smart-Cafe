// OpenAPI 3.0 specification served at /api/docs
const swaggerSpec = {
  openapi: "3.0.0",
  info: {
    title: "Smart Cafe Ordering & Kitchen Management API",
    version: "1.0.0",
    description:
      "REST API for QR table menu browsing, server-verified order placement, live SSE updates, staff kitchen management, and menu administration.",
  },
  servers: [
    {
      url: "/",
      description: "Current server",
    },
    {
      url: "http://localhost:5000",
      description: "Local development server",
    },
  ],
  components: {
    securitySchemes: {
      StaffKeyAuth: {
        type: "apiKey",
        in: "header",
        name: "x-staff-key",
        description: "Staff passcode header (default in .env.example: cafe-staff-123)",
      },
    },
  },
  paths: {
    "/api/health": {
      get: {
        summary: "Health check",
        responses: { 200: { description: "Backend is running" } },
      },
    },
    "/api/staff/verify": {
      get: {
        summary: "Verify staff passcode header",
        security: [{ StaffKeyAuth: [] }],
        responses: {
          200: { description: "Valid staff key" },
          401: { description: "Invalid or missing staff key" },
        },
      },
    },
    "/api/tables": {
      get: {
        summary: "List all cafe tables for QR codes (includes current 4-digit tableCode)",
        responses: { 200: { description: "Array of tables" } },
      },
    },
    "/api/tables/{tableNumber}/rotate-code": {
      post: {
        summary: "Rotate a table's 4-digit verification code (Staff)",
        security: [{ StaffKeyAuth: [] }],
        parameters: [
          { name: "tableNumber", in: "path", required: true, schema: { type: "string", example: "T1" } },
        ],
        responses: { 200: { description: "Updated table with new 4-digit code" } },
      },
    },
    "/api/categories": {
      get: {
        summary: "List menu categories",
        responses: { 200: { description: "Array of categories" } },
      },
      post: {
        summary: "Create a category",
        security: [{ StaffKeyAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["name"],
                properties: {
                  name: { type: "string", example: "Hot Drinks" },
                  sortOrder: { type: "integer", example: 1 },
                },
              },
            },
          },
        },
        responses: { 201: { description: "Category created" } },
      },
    },
    "/api/categories/{id}": {
      patch: {
        summary: "Update a category",
        security: [{ StaffKeyAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
        responses: { 200: { description: "Category updated" } },
      },
      delete: {
        summary: "Delete an empty category",
        security: [{ StaffKeyAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
        responses: { 200: { description: "Category deleted" } },
      },
    },
    "/api/menu": {
      get: {
        summary: "List menu items with search, filter, and sort",
        parameters: [
          { name: "search", in: "query", schema: { type: "string" } },
          { name: "categoryId", in: "query", schema: { type: "integer" } },
          { name: "isVeg", in: "query", schema: { type: "boolean" } },
          { name: "sort", in: "query", schema: { type: "string", enum: ["price_asc", "price_desc"] } },
          { name: "includeUnavailable", in: "query", schema: { type: "boolean" } },
        ],
        responses: { 200: { description: "Filtered menu items with add-ons" } },
      },
      post: {
        summary: "Create a menu item",
        security: [{ StaffKeyAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["name", "price", "categoryId"],
                properties: {
                  name: { type: "string", example: "Iced Mocha" },
                  description: { type: "string", example: "Espresso with cocoa and chilled milk" },
                  price: { type: "number", example: 150 },
                  imageUrl: { type: "string" },
                  isVeg: { type: "boolean", example: true },
                  isAvailable: { type: "boolean", example: true },
                  categoryId: { type: "integer", example: 1 },
                  addons: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        name: { type: "string", example: "Whipped Cream" },
                        price: { type: "number", example: 30 },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        responses: { 201: { description: "Menu item created" } },
      },
    },
    "/api/menu/{id}": {
      get: {
        summary: "Get single menu item",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
        responses: { 200: { description: "Menu item details" } },
      },
      patch: {
        summary: "Update menu item details, price, or availability",
        security: [{ StaffKeyAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
        responses: { 200: { description: "Menu item updated" } },
      },
      delete: {
        summary: "Delete menu item (preserves historical order snapshots)",
        security: [{ StaffKeyAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
        responses: { 200: { description: "Menu item deleted" } },
      },
    },
    "/api/menu/{id}/addons": {
      post: {
        summary: "Add an add-on to a menu item",
        security: [{ StaffKeyAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
        responses: { 201: { description: "Add-on created" } },
      },
    },
    "/api/addons/{addonId}": {
      patch: {
        summary: "Update an add-on",
        security: [{ StaffKeyAuth: [] }],
        parameters: [{ name: "addonId", in: "path", required: true, schema: { type: "integer" } }],
        responses: { 200: { description: "Add-on updated" } },
      },
      delete: {
        summary: "Delete an add-on",
        security: [{ StaffKeyAuth: [] }],
        parameters: [{ name: "addonId", in: "path", required: true, schema: { type: "integer" } }],
        responses: { 200: { description: "Add-on deleted" } },
      },
    },
    "/api/orders": {
      get: {
        summary: "List all orders (Staff Dashboard)",
        security: [{ StaffKeyAuth: [] }],
        parameters: [
          { name: "status", in: "query", schema: { type: "string" } },
        ],
        responses: { 200: { description: "List of orders" } },
      },
      post: {
        summary: "Place a new customer order (backend calculates totals)",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["tableNumber", "tableCode", "customerName", "customerPhone", "items"],
                properties: {
                  tableNumber: { type: "string", example: "T1" },
                  tableCode: { type: "string", example: "4109" },
                  customerName: { type: "string", example: "Aarav" },
                  customerPhone: { type: "string", example: "9876543210" },
                  idempotencyKey: { type: "string", example: "unique-uuid-1234" },
                  expectedTotal: { type: "number", example: 150 },
                  confirmPriceChange: { type: "boolean", example: false },
                  items: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        menuItemId: { type: "integer", example: 1 },
                        quantity: { type: "integer", example: 1 },
                        addonIds: { type: "array", items: { type: "integer" }, example: [1] },
                        specialNote: { type: "string", example: "less sugar" },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        responses: {
          201: { description: "Order placed" },
          400: { description: "Validation error or unavailable item" },
          409: { description: "Price changed while in cart" },
        },
      },
    },
    "/api/orders/{orderNumber}": {
      get: {
        summary: "Get order details (requires customer accessToken or Staff key)",
        parameters: [
          { name: "orderNumber", in: "path", required: true, schema: { type: "string" } },
          { name: "token", in: "query", schema: { type: "string" } },
        ],
        responses: {
          200: { description: "Order details" },
          403: { description: "Missing or invalid order token" },
          404: { description: "Order not found" },
        },
      },
    },
    "/api/orders/{id}/status": {
      patch: {
        summary: "Update order status with transition & conflict checks",
        security: [{ StaffKeyAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["status"],
                properties: {
                  status: {
                    type: "string",
                    enum: ["PREPARING", "READY", "COMPLETED", "CANCELLED"],
                  },
                  version: { type: "integer", example: 1 },
                },
              },
            },
          },
        },
        responses: {
          200: { description: "Status updated" },
          400: { description: "Invalid status transition" },
          409: { description: "Version conflict from simultaneous update" },
        },
      },
    },
  },
};

module.exports = swaggerSpec;
